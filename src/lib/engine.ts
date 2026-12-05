/**
 * RESPONSE ENGINE
 * ---------------
 * LIVE: when the server has a key for the selected model's provider, the
 * conversation is sent to POST /api/chat and the reply streams back as NDJSON.
 * Keys stay on the server, never in the browser. Live replies are marked
 * `live: true` and labelled with the model in the UI.
 *
 * DEMO: otherwise a clearly-labelled simulated reply is produced locally so
 * the interface can still be explored. It never pretends to be a model:
 * each demo reply carries a "Simulated" label and a disclaimer line.
 */
import { useStore } from './store'
import { modelById, type ModelDef } from '@/config/models'
import type { Conversation, Message } from './types'
import { uid } from './utils'
import { authHeaders } from './api'
import { isModelLive, keyIdFor, useLive } from './live'
import { fileFor, readBase64 } from './files'

const controllers = new Map<string, { stopped: boolean; abort?: () => void }>()

const CODE_TS = `\`\`\`ts
type Task = { id: string; title: string; done: boolean }

export function summarize(tasks: Task[]) {
  const done = tasks.filter((t) => t.done).length
  return {
    total: tasks.length,
    done,
    progress: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
  }
}
\`\`\``

const CODE_PY = `\`\`\`python
from dataclasses import dataclass

@dataclass
class Task:
    title: str
    done: bool = False

def progress(tasks: list[Task]) -> float:
    if not tasks:
        return 0.0
    return sum(t.done for t in tasks) / len(tasks)
\`\`\``

function topicOf(prompt: string) {
  const clean = prompt.replace(/\s+/g, ' ').trim()
  return clean.length > 80 ? clean.slice(0, 77) + '…' : clean
}

function compose(prompt: string, hasFiles: boolean): string {
  const p = prompt.toLowerCase()
  const s = useStore.getState()
  const style = s.model.responseStyle
  const topic = topicOf(prompt)
  const footer = `\n\n---\n*Simulated reply from the demo engine — connect a provider in **Settings → API & Integrations** for real model output.*`

  if (/(code|function|typescript|javascript|react|python|bug|script|api|sql)/.test(p) || s.model.codingMode) {
    const py = /python|pandas|django/.test(p)
    return `Here's how I'd approach **${topic}** — a small, typed building block you can extend.

${py ? CODE_PY : CODE_TS}

**Notes**

- Keep the function pure so it is trivial to unit-test.
- Guard the empty case explicitly instead of relying on \`NaN\` checks.
- If this runs on large lists, a single \`reduce\` pass avoids the extra \`filter\` allocation.

Want me to add tests or wire it into a component?${footer}`
  }

  if (/(compare|vs|versus|table|difference|pros|cons)/.test(p)) {
    return `A side-by-side view helps for **${topic}**:

| Criteria | Option A | Option B |
| --- | --- | --- |
| Speed | ★★★ | ★★☆ |
| Depth | ★★☆ | ★★★ |
| Cost | Low | Medium |
| Best for | Quick iteration | Complex analysis |

**Recommendation:** start with *Option A* and switch to *Option B* when the task needs multi-step reasoning.${footer}`
  }

  if (/(email|write|draft|post|letter|copy|story|poem)/.test(p)) {
    return `Here's a first draft for **${topic}**:

> Hi team — quick update. We shipped the new workspace this week. Early feedback is strong: people love that projects keep their context, and model switching takes one click. Next up: shared prompts and team memory.

**Variations you could try**

1. *Warmer:* open with a thank-you to early testers.
2. *Shorter:* keep only the first and last sentence.
3. *Bolder:* lead with a single metric.${footer}`
  }

  const sections =
    style === 'concise'
      ? `In short: break **${topic}** into the smallest decision you can make today, then iterate.`
      : `Let's think about **${topic}** in three layers.

### 1. Clarify the goal
Write the outcome in one sentence. If it doesn't fit, the scope is too wide.

### 2. Map the constraints
- **Time** — what has to be true by when?
- **People** — who decides, who is affected?
- **Unknowns** — what would change the plan if you learned it?

### 3. Choose the next step
Pick the action that *reduces the most uncertainty* for the least effort, then revisit.

${style === 'detailed' || style === 'technical' ? '> **Tip:** keep a running decision log — future you will thank you.\n\n' : ''}`

  return `${hasFiles ? '_I can see your attachment in this demo, but its contents are not analysed without a connected model._\n\n' : ''}${sections}${footer}`
}

const THINKING = [
  'Restating the request and identifying what a good answer needs to cover…',
  'Considering a structured answer: goal → constraints → next step.',
  'Checking whether an example or table would make this clearer.',
  'Drafting the response and keeping it within the requested style.',
]

export function stopGeneration(messageId: string) {
  const c = controllers.get(messageId)
  if (c) {
    c.stopped = true
    c.abort?.()
  }
}

export function isGenerating() {
  for (const v of controllers.values()) if (!v.stopped) return true
  return false
}

function autoTitle(cid: string, prompt: string) {
  const st = useStore.getState()
  const conv = st.conversations.find((c) => c.id === cid)
  if (conv && conv.messages.filter((m) => m.role === 'user').length === 1 && conv.title === 'New conversation') {
    const t = prompt.replace(/\s+/g, ' ').trim()
    st.patchConversation(cid, { title: t.length > 42 ? t.slice(0, 40) + '…' : t || 'Untitled' })
  }
}

/* ================================================================ LIVE */

const TEXT_EXT = /\.(txt|md|markdown|csv|tsv|json|ya?ml|xml|html?|css|scss|js|jsx|ts|tsx|py|rb|go|rs|java|kt|c|cc|cpp|h|cs|php|sh|sql|log|ini|toml|env\.example)$/i
const IMAGE_MIME = /^image\/(png|jpeg|gif|webp)$/
const MAX_TEXT_FILE = 200_000

type Part = { kind: 'image' | 'pdf'; mime: string; data: string; name: string }

async function toWire(m: Message) {
  let text = m.content
  const parts: Part[] = []
  for (const a of m.attachments ?? []) {
    const f = fileFor(a.id)
    try {
      if (a.kind === 'image' && IMAGE_MIME.test(a.mime)) {
        const data = f ? await readBase64(f) : a.dataUrl?.split(',')[1]
        if (data) parts.push({ kind: 'image', mime: a.mime, data, name: a.name })
        else text += `\n\n[Image “${a.name}” is no longer available after reload]`
      } else if (a.mime === 'application/pdf' || /\.pdf$/i.test(a.name)) {
        if (f) parts.push({ kind: 'pdf', mime: 'application/pdf', data: await readBase64(f), name: a.name })
        else text += `\n\n[PDF “${a.name}” is no longer available after reload]`
      } else if (f && (a.mime.startsWith('text/') || TEXT_EXT.test(a.name) || a.mime === 'application/json')) {
        const body = (await f.text()).slice(0, MAX_TEXT_FILE)
        text += `\n\n<file name="${a.name}">\n${body}\n</file>`
      } else {
        text += `\n\n[Attached “${a.name}” (${a.mime || 'unknown type'}) — this file type can’t be read; ask the user to paste its contents or export it as PDF/text]`
      }
    } catch {
      text += `\n\n[Could not read “${a.name}”]`
    }
  }
  return { role: m.role, text: text || '(attachment)', parts }
}

function systemPrompt(model: ModelDef) {
  const s = useStore.getState()
  const p = s.personalization
  const lines: string[] = []
  if (p.aiName) lines.push(`Your name is ${p.aiName}.`)
  if (p.aiPersona) lines.push(p.aiPersona)
  lines.push(`You are ${model.name}, answering inside a chat app that renders GitHub-flavoured Markdown, including code blocks and tables.`)
  const style = {
    balanced: '',
    concise: 'Keep answers brief and to the point.',
    detailed: 'Give thorough, well-structured answers.',
    creative: 'Feel free to be imaginative and expressive.',
    technical: 'Be precise and technical; include code where useful.',
  }[s.model.responseStyle]
  if (style) lines.push(style)
  if (p.tone !== 'neutral') lines.push(`Use a ${p.tone} tone.`)
  lines.push({ short: 'Prefer short answers.', medium: '', long: 'Longer, complete answers are welcome.' }[p.length])
  if (!p.useHeadings) lines.push('Avoid Markdown headings.')
  if (!p.useEmoji) lines.push('Do not use emoji.')
  if (p.responseLanguage && !/^(auto|same)/i.test(p.responseLanguage)) lines.push(`Reply in ${p.responseLanguage}.`)
  if (s.model.codingMode) lines.push('The user is coding: favour working code, explain briefly.')
  if (p.aboutYou) lines.push(`About the user: ${p.aboutYou}`)
  if (p.customInstructions) lines.push(`User instructions: ${p.customInstructions}`)
  if (s.model.systemInstructions) lines.push(s.model.systemInstructions)
  if (s.model.memory && s.privacy.memory && s.privacy.memories.length)
    lines.push('Things the user asked you to remember:\n' + s.privacy.memories.map((m) => `- ${m.text}`).join('\n'))
  return lines.filter(Boolean).join('\n')
}

async function liveReply(cid: string, model: ModelDef) {
  const st = useStore.getState()
  const settings = st.model
  const conv = st.conversations.find((c) => c.id === cid) as Conversation
  // Demo replies and failed turns are not real model output, so they are not sent as history.
  const history = conv.messages.filter((m) => m.role === 'user' || (m.live && m.status !== 'error' && m.content))
  const id = uid()
  const http = new AbortController()
  const ctrl = { stopped: false, abort: () => http.abort() }
  controllers.set(id, ctrl)
  const webSearch = settings.webSearch && model.capabilities.includes('web')
  st.addMessage(cid, {
    id,
    role: 'assistant',
    content: '',
    createdAt: Date.now(),
    modelId: model.id,
    status: 'streaming',
    feedback: null,
    tools: [],
    live: true,
    thinking: settings.reasoning ? '' : undefined,
  })

  let content = ''
  let thinking = ''
  const tools: string[] = []
  let dirty = false
  const flush = () => {
    if (!dirty) return
    dirty = false
    useStore.getState().patchMessage(cid, id, { content, thinking: settings.reasoning || thinking ? thinking : undefined, tools: [...tools] })
  }
  const timer = setInterval(flush, 60)

  const endpoints = st.customEndpoints
  const keyId = keyIdFor(model, endpoints)
  const endpoint = endpoints.find((e) => e.id === keyId)
  try {
    const messages = await Promise.all(history.map(toWire))
    const r = await fetch('/api/chat', {
      method: 'POST',
      signal: http.signal,
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({
        provider: model.provider,
        endpointId: model.provider === 'custom' ? keyId : undefined,
        apiModel: endpoint?.model || model.apiModel,
        system: systemPrompt(model),
        messages,
        maxTokens: Math.min(settings.maxTokens, model.maxOutputTokens),
        temperature: model.supportsTemperature ? settings.temperature : undefined,
        reasoning: settings.reasoning && model.capabilities.includes('reasoning'),
        effort: settings.reasoningEffort,
        webSearch,
      }),
    })
    if (!r.ok || !r.body) {
      let msg = `Server responded ${r.status}`
      try {
        const b = await r.json()
        msg = b.error ?? msg
        if (r.status === 401) useLive.setState({ locked: true })
      } catch {
        /* not JSON */
      }
      throw new Error(msg)
    }
    const reader = r.body.getReader()
    const dec = new TextDecoder()
    let buf = ''
    let finished = false
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      let i
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i)
        buf = buf.slice(i + 1)
        if (!line.trim()) continue
        const ev = JSON.parse(line) as { t: string; d?: string; m?: string }
        if (ev.t === 'text') content += ev.d ?? ''
        else if (ev.t === 'thinking') thinking += ev.d ?? ''
        else if (ev.t === 'tool' && ev.d && !tools.includes(ev.d)) tools.push(ev.d)
        else if (ev.t === 'error') throw new Error(ev.m || 'The provider returned an error')
        else if (ev.t === 'done') finished = true
        dirty = true
      }
    }
    if (!finished && !ctrl.stopped) throw new Error('The connection closed before the reply finished')
    dirty = true
    flush()
    useStore.getState().patchMessage(cid, id, { status: ctrl.stopped ? 'stopped' : 'done' })
  } catch (e) {
    dirty = true
    flush()
    if (ctrl.stopped) useStore.getState().patchMessage(cid, id, { status: 'stopped' })
    else
      useStore.getState().patchMessage(cid, id, {
        status: 'error',
        error: e instanceof Error && e.message !== 'Failed to fetch' ? e.message : 'Could not reach the server',
      })
  } finally {
    clearInterval(timer)
    controllers.delete(id)
  }
}

/* ================================================================ DEMO */

export async function streamReply(cid: string, prompt: string, hasFiles = false) {
  const st = useStore.getState()
  const settings = st.model
  const model = modelById(settings.modelId)
  autoTitle(cid, prompt)
  if (isModelLive(model, st.customEndpoints)) return liveReply(cid, model)
  const id = uid()
  const ctrl = { stopped: false }
  controllers.set(id, ctrl)

  const tools: string[] = []
  if (settings.webSearch && model.capabilities.includes('web')) tools.push('Web search (simulated)')
  if (hasFiles && settings.fileAnalysis) tools.push('File analysis (simulated)')
  const wantsImage =
    settings.imageGen && model.capabilities.includes('image-gen') && /(image|picture|draw|logo|illustration|photo)/i.test(prompt)
  if (wantsImage) tools.push('Image generation (simulated)')

  const msg: Message = {
    id,
    role: 'assistant',
    content: '',
    createdAt: Date.now(),
    modelId: model.id,
    status: 'streaming',
    feedback: null,
    tools,
    thinking: settings.reasoning ? '' : undefined,
  }
  st.addMessage(cid, msg)

  const animate = useStore.getState().prefs.typingAnimation && useStore.getState().prefs.motion !== 'off'
  const wait = (ms: number) => new Promise((r) => setTimeout(r, animate ? ms : 0))
  const fast = model.speed

  await wait(350)

  if (settings.reasoning) {
    let thought = ''
    const n = settings.reasoningEffort === 'low' ? 2 : settings.reasoningEffort === 'medium' ? 3 : 4
    for (const line of THINKING.slice(0, n)) {
      if (ctrl.stopped) break
      thought += (thought ? '\n' : '') + line
      useStore.getState().patchMessage(cid, id, { thinking: thought })
      await wait(420)
    }
  }

  const full = wantsImage
    ? `Here's a generated concept for **${topicOf(prompt)}**.\n\n*This preview is a procedurally drawn placeholder — no image model was called in demo mode.*`
    : compose(prompt, hasFiles)
  if (wantsImage) useStore.getState().patchMessage(cid, id, { image: { prompt, seed: Math.floor(Math.random() * 9999) } })

  const tokens = full.match(/\s+|[^\s]+/g) ?? [full]
  let out = ''
  const step = animate ? 2 + fast : tokens.length
  for (let i = 0; i < tokens.length; i += step) {
    if (ctrl.stopped) break
    out += tokens.slice(i, i + step).join('')
    useStore.getState().patchMessage(cid, id, { content: out })
    await wait(28)
  }

  useStore.getState().patchMessage(cid, id, { status: ctrl.stopped ? 'stopped' : 'done', content: ctrl.stopped ? out : full })
  controllers.delete(id)
}

export async function sendPrompt(text: string) {
  const s = useStore.getState()
  const attachments = s.draftAttachments
  if (!text.trim() && !attachments.length) return
  const cid = s.ensureConversation()
  s.patchConversation(cid, { modelId: s.model.modelId })
  s.addMessage(cid, {
    id: uid(),
    role: 'user',
    content: text.trim(),
    createdAt: Date.now(),
    attachments: attachments.length ? attachments : undefined,
  })
  s.set({ draft: '', draftAttachments: [] })
  await streamReply(cid, text || attachments.map((a) => a.name).join(', '), attachments.length > 0)
}

export async function regenerate(cid: string, assistantId: string) {
  const s = useStore.getState()
  const c = s.conversations.find((x) => x.id === cid)
  if (!c) return
  const idx = c.messages.findIndex((m) => m.id === assistantId)
  const prev = [...c.messages.slice(0, idx)].reverse().find((m) => m.role === 'user')
  s.truncateAfter(cid, assistantId, true)
  await streamReply(cid, prev?.content ?? '', !!prev?.attachments?.length)
}

export async function editAndResend(cid: string, userId: string, text: string) {
  const s = useStore.getState()
  s.patchMessage(cid, userId, { content: text, editedAt: Date.now() })
  s.truncateAfter(cid, userId)
  const m = useStore.getState().conversations.find((c) => c.id === cid)?.messages.find((x) => x.id === userId)
  await streamReply(cid, text, !!m?.attachments?.length)
}
