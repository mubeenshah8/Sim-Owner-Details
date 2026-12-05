import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  Account,
  Attachment,
  ConceptId,
  Conversation,
  CustomEndpoint,
  Message,
  ModelSettings,
  Personalization,
  Prefs,
  Privacy,
  Project,
  SettingsSection,
} from './types'
import { SEED_CONVERSATIONS, SEED_PROJECTS } from './seed'
import { MODELS } from '@/config/models'
import { uid } from './utils'

export interface Toast {
  id: string
  text: string
  tone?: 'default' | 'success' | 'error'
}

interface State {
  // navigation
  view: 'showcase' | 'app'
  concept: ConceptId
  previewConcept: ConceptId | null
  settingsOpen: boolean
  settingsSection: SettingsSection
  searchOpen: boolean
  modelPanelOpen: boolean
  shareOpenFor: string | null
  sidebarCollapsed: boolean
  mobileSidebar: boolean
  inspectorOpen: boolean
  projectFilter: string | null
  sidebarQuery: string

  // data
  conversations: Conversation[]
  projects: Project[]
  activeId: string | null
  draft: string
  draftAttachments: Attachment[]

  // settings
  prefs: Prefs
  model: ModelSettings
  enabledModels: Record<string, boolean>
  defaultModel: string
  personalization: Personalization
  customEndpoints: CustomEndpoint[]
  privacy: Privacy
  account: Account

  toasts: Toast[]
}

interface Actions {
  set: (p: Partial<State>) => void
  openConcept: (id: ConceptId) => void
  toast: (text: string, tone?: Toast['tone']) => void
  dismissToast: (id: string) => void
  openSettings: (section?: SettingsSection) => void

  newChat: () => void
  selectChat: (id: string) => void
  ensureConversation: () => string
  addMessage: (cid: string, m: Message) => void
  patchMessage: (cid: string, mid: string, p: Partial<Message>) => void
  truncateAfter: (cid: string, mid: string, inclusive?: boolean) => void
  patchConversation: (cid: string, p: Partial<Conversation>) => void
  deleteConversation: (cid: string) => void
  deleteAllConversations: () => void
  importConversations: (c: Conversation[]) => void

  addProject: (name: string, color: string) => string
  deleteProject: (id: string) => void
  renameProject: (id: string, name: string) => void

  setPrefs: (p: Partial<Prefs>) => void
  setModel: (p: Partial<ModelSettings>) => void
  setPersonalization: (p: Partial<Personalization>) => void
  setPrivacy: (p: Partial<Privacy>) => void
  setAccount: (p: Partial<Account>) => void
}

const defaultModel: ModelSettings = {
  modelId: 'claude-sonnet',
  mode: 'advanced',
  reasoning: false,
  reasoningEffort: 'medium',
  temperature: 0.7,
  maxTokens: 4096,
  responseStyle: 'balanced',
  webSearch: false,
  imageGen: false,
  fileAnalysis: true,
  codingMode: false,
  memory: true,
  systemInstructions: '',
}

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      view: 'showcase',
      concept: 'monolith',
      previewConcept: null,
      settingsOpen: false,
      settingsSection: 'general',
      searchOpen: false,
      modelPanelOpen: false,
      shareOpenFor: null,
      sidebarCollapsed: false,
      mobileSidebar: false,
      inspectorOpen: true,
      projectFilter: null,
      sidebarQuery: '',

      conversations: SEED_CONVERSATIONS,
      projects: SEED_PROJECTS,
      activeId: null,
      draft: '',
      draftAttachments: [],

      prefs: {
        theme: 'system',
        accent: null,
        language: 'en',
        fontSize: 'md',
        density: 'comfortable',
        motion: 'full',
        typingAnimation: true,
        enterToSend: true,
      },
      model: defaultModel,
      enabledModels: Object.fromEntries(MODELS.map((m) => [m.id, true])),
      defaultModel: 'claude-sonnet',
      personalization: {
        customInstructions: '',
        aboutYou: '',
        tone: 'friendly',
        length: 'medium',
        useHeadings: true,
        useEmoji: false,
        responseLanguage: 'Same as my message',
        aiName: 'Aether',
        aiPersona: 'A thoughtful collaborator who explains trade-offs clearly.',
      },
      customEndpoints: [],
      privacy: {
        saveHistory: true,
        memory: true,
        memories: [
          { id: 'm1', text: 'Prefers TypeScript examples over JavaScript.', createdAt: Date.now() - 6 * 86400000 },
          { id: 'm2', text: 'Works on a product design team.', createdAt: Date.now() - 12 * 86400000 },
          { id: 'm3', text: 'Likes concise answers with a summary table.', createdAt: Date.now() - 20 * 86400000 },
        ],
        trainingOptOut: true,
        analytics: false,
        autoDelete: 'never',
      },
      account: {
        name: 'Alex Morgan',
        email: 'alex@example.com',
        avatar: null,
        avatarColor: '#6366F1',
        plan: 'pro',
        signedOut: false,
      },
      toasts: [],

      set: (p) => set(p),
      openConcept: (id) =>
        set({ concept: id, view: 'app', previewConcept: null, settingsOpen: false, mobileSidebar: false }),
      toast: (text, tone = 'default') => {
        const id = uid()
        set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }))
        setTimeout(() => get().dismissToast(id), 2600)
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      openSettings: (section) =>
        set((s) => ({ settingsOpen: true, settingsSection: section ?? s.settingsSection, mobileSidebar: false })),

      newChat: () =>
        set({ activeId: null, draft: '', draftAttachments: [], mobileSidebar: false, settingsOpen: false }),
      selectChat: (id) => {
        const c = get().conversations.find((x) => x.id === id)
        set({
          activeId: id,
          mobileSidebar: false,
          settingsOpen: false,
          ...(c ? { model: { ...get().model, modelId: c.modelId } } : {}),
        })
      },
      ensureConversation: () => {
        const s = get()
        if (s.activeId && s.conversations.some((c) => c.id === s.activeId)) return s.activeId
        const id = uid()
        const c: Conversation = {
          id,
          title: 'New conversation',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          pinned: false,
          projectId: s.projectFilter,
          modelId: s.model.modelId,
          messages: [],
          temporary: !s.privacy.saveHistory,
        }
        set({ conversations: [c, ...s.conversations], activeId: id })
        return id
      },
      addMessage: (cid, m) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === cid ? { ...c, messages: [...c.messages, m], updatedAt: Date.now() } : c,
          ),
        })),
      patchMessage: (cid, mid, p) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === cid
              ? { ...c, messages: c.messages.map((m) => (m.id === mid ? { ...m, ...p } : m)) }
              : c,
          ),
        })),
      truncateAfter: (cid, mid, inclusive = false) =>
        set((s) => ({
          conversations: s.conversations.map((c) => {
            if (c.id !== cid) return c
            const i = c.messages.findIndex((m) => m.id === mid)
            if (i < 0) return c
            return { ...c, messages: c.messages.slice(0, inclusive ? i : i + 1) }
          }),
        })),
      patchConversation: (cid, p) =>
        set((s) => ({ conversations: s.conversations.map((c) => (c.id === cid ? { ...c, ...p } : c)) })),
      deleteConversation: (cid) =>
        set((s) => ({
          conversations: s.conversations.filter((c) => c.id !== cid),
          activeId: s.activeId === cid ? null : s.activeId,
        })),
      deleteAllConversations: () => set({ conversations: [], activeId: null }),
      importConversations: (c) => set((s) => ({ conversations: [...c, ...s.conversations] })),

      addProject: (name, color) => {
        const id = uid()
        set((s) => ({ projects: [...s.projects, { id, name, color }] }))
        return id
      },
      deleteProject: (id) =>
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          conversations: s.conversations.map((c) => (c.projectId === id ? { ...c, projectId: null } : c)),
          projectFilter: s.projectFilter === id ? null : s.projectFilter,
        })),
      renameProject: (id, name) =>
        set((s) => ({ projects: s.projects.map((p) => (p.id === id ? { ...p, name } : p)) })),

      setPrefs: (p) => set((s) => ({ prefs: { ...s.prefs, ...p } })),
      setModel: (p) => set((s) => ({ model: { ...s.model, ...p } })),
      setPersonalization: (p) => set((s) => ({ personalization: { ...s.personalization, ...p } })),
      setPrivacy: (p) => set((s) => ({ privacy: { ...s.privacy, ...p } })),
      setAccount: (p) => set((s) => ({ account: { ...s.account, ...p } })),
    }),
    {
      name: 'aether-ui-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        view: s.view,
        concept: s.concept,
        sidebarCollapsed: s.sidebarCollapsed,
        inspectorOpen: s.inspectorOpen,
        // temporary chats are never written to storage
        conversations: s.conversations
          .filter((c) => !c.temporary)
          .map((c) => ({
            ...c,
            messages: c.messages.map((m) =>
              m.status === 'streaming' ? { ...m, status: 'stopped' as const } : m,
            ),
          })),
        projects: s.projects,
        activeId: s.activeId,
        prefs: s.prefs,
        model: s.model,
        enabledModels: s.enabledModels,
        defaultModel: s.defaultModel,
        personalization: s.personalization,
        customEndpoints: s.customEndpoints,
        privacy: s.privacy,
        account: s.account,
      }),
      // Merge settings objects key-by-key so fields added in newer versions get defaults.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>
        const obj = <K extends 'prefs' | 'model' | 'personalization' | 'privacy' | 'account' | 'enabledModels'>(k: K) => ({
          ...current[k],
          ...(p[k] ?? {}),
        })
        return {
          ...current,
          ...p,
          prefs: obj('prefs'),
          model: obj('model'),
          personalization: obj('personalization'),
          privacy: obj('privacy'),
          account: obj('account'),
          enabledModels: obj('enabledModels'),
        }
      },
    },
  ),
)

export const activeConversation = (s: State) => s.conversations.find((c) => c.id === s.activeId) ?? null
