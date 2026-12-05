/**
 * MOCK MODEL CATALOGUE
 * --------------------
 * Configurable placeholder data used until real APIs are connected.
 * Context lengths, tiers and capabilities here are illustrative values —
 * edit them to match the providers you actually configure on the server.
 */

export type ProviderId = 'openai' | 'anthropic' | 'google' | 'custom'

export type Capability =
  | 'vision'
  | 'files'
  | 'web'
  | 'image-gen'
  | 'code'
  | 'reasoning'
  | 'voice'

export interface ModelDef {
  id: string
  name: string
  provider: ProviderId
  /** Identifier that would be sent to the provider API (server side). */
  apiModel: string
  tier: 'fast' | 'advanced'
  description: string
  contextTokens: number
  maxOutputTokens: number
  supportsTemperature: boolean
  capabilities: Capability[]
  speed: 1 | 2 | 3
  intelligence: 1 | 2 | 3
  isNew?: boolean
}

export const PROVIDERS: Record<ProviderId, { name: string; short: string; color: string }> = {
  openai: { name: 'OpenAI', short: 'OA', color: '#10A37F' },
  anthropic: { name: 'Anthropic', short: 'AN', color: '#C2643F' },
  google: { name: 'Google Gemini', short: 'GG', color: '#4285F4' },
  custom: { name: 'Custom endpoint', short: 'CU', color: '#8B5CF6' },
}

export const MODELS: ModelDef[] = [
  {
    id: 'claude-opus',
    name: 'Claude Opus',
    provider: 'anthropic',
    apiModel: 'claude-opus-5-5',
    tier: 'advanced',
    description: 'Deepest reasoning for complex, long-horizon work.',
    contextTokens: 200_000,
    maxOutputTokens: 32_000,
    supportsTemperature: true,
    capabilities: ['vision', 'files', 'web', 'code', 'reasoning'],
    speed: 1,
    intelligence: 3,
    isNew: true,
  },
  {
    id: 'claude-sonnet',
    name: 'Claude Sonnet',
    provider: 'anthropic',
    apiModel: 'claude-sonnet-5-5',
    tier: 'advanced',
    description: 'Balanced intelligence and speed for everyday work.',
    contextTokens: 200_000,
    maxOutputTokens: 64_000,
    supportsTemperature: true,
    capabilities: ['vision', 'files', 'web', 'code', 'reasoning'],
    speed: 2,
    intelligence: 3,
  },
  {
    id: 'claude-haiku',
    name: 'Claude Haiku',
    provider: 'anthropic',
    apiModel: 'claude-haiku-5-5',
    tier: 'fast',
    description: 'Fast, lightweight answers and quick edits.',
    contextTokens: 200_000,
    maxOutputTokens: 8_000,
    supportsTemperature: true,
    capabilities: ['vision', 'files', 'code'],
    speed: 3,
    intelligence: 2,
  },
  {
    id: 'gpt-flagship',
    name: 'GPT Flagship',
    provider: 'openai',
    apiModel: 'gpt-4.1',
    tier: 'advanced',
    description: 'General-purpose multimodal model with image output.',
    contextTokens: 128_000,
    maxOutputTokens: 16_000,
    supportsTemperature: true,
    capabilities: ['vision', 'files', 'web', 'image-gen', 'code', 'voice'],
    speed: 2,
    intelligence: 3,
  },
  {
    id: 'gpt-reasoner',
    name: 'GPT Reasoner',
    provider: 'openai',
    apiModel: 'o3',
    tier: 'advanced',
    description: 'Thinks before answering. Fixed sampling temperature.',
    contextTokens: 200_000,
    maxOutputTokens: 100_000,
    supportsTemperature: false,
    capabilities: ['vision', 'files', 'web', 'code', 'reasoning'],
    speed: 1,
    intelligence: 3,
  },
  {
    id: 'gemini-pro',
    name: 'Gemini Pro',
    provider: 'google',
    apiModel: 'gemini-2.5-pro',
    tier: 'advanced',
    description: 'Very long context for large documents and codebases.',
    contextTokens: 1_000_000,
    maxOutputTokens: 64_000,
    supportsTemperature: true,
    capabilities: ['vision', 'files', 'web', 'code', 'reasoning'],
    speed: 2,
    intelligence: 3,
  },
  {
    id: 'gemini-flash',
    name: 'Gemini Flash',
    provider: 'google',
    apiModel: 'gemini-2.5-flash',
    tier: 'fast',
    description: 'Low-latency multimodal model with image generation.',
    contextTokens: 1_000_000,
    maxOutputTokens: 8_000,
    supportsTemperature: true,
    capabilities: ['vision', 'files', 'web', 'image-gen', 'voice'],
    speed: 3,
    intelligence: 2,
  },
  {
    id: 'local-llama',
    name: 'Local Model',
    provider: 'custom',
    apiModel: 'llama-3.3-70b-instruct',
    tier: 'fast',
    description: 'Any OpenAI-compatible endpoint you host yourself.',
    contextTokens: 128_000,
    maxOutputTokens: 4_000,
    supportsTemperature: true,
    capabilities: ['code'],
    speed: 2,
    intelligence: 2,
  },
]

export const CAPABILITY_META: Record<Capability, { label: string; color: string }> = {
  vision: { label: 'Vision', color: '#3B82F6' },
  files: { label: 'Files', color: '#64748B' },
  web: { label: 'Web', color: '#0EA5E9' },
  'image-gen': { label: 'Image gen', color: '#EC4899' },
  code: { label: 'Code', color: '#22A06B' },
  reasoning: { label: 'Reasoning', color: '#8B5CF6' },
  voice: { label: 'Voice', color: '#F59E0B' },
}

export const modelById = (id: string) => MODELS.find((m) => m.id === id) ?? MODELS[1]

export const formatTokens = (n: number) =>
  n >= 1_000_000 ? `${n / 1_000_000}M` : `${Math.round(n / 1000)}K`
