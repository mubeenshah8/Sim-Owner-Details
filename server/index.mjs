// Aether server — serves the built app and proxies chat to AI providers.
//
//   npm run build && npm start        production (serves dist/ + /api)
//   npm run server                    API only, for `npm run dev` (Vite proxies /api)
//
// Keys never reach the browser. Configure them with environment variables
// (recommended for hosting) or from Settings → API & Integrations, which is
// allowed from localhost, or from anywhere with the ADMIN_TOKEN.
//
// Environment:
//   OPENAI_API_KEY, ANTHROPIC_API_KEY, GEMINI_API_KEY   provider keys
//   CUSTOM_BASE_URL, CUSTOM_API_KEY, CUSTOM_MODEL        one OpenAI-compatible endpoint
//   ADMIN_TOKEN       lets the Settings page manage keys on a deployed site
//   APP_PASSWORD      visitors must enter this before chatting (protects your credits)
//   RATE_LIMIT        chat requests per IP per minute (default 20)
//   PERSIST_KEYS=1    keep keys added in Settings in server/.secrets.json (mode 600)
//   TRUST_PROXY=1     use X-Forwarded-For for client IPs (behind Render, Railway, nginx…)
//   PORT, HOST
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { PROBES, ProviderError, streamAnthropic, streamGemini, streamOpenAICompatible } from './providers.mjs'

const PORT = Number(process.env.PORT || 8787)
const HOST = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1')
const dir = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.resolve(dir, '..', 'dist')
const FILE = path.join(dir, '.secrets.json')
const PERSIST = process.env.PERSIST_KEYS === '1'
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || ''
const APP_PASSWORD = process.env.APP_PASSWORD || ''
const RATE_LIMIT = Number(process.env.RATE_LIMIT || 20)
const TRUST_PROXY = process.env.TRUST_PROXY === '1'
const SERVE_STATIC = fs.existsSync(path.join(DIST, 'index.html'))

/* ------------------------------------------------------------ key store */
/** @type {Record<string, {apiKey: string, baseUrl?: string, model?: string, source: 'env'|'ui', lastTest?: object}>} */
let store = {}
if (PERSIST && fs.existsSync(FILE)) {
  try {
    store = JSON.parse(fs.readFileSync(FILE, 'utf8'))
  } catch {
    store = {}
  }
}
for (const [id, env] of [
  ['openai', 'OPENAI_API_KEY'],
  ['anthropic', 'ANTHROPIC_API_KEY'],
  ['google', 'GEMINI_API_KEY'],
]) {
  if (process.env[env]) store[id] = { apiKey: process.env[env], source: 'env' }
}
if (process.env.CUSTOM_BASE_URL) {
  store.custom = {
    apiKey: process.env.CUSTOM_API_KEY || '',
    baseUrl: process.env.CUSTOM_BASE_URL,
    model: process.env.CUSTOM_MODEL || '',
    source: 'env',
  }
}

const save = () => {
  if (!PERSIST) return
  const ui = Object.fromEntries(Object.entries(store).filter(([, v]) => v.source === 'ui'))
  fs.writeFileSync(FILE, JSON.stringify(ui), { mode: 0o600 })
}
const mask = (k) => (k ? `${k.slice(0, 3)}…${k.slice(-4)}` : 'no key')
const status = (id) => {
  const s = store[id]
  return s
    ? { configured: true, hint: mask(s.apiKey), baseUrl: s.baseUrl, model: s.model, source: s.source, lastTest: s.lastTest }
    : { configured: false }
}

/* --------------------------------------------------------- request utils */
const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}

const readBody = (req, limit) =>
  new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (c) => {
      size += c.length
      if (size > limit) {
        reject(new ProviderError('Request too large', 413))
        req.destroy()
      } else chunks.push(c)
    })
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve(text ? JSON.parse(text) : {})
      } catch {
        reject(new ProviderError('Invalid JSON', 400))
      }
    })
    req.on('error', reject)
  })

const clientIp = (req) =>
  (TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || ''

const isLoopback = (req) => {
  // Anything that came through a reverse proxy (nginx on the same box, a PaaS
  // router) is a remote visitor, even if the socket itself is local.
  if (req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.headers.forwarded) return false
  const a = req.socket.remoteAddress || ''
  return a === '127.0.0.1' || a === '::1' || a === '::ffff:127.0.0.1'
}

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

/** Key management: localhost always; otherwise only with the admin token. */
const canAdmin = (req) => isLoopback(req) || (!!ADMIN_TOKEN && safeEqual(req.headers['x-admin-token'] || '', ADMIN_TOKEN))
const canChat = (req) => !APP_PASSWORD || safeEqual(req.headers['x-app-password'] || '', APP_PASSWORD)

const hits = new Map()
function rateLimited(ip) {
  const now = Date.now()
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000)
  list.push(now)
  hits.set(ip, list)
  if (hits.size > 5000) hits.clear()
  return list.length > RATE_LIMIT
}

/* ------------------------------------------------------------ chat */
const VALID_ROLES = new Set(['user', 'assistant'])

function normalise(body) {
  const provider = String(body.provider || '')
  const apiModel = String(body.apiModel || '').slice(0, 120)
  if (!apiModel || !/^[\w.:\-/@]+$/.test(apiModel)) throw new ProviderError('Invalid model', 400)
  if (!Array.isArray(body.messages) || !body.messages.length) throw new ProviderError('No messages', 400)
  // Merge consecutive same-role turns; providers expect alternation.
  const messages = []
  for (const m of body.messages.slice(-60)) {
    if (!VALID_ROLES.has(m.role)) continue
    const text = String(m.text ?? '').slice(0, 200_000)
    const parts = Array.isArray(m.parts)
      ? m.parts
          .filter((p) => (p.kind === 'image' && /^image\/(png|jpeg|gif|webp)$/.test(p.mime)) || p.kind === 'pdf')
          .slice(0, 8)
          .map((p) => ({ kind: p.kind, mime: String(p.mime), data: String(p.data), name: String(p.name || 'file').slice(0, 120) }))
      : []
    const last = messages[messages.length - 1]
    if (last && last.role === m.role) {
      last.text += '\n\n' + text
      last.parts.push(...parts)
    } else messages.push({ role: m.role, text, parts })
  }
  while (messages.length && messages[0].role !== 'user') messages.shift()
  if (!messages.length || messages[messages.length - 1].role !== 'user') throw new ProviderError('The last message must be from the user', 400)
  return {
    provider,
    endpointId: body.endpointId ? String(body.endpointId) : undefined,
    apiModel,
    system: String(body.system || '').slice(0, 20_000),
    messages,
    maxTokens: Math.min(Math.max(Number(body.maxTokens) || 4096, 256), 64_000),
    temperature: typeof body.temperature === 'number' ? Math.min(Math.max(body.temperature, 0), 2) : undefined,
    reasoning: !!body.reasoning,
    effort: ['low', 'medium', 'high'].includes(body.effort) ? body.effort : 'medium',
    webSearch: !!body.webSearch,
  }
}

async function handleChat(req, res) {
  if (!canChat(req)) return json(res, 401, { error: 'Password required', code: 'password' })
  if (rateLimited(clientIp(req))) return json(res, 429, { error: 'Too many requests — wait a minute and try again.' })
  let chat
  try {
    chat = normalise(await readBody(req, 30 * 1024 * 1024))
  } catch (e) {
    return json(res, e.status || 400, { error: e.message })
  }
  const keyId = chat.provider === 'custom' ? chat.endpointId || 'custom' : chat.provider
  const cfg = store[keyId]
  if (!cfg) return json(res, 400, { error: `No API key configured for ${keyId}` })

  const ctrl = new AbortController()
  res.on('close', () => ctrl.abort())
  res.writeHead(200, {
    'Content-Type': 'application/x-ndjson; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Accel-Buffering': 'no',
  })
  const emit = (ev) => !res.writableEnded && res.write(JSON.stringify(ev) + '\n')
  try {
    if (chat.provider === 'anthropic') await streamAnthropic(chat, cfg.apiKey, emit, ctrl.signal)
    else if (chat.provider === 'openai') await streamOpenAICompatible(chat, cfg.apiKey, emit, ctrl.signal, 'https://api.openai.com/v1')
    else if (chat.provider === 'google') await streamGemini(chat, cfg.apiKey, emit, ctrl.signal)
    else if (chat.provider === 'custom') {
      if (!cfg.baseUrl) throw new ProviderError('Custom endpoint has no base URL', 400)
      await streamOpenAICompatible({ ...chat, apiModel: cfg.model || chat.apiModel }, cfg.apiKey, emit, ctrl.signal, cfg.baseUrl, 'Custom endpoint')
    } else throw new ProviderError('Unknown provider', 400)
    emit({ t: 'done' })
  } catch (e) {
    if (!ctrl.signal.aborted) {
      emit({ t: 'error', m: e instanceof ProviderError ? e.message : 'Unexpected server error' })
      if (!(e instanceof ProviderError)) console.error('[aether] chat error:', e?.name, e?.message)
    }
  } finally {
    res.end()
  }
}

async function testProvider(id) {
  const s = store[id]
  if (!s) return { ok: false, message: 'No key configured' }
  let probe = PROBES[id]
  if (!probe) {
    if (!s.baseUrl) return { ok: false, message: 'Custom endpoints need a base URL' }
    probe = (k, base) => [`${base.replace(/\/$/, '')}/models`, k ? { Authorization: `Bearer ${k}` } : {}]
  }
  const [url, headers] = probe(s.apiKey, s.baseUrl)
  const t0 = Date.now()
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(8000) })
    const latencyMs = Date.now() - t0
    return r.ok
      ? { ok: true, message: `Connected (${r.status})`, latencyMs }
      : { ok: false, message: r.status === 401 || r.status === 403 ? 'Key rejected' : `Provider responded ${r.status}`, latencyMs }
  } catch (e) {
    return { ok: false, message: `Network error: ${e?.name === 'TimeoutError' ? 'timeout' : 'unreachable'}` }
  }
}

/* ------------------------------------------------------------ static */
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
}
function serveStatic(req, res, pathname) {
  let file = path.normalize(path.join(DIST, decodeURIComponent(pathname)))
  if (!file.startsWith(DIST)) return json(res, 403, { error: 'Forbidden' })
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
  const ext = path.extname(file)
  res.writeHead(200, {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Cache-Control': file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  })
  fs.createReadStream(file).pipe(res)
}

/* ------------------------------------------------------------ routes */
http
  .createServer(async (req, res) => {
    // Request bodies may contain keys or private chats — never log them.
    const url = new URL(req.url, 'http://x')
    const parts = url.pathname.split('/').filter(Boolean)
    try {
      if (parts[0] !== 'api') {
        if (SERVE_STATIC && (req.method === 'GET' || req.method === 'HEAD')) return serveStatic(req, res, url.pathname)
        return json(res, 404, { error: 'Not found' })
      }
      if (url.pathname === '/api/health')
        return json(res, 200, {
          ok: true,
          version: '2.0.0',
          passwordRequired: !!APP_PASSWORD,
          canManageKeys: canAdmin(req),
          adminTokenEnabled: !!ADMIN_TOKEN,
        })
      if (url.pathname === '/api/chat' && req.method === 'POST') return await handleChat(req, res)

      if (parts[1] === 'providers') {
        const id = parts[2] && decodeURIComponent(parts[2])
        if (req.method === 'GET' && !id) {
          if (!canChat(req)) return json(res, 401, { error: 'Password required', code: 'password' })
          const ids = [...new Set(['openai', 'anthropic', 'google', ...Object.keys(store)])]
          // Without admin rights, reveal only which providers are configured.
          const admin = canAdmin(req)
          return json(res, 200, Object.fromEntries(ids.map((k) => [k, admin ? status(k) : { configured: !!store[k] }])))
        }
        if (!canAdmin(req)) return json(res, 403, { error: 'Admin token required to manage keys', code: 'admin' })
        if (id && !/^[a-z0-9_-]{1,40}$/i.test(id)) return json(res, 400, { error: 'Invalid provider id' })
        if (id && parts[3] === 'test' && req.method === 'POST') {
          const r = await testProvider(id)
          if (store[id]) store[id].lastTest = { ...r, at: Date.now() }
          save()
          return json(res, 200, status(id))
        }
        if (id && req.method === 'PUT') {
          const { apiKey, baseUrl, model } = await readBody(req, 100_000)
          const custom = !['openai', 'anthropic', 'google'].includes(id)
          if (typeof apiKey !== 'string' || (!custom && apiKey.trim().length < 8)) return json(res, 400, { error: 'API key looks invalid' })
          if (custom && (!baseUrl || !/^https?:\/\//.test(baseUrl))) return json(res, 400, { error: 'Base URL must start with http(s)://' })
          store[id] = { apiKey: apiKey.trim(), baseUrl: baseUrl || undefined, model: model || undefined, source: 'ui' }
          save()
          return json(res, 200, status(id))
        }
        if (id && req.method === 'DELETE') {
          delete store[id]
          save()
          return json(res, 200, status(id))
        }
      }
      json(res, 404, { error: 'Not found' })
    } catch (e) {
      if (!res.headersSent) json(res, e?.status || 500, { error: e instanceof ProviderError ? e.message : 'Server error' })
    }
  })
  .listen(PORT, HOST, () => {
    const configured = Object.keys(store).join(', ') || 'none'
    console.log(`[aether] http://${HOST}:${PORT}  static=${SERVE_STATIC}  providers=${configured}  password=${APP_PASSWORD ? 'on' : 'off'}`)
  })
