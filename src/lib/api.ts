/**
 * Client for the provider-configuration server (server/index.mjs).
 *
 * SECURITY MODEL
 *  - API keys are sent once, over the wire, to the local server and are
 *    held there (memory or a git-ignored file). The browser never stores
 *    them — not in localStorage, state, or logs.
 *  - The server only ever returns a masked hint (e.g. "sk-…a1b2").
 *  - When the server isn't running (e.g. static preview), the UI stays in
 *    demo mode and refuses to accept keys.
 */
export type ProviderKey = 'openai' | 'anthropic' | 'google' | string

export interface ProviderStatus {
  configured: boolean
  hint?: string
  baseUrl?: string
  lastTest?: { ok: boolean; at: number; message: string; latencyMs?: number }
}

const BASE = '/api'

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 8000)
  try {
    const r = await fetch(BASE + path, {
      ...init,
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    })
    const ct = r.headers.get('content-type') ?? ''
    if (!ct.includes('application/json')) throw new Error('backend-unavailable')
    const body = await r.json()
    if (!r.ok) throw new Error(body?.error ?? `HTTP ${r.status}`)
    return body as T
  } finally {
    clearTimeout(t)
  }
}

export const api = {
  health: () => req<{ ok: true; version: string }>('/health'),
  providers: () => req<Record<string, ProviderStatus>>('/providers'),
  saveKey: (id: ProviderKey, apiKey: string, baseUrl?: string) =>
    req<ProviderStatus>(`/providers/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ apiKey, baseUrl }),
    }),
  removeKey: (id: ProviderKey) => req<ProviderStatus>(`/providers/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  test: (id: ProviderKey) => req<ProviderStatus>(`/providers/${encodeURIComponent(id)}/test`, { method: 'POST' }),
}
