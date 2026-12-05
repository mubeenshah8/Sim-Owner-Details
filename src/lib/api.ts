/**
 * Client for the Aether server (server/index.mjs).
 *
 * SECURITY MODEL
 *  - Provider API keys live only on the server (environment variables, or
 *    sent once from Settings). The browser never stores them — not in
 *    localStorage, state or logs — and the server only returns a masked hint.
 *  - The optional site password (APP_PASSWORD) is kept in sessionStorage so
 *    visitors don't retype it on every request; the admin token (ADMIN_TOKEN)
 *    stays in memory only and is gone on reload.
 */
export type ProviderKey = 'openai' | 'anthropic' | 'google' | string

export interface ProviderStatus {
  configured: boolean
  hint?: string
  baseUrl?: string
  model?: string
  source?: 'env' | 'ui'
  lastTest?: { ok: boolean; at: number; message: string; latencyMs?: number }
}

export interface Health {
  ok: true
  version: string
  passwordRequired: boolean
  canManageKeys: boolean
  adminTokenEnabled: boolean
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message)
  }
}

const BASE = '/api'
const PW_KEY = 'aether-app-password'
let adminToken = ''

export const auth = {
  get password() {
    try {
      return sessionStorage.getItem(PW_KEY) ?? ''
    } catch {
      return ''
    }
  },
  setPassword(v: string) {
    try {
      if (v) sessionStorage.setItem(PW_KEY, v)
      else sessionStorage.removeItem(PW_KEY)
    } catch {
      /* storage unavailable */
    }
  },
  get adminToken() {
    return adminToken
  },
  setAdminToken(v: string) {
    adminToken = v
  },
}

export function authHeaders(): Record<string, string> {
  const h: Record<string, string> = {}
  if (auth.password) h['x-app-password'] = auth.password
  if (adminToken) h['x-admin-token'] = adminToken
  return h
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 12000)
  try {
    const r = await fetch(BASE + path, {
      ...init,
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', ...authHeaders(), ...(init?.headers ?? {}) },
    })
    const ct = r.headers.get('content-type') ?? ''
    if (!ct.includes('application/json')) throw new ApiError('backend-unavailable', 0)
    const body = await r.json()
    if (!r.ok) throw new ApiError(body?.error ?? `HTTP ${r.status}`, r.status, body?.code)
    return body as T
  } catch (e) {
    if (e instanceof ApiError) throw e
    throw new ApiError('backend-unavailable', 0)
  } finally {
    clearTimeout(t)
  }
}

export const api = {
  health: () => req<Health>('/health'),
  providers: () => req<Record<string, ProviderStatus>>('/providers'),
  saveKey: (id: ProviderKey, apiKey: string, baseUrl?: string, model?: string) =>
    req<ProviderStatus>(`/providers/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ apiKey, baseUrl, model }),
    }),
  removeKey: (id: ProviderKey) => req<ProviderStatus>(`/providers/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  test: (id: ProviderKey) => req<ProviderStatus>(`/providers/${encodeURIComponent(id)}/test`, { method: 'POST' }),
}
