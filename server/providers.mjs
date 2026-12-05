// Streaming adapters for each provider.
//
// Every adapter receives a normalised request and calls `emit(event)` with
//   { t: 'text', d }       visible answer text
//   { t: 'thinking', d }   reasoning summary text (when the provider exposes it)
//   { t: 'tool', d }       a tool the model used (e.g. web search)
// and throws on failure. The caller turns events into NDJSON for the browser.
import Anthropic from '@anthropic-ai/sdk'

/**
 * @typedef {{ kind: 'image'|'pdf', mime: string, data: string, name: string }} Part
 * @typedef {{ role: 'user'|'assistant', text: string, parts?: Part[] }} Msg
 * @typedef {{
 *   provider: string, apiModel: string, system: string, messages: Msg[],
 *   maxTokens: number, temperature?: number, reasoning: boolean,
 *   effort: 'low'|'medium'|'high', webSearch: boolean,
 * }} ChatRequest
 */

export class ProviderError extends Error {
  constructor(message, status = 502) {
    super(message)
    this.status = status
  }
}

/* ------------------------------------------------------------ helpers */

async function* sseLines(response) {
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })
    let i
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim()
      buf = buf.slice(i + 1)
      if (line.startsWith('data:')) yield line.slice(5).trim()
    }
  }
}

async function post(url, init, label) {
  try {
    return await fetch(url, { method: 'POST', ...init })
  } catch (e) {
    if (init.signal?.aborted) throw e
    throw new ProviderError(`${label}: could not connect (${e?.cause?.code || e?.name || 'network error'})`, 502)
  }
}

async function failFromResponse(r, provider) {
  let detail = ''
  try {
    const body = await r.json()
    detail = body?.error?.message ?? body?.message ?? ''
  } catch {
    /* ignore */
  }
  const hint =
    r.status === 401 || r.status === 403
      ? 'the API key was rejected'
      : r.status === 404
        ? 'the model was not found for this key'
        : r.status === 429
          ? 'rate limit or quota reached'
          : `HTTP ${r.status}`
  throw new ProviderError(`${provider}: ${hint}${detail ? ` — ${detail.slice(0, 240)}` : ''}`, r.status === 429 ? 429 : 502)
}

/* ---------------------------------------------------------- Anthropic */

export async function streamAnthropic(req, key, emit, signal) {
  const client = new Anthropic({ apiKey: key, maxRetries: 1 })
  const messages = req.messages.map((m) => ({
    role: m.role,
    content: [
      ...(m.parts ?? []).map((p) =>
        p.kind === 'image'
          ? { type: 'image', source: { type: 'base64', media_type: p.mime, data: p.data } }
          : { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: p.data } },
      ),
      { type: 'text', text: m.text || '(attachment)' },
    ],
  }))

  // Current Claude models: thinking is adaptive (always on for Opus 5.5) and
  // sampling parameters are rejected, so depth is controlled with `effort`.
  const params = {
    model: req.apiModel,
    max_tokens: Math.max(req.maxTokens, 16000),
    system: req.system || undefined,
    messages,
    thinking: { type: 'adaptive', display: req.reasoning ? 'summarized' : 'omitted' },
    output_config: { effort: req.reasoning ? req.effort : 'low' },
    ...(req.webSearch ? { tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 5 }] } : {}),
  }
  // Server-side fallback on a policy refusal (supported on Opus 5.5 / Sonnet 5.5).
  const withFallback = /^claude-(opus-5-5|sonnet-5-5)$/.test(req.apiModel)

  try {
    const stream = withFallback
      ? client.beta.messages.stream({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, { signal })
      : client.messages.stream(params, { signal })
    for await (const ev of stream) {
      if (ev.type === 'content_block_start' && ev.content_block?.type === 'server_tool_use') emit({ t: 'tool', d: 'Web search' })
      if (ev.type !== 'content_block_delta') continue
      if (ev.delta.type === 'text_delta') emit({ t: 'text', d: ev.delta.text })
      else if (ev.delta.type === 'thinking_delta') emit({ t: 'thinking', d: ev.delta.thinking })
    }
    const final = await stream.finalMessage()
    if (final.stop_reason === 'refusal') throw new ProviderError('The model declined this request.', 422)
    if (final.stop_reason === 'max_tokens') emit({ t: 'text', d: '\n\n_(Reply cut off at the output limit.)_' })
  } catch (e) {
    if (e instanceof ProviderError || signal.aborted) throw e
    if (e instanceof Anthropic.AuthenticationError) throw new ProviderError('Anthropic: the API key was rejected', 502)
    if (e instanceof Anthropic.NotFoundError) throw new ProviderError(`Anthropic: model “${req.apiModel}” not found`, 502)
    if (e instanceof Anthropic.RateLimitError) throw new ProviderError('Anthropic: rate limit reached, try again shortly', 429)
    if (e instanceof Anthropic.BadRequestError) throw new ProviderError(`Anthropic: ${e.message.slice(0, 240)}`, 400)
    if (e instanceof Anthropic.APIError) throw new ProviderError(`Anthropic: API error ${e.status ?? ''}`.trim(), 502)
    throw new ProviderError('Anthropic: network error', 502)
  }
}

/* ------------------------------------------------- OpenAI-compatible */

export async function streamOpenAICompatible(req, key, emit, signal, baseUrl, label = 'OpenAI') {
  const isReasoner = /^(o\d|gpt-5)/.test(req.apiModel)
  const messages = [
    ...(req.system ? [{ role: 'system', content: req.system }] : []),
    ...req.messages.map((m) =>
      m.parts?.length
        ? {
            role: m.role,
            content: [
              { type: 'text', text: m.text || '(attachment)' },
              ...m.parts.map((p) =>
                p.kind === 'image'
                  ? { type: 'image_url', image_url: { url: `data:${p.mime};base64,${p.data}` } }
                  : { type: 'file', file: { filename: p.name, file_data: `data:application/pdf;base64,${p.data}` } },
              ),
            ],
          }
        : { role: m.role, content: m.text },
    ),
  ]
  const body = {
    model: req.apiModel,
    stream: true,
    messages,
    ...(label === 'OpenAI' ? { max_completion_tokens: req.maxTokens } : { max_tokens: req.maxTokens }),
    ...(typeof req.temperature === 'number' && !isReasoner ? { temperature: req.temperature } : {}),
    ...(isReasoner && req.reasoning ? { reasoning_effort: req.effort } : {}),
  }
  const r = await post(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    signal,
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
    body: JSON.stringify(body),
  }, label)
  if (!r.ok) await failFromResponse(r, label)
  for await (const data of sseLines(r)) {
    if (data === '[DONE]') break
    let chunk
    try {
      chunk = JSON.parse(data)
    } catch {
      continue
    }
    const delta = chunk.choices?.[0]?.delta
    if (delta?.reasoning_content) emit({ t: 'thinking', d: delta.reasoning_content })
    if (delta?.content) emit({ t: 'text', d: delta.content })
  }
}

/* ------------------------------------------------------------ Gemini */

export async function streamGemini(req, key, emit, signal) {
  const contents = req.messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [
      ...(m.parts ?? []).map((p) => ({ inline_data: { mime_type: p.kind === 'pdf' ? 'application/pdf' : p.mime, data: p.data } })),
      { text: m.text || '(attachment)' },
    ],
  }))
  const body = {
    contents,
    ...(req.system ? { systemInstruction: { parts: [{ text: req.system }] } } : {}),
    generationConfig: {
      maxOutputTokens: req.maxTokens,
      ...(typeof req.temperature === 'number' ? { temperature: req.temperature } : {}),
      ...(req.reasoning ? { thinkingConfig: { includeThoughts: true } } : {}),
    },
    ...(req.webSearch ? { tools: [{ google_search: {} }] } : {}),
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(req.apiModel)}:streamGenerateContent?alt=sse`
  const r = await post(url, {
    signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body),
  }, 'Gemini')
  if (!r.ok) await failFromResponse(r, 'Gemini')
  let searched = false
  for await (const data of sseLines(r)) {
    let chunk
    try {
      chunk = JSON.parse(data)
    } catch {
      continue
    }
    const cand = chunk.candidates?.[0]
    if (cand?.groundingMetadata && !searched) {
      searched = true
      emit({ t: 'tool', d: 'Google search' })
    }
    for (const part of cand?.content?.parts ?? []) {
      if (!part.text) continue
      emit({ t: part.thought ? 'thinking' : 'text', d: part.text })
    }
    if (cand?.finishReason === 'SAFETY') throw new ProviderError('Gemini blocked this response for safety reasons.', 422)
  }
}

/* --------------------------------------------------------- Connection test */

export const PROBES = {
  openai: (k, base) => [`${base || 'https://api.openai.com/v1'}/models`, { Authorization: `Bearer ${k}` }],
  anthropic: (k) => ['https://api.anthropic.com/v1/models', { 'x-api-key': k, 'anthropic-version': '2023-06-01' }],
  google: (k) => ['https://generativelanguage.googleapis.com/v1beta/models', { 'x-goog-api-key': k }],
}
