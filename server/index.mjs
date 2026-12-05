// Minimal provider-configuration server (zero dependencies).
//
//   npm run server        → http://localhost:8787  (Vite proxies /api here)
//
// Keys are accepted from the settings UI, kept server-side only, and never
// echoed back in full. Set PERSIST_KEYS=1 to keep them in a git-ignored
// file (server/.secrets.json, mode 600); otherwise they live in memory.
// You can also pre-configure keys with environment variables:
//   OPENAI_API_KEY, ANTHROPIC_API_KEY, GEMINI_API_KEY
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.PORT || 8787)
const HOST = process.env.HOST || '127.0.0.1'
const dir = path.dirname(fileURLToPath(import.meta.url))
const FILE = path.join(dir, '.secrets.json')
const PERSIST = process.env.PERSIST_KEYS === '1'

/** @type {Record<string, {apiKey: string, baseUrl?: string, lastTest?: object}>} */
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
  if (process.env[env] && !store[id]) store[id] = { apiKey: process.env[env] }
}

const save = () => {
  if (PERSIST) fs.writeFileSync(FILE, JSON.stringify(store), { mode: 0o600 })
}
const mask = (k) => (k ? `${k.slice(0, 3)}…${k.slice(-4)}` : undefined)
const status = (id) => {
  const s = store[id]
  return s
    ? { configured: true, hint: mask(s.apiKey), baseUrl: s.baseUrl, lastTest: s.lastTest }
    : { configured: false }
}

const PROBES = {
  openai: (k, base) => [`${base || 'https://api.openai.com/v1'}/models`, { Authorization: `Bearer ${k}` }],
  anthropic: (k, base) => [
    `${base || 'https://api.anthropic.com/v1'}/models`,
    { 'x-api-key': k, 'anthropic-version': '2023-06-01' },
  ],
  google: (k, base) => [`${base || 'https://generativelanguage.googleapis.com/v1beta'}/models`, { 'x-goog-api-key': k }],
}

async function testProvider(id) {
  const s = store[id]
  if (!s) return { ok: false, message: 'No key configured' }
  const probe = PROBES[id] ?? ((k, base) => [`${base?.replace(/\/$/, '')}/models`, { Authorization: `Bearer ${k}` }])
  if (!PROBES[id] && !s.baseUrl) return { ok: false, message: 'Custom endpoints need a base URL' }
  const [url, headers] = probe(s.apiKey, s.baseUrl)
  const t0 = Date.now()
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(7000) })
    const latencyMs = Date.now() - t0
    return r.ok
      ? { ok: true, message: `Connected (${r.status})`, latencyMs }
      : { ok: false, message: `Provider responded ${r.status}`, latencyMs }
  } catch (e) {
    return { ok: false, message: `Network error: ${e?.name === 'TimeoutError' ? 'timeout' : 'unreachable'}` }
  }
}

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}

const readBody = (req) =>
  new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (c) => {
      data += c
      if (data.length > 1e5) req.destroy()
    })
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {})
      } catch (e) {
        reject(e)
      }
    })
  })

http
  .createServer(async (req, res) => {
    // Never log request bodies — they may contain keys.
    const url = new URL(req.url, 'http://x')
    const parts = url.pathname.split('/').filter(Boolean) // ['api','providers',id,'test']
    try {
      if (url.pathname === '/api/health') return json(res, 200, { ok: true, version: '1.0.0' })
      if (parts[0] === 'api' && parts[1] === 'providers') {
        const id = parts[2] && decodeURIComponent(parts[2])
        if (!id && req.method === 'GET')
          return json(res, 200, Object.fromEntries([...new Set(['openai', 'anthropic', 'google', ...Object.keys(store)])].map((k) => [k, status(k)])))
        if (id && !/^[a-z0-9_-]{1,40}$/i.test(id)) return json(res, 400, { error: 'Invalid provider id' })
        if (id && parts[3] === 'test' && req.method === 'POST') {
          const r = await testProvider(id)
          if (store[id]) store[id].lastTest = { ...r, at: Date.now() }
          save()
          return json(res, 200, status(id))
        }
        if (id && req.method === 'PUT') {
          const { apiKey, baseUrl } = await readBody(req)
          if (typeof apiKey !== 'string' || apiKey.trim().length < 8) return json(res, 400, { error: 'API key looks invalid' })
          if (baseUrl && !/^https?:\/\//.test(baseUrl)) return json(res, 400, { error: 'Base URL must start with http(s)://' })
          store[id] = { apiKey: apiKey.trim(), baseUrl: baseUrl || undefined }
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
    } catch {
      json(res, 500, { error: 'Server error' })
    }
  })
  .listen(PORT, HOST, () => console.log(`[aether] provider config server on http://${HOST}:${PORT}`))
