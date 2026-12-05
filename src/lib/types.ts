import type { ConceptId } from '@/config/concepts'

export interface Attachment {
  id: string
  name: string
  size: number
  mime: string
  kind: 'image' | 'file'
  /** Small images are kept as data URLs so previews survive reloads. */
  dataUrl?: string
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: number
  modelId?: string
  attachments?: Attachment[]
  feedback?: 'up' | 'down' | null
  thinking?: string
  tools?: string[]
  image?: { prompt: string; seed: number }
  status?: 'streaming' | 'done' | 'stopped' | 'error'
  editedAt?: number
  /** True when produced by a real provider through the server, not the demo engine. */
  live?: boolean
  error?: string
}

export interface Conversation {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  pinned: boolean
  projectId: string | null
  modelId: string
  messages: Message[]
  shared?: { url: string; access: 'link' | 'private' }
  temporary?: boolean
}

export interface Project {
  id: string
  name: string
  color: string
  description?: string
}

export type ResponseStyle = 'balanced' | 'concise' | 'detailed' | 'creative' | 'technical'

export interface ModelSettings {
  modelId: string
  mode: 'fast' | 'advanced'
  reasoning: boolean
  reasoningEffort: 'low' | 'medium' | 'high'
  temperature: number
  maxTokens: number
  responseStyle: ResponseStyle
  webSearch: boolean
  imageGen: boolean
  fileAnalysis: boolean
  codingMode: boolean
  memory: boolean
  systemInstructions: string
}

export interface Prefs {
  theme: 'light' | 'dark' | 'system'
  accent: string | null
  language: 'en' | 'es' | 'fr' | 'de' | 'ja'
  fontSize: 'sm' | 'md' | 'lg'
  density: 'compact' | 'comfortable' | 'spacious'
  motion: 'full' | 'reduced' | 'off'
  typingAnimation: boolean
  enterToSend: boolean
}

export interface Personalization {
  customInstructions: string
  aboutYou: string
  tone: 'neutral' | 'friendly' | 'professional' | 'direct'
  length: 'short' | 'medium' | 'long'
  useHeadings: boolean
  useEmoji: boolean
  responseLanguage: string
  aiName: string
  aiPersona: string
}

export interface CustomEndpoint {
  id: string
  name: string
  baseUrl: string
  model: string
}

export interface Privacy {
  saveHistory: boolean
  memory: boolean
  memories: { id: string; text: string; createdAt: number }[]
  trainingOptOut: boolean
  analytics: boolean
  autoDelete: 'never' | '30' | '90' | '365'
}

export interface Account {
  name: string
  email: string
  avatar: string | null
  avatarColor: string
  plan: 'free' | 'pro' | 'team'
  signedOut: boolean
}

export type SettingsSection =
  | 'general'
  | 'personalization'
  | 'models'
  | 'api'
  | 'privacy'
  | 'account'
  | 'shortcuts'

export type { ConceptId }
