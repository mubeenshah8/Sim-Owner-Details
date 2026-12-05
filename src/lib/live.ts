/**
 * Live connection state: is the server reachable, and which providers have
 * a key configured on it. Not persisted — re-checked on every load.
 */
import { create } from 'zustand'
import { api, ApiError, type ProviderStatus } from './api'
import type { ModelDef } from '@/config/models'
import type { CustomEndpoint } from './types'

export type Backend = 'checking' | 'online' | 'offline'

interface LiveState {
  backend: Backend
  providers: Record<string, ProviderStatus>
  passwordRequired: boolean
  /** True when the password gate should be shown (missing or wrong password). */
  locked: boolean
  canManageKeys: boolean
  adminTokenEnabled: boolean
  refresh: () => Promise<void>
}

export const useLive = create<LiveState>((set) => ({
  backend: 'checking',
  providers: {},
  passwordRequired: false,
  locked: false,
  canManageKeys: false,
  adminTokenEnabled: false,
  refresh: async () => {
    try {
      const h = await api.health()
      set({ backend: 'online', passwordRequired: h.passwordRequired, canManageKeys: h.canManageKeys, adminTokenEnabled: h.adminTokenEnabled })
      try {
        set({ providers: await api.providers(), locked: false })
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) set({ locked: true, providers: {} })
        else throw e
      }
    } catch {
      set({ backend: 'offline', providers: {}, locked: false })
    }
  },
}))

/** Server key id for a model: the provider, or the custom endpoint's id. */
export function keyIdFor(model: ModelDef, endpoints: CustomEndpoint[]) {
  if (model.provider !== 'custom') return model.provider
  const providers = useLive.getState().providers
  return endpoints.find((e) => providers[e.id]?.configured)?.id ?? 'custom'
}

export function isModelLive(model: ModelDef, endpoints: CustomEndpoint[]) {
  const s = useLive.getState()
  return s.backend === 'online' && !s.locked && !!s.providers[keyIdFor(model, endpoints)]?.configured
}

/** React hook variant — re-renders when the connection changes. */
export function useModelLive(model: ModelDef, endpoints: CustomEndpoint[]) {
  const backend = useLive((s) => s.backend)
  const providers = useLive((s) => s.providers)
  const locked = useLive((s) => s.locked)
  if (backend !== 'online' || locked) return false
  if (model.provider !== 'custom') return !!providers[model.provider]?.configured
  return !!providers.custom?.configured || endpoints.some((e) => providers[e.id]?.configured)
}
