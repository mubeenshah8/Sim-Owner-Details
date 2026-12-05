import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  Bot,
  FlaskConical,
  FolderKanban,
  LayoutGrid,
  Library,
  Menu as MenuIcon,
  MessageSquare,
  PanelLeftOpen,
  PanelRightOpen,
  Search,
  Settings,
  Share2,
  SlidersHorizontal,
  SquarePen,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { useT } from '@/lib/i18n'
import { modelById, PROVIDERS, formatTokens } from '@/config/models'
import { cn } from '@/lib/utils'
import type { ConceptId } from '@/config/concepts'
import { Button, IconButton, Input, Modal, Tooltip } from '@/components/ui'
import { Sidebar, UserMenu } from './Sidebar'
import { MessageView } from './Message'
import { Composer } from './Composer'
import { EmptyState } from './EmptyState'
import { ModelSelector, ModelSettingsDialog } from './ModelSelector'
import { SearchDialog, ShareDialog } from './Dialogs'
import { Inspector } from './Inspector'
import { AIMark, Wordmark } from './Brand'
import { ChatOverrideCtx, Scope, useActiveConversation, useConcept } from './scope'
import { SettingsView } from '@/components/settings/SettingsView'
import { Toasts } from './Toasts'
import { useLive, useModelLive } from '@/lib/live'
import { auth } from '@/lib/api'

/* ------------------------------------------------------------ Header */
function useCurrentLive() {
  const model = useStore((s) => s.model)
  const endpoints = useStore((s) => s.customEndpoints)
  const m = modelById(model.modelId)
  return { m, live: useModelLive(m, endpoints) }
}

function DemoBadge() {
  const t = useT()
  const set = useStore((s) => s.openSettings)
  const { m, live } = useCurrentLive()
  if (live)
    return (
      <Tooltip content={`Connected — ${m.name} replies come from ${PROVIDERS[m.provider].name} (${m.apiModel}) through your server.`}>
        <button onClick={() => set('api')} className="inline-flex h-6 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 text-[0.6875rem] font-semibold text-emerald-700 dark:text-emerald-400">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          <span className="hidden sm:inline">Live</span>
        </button>
      </Tooltip>
    )
  return (
    <Tooltip content={`No API key for ${PROVIDERS[m.provider].name} on the server — replies are simulated locally. Click to configure.`}>
      <button onClick={() => set('api')} className="inline-flex h-6 items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 text-[0.6875rem] font-semibold text-amber-600 dark:text-amber-400">
        <FlaskConical className="size-3" />
        <span className="hidden sm:inline">{t('demo')}</span>
      </button>
    </Tooltip>
  )
}

function Header() {
  const concept = useConcept()
  const t = useT()
  const conv = useActiveConversation()
  const collapsed = useStore((s) => s.sidebarCollapsed)
  const inspectorOpen = useStore((s) => s.inspectorOpen)
  const model = useStore((s) => s.model)
  const { set, newChat } = useStore.getState()
  const m = modelById(model.modelId)

  const left = (
    <>
      <IconButton label="Open menu" className="lg:hidden" onClick={() => set({ mobileSidebar: true })}>
        <MenuIcon />
      </IconButton>
      {collapsed && (concept === 'nebula' || concept === 'atelier') && (
        <IconButton label="Open sidebar" className="max-lg:hidden" onClick={() => set({ sidebarCollapsed: false })}>
          <PanelLeftOpen />
        </IconButton>
      )}
    </>
  )

  const right = (
    <>
      <DemoBadge />
      {conv && conv.messages.length > 0 && (
        <>
          {concept === 'monolith' || concept === 'prism' ? (
            <IconButton label={t('share')} onClick={() => set({ shareOpenFor: conv.id })}>
              <Share2 />
            </IconButton>
          ) : (
            <Button variant={concept === 'atelier' ? 'outline' : 'ghost'} size="sm" onClick={() => set({ shareOpenFor: conv.id })} className="max-sm:hidden">
              <Share2 className="size-3.5" /> {t('share')}
            </Button>
          )}
        </>
      )}
      {concept !== 'atelier' && (
        <IconButton label="Model settings" onClick={() => set({ modelPanelOpen: true })}>
          <SlidersHorizontal />
        </IconButton>
      )}
      {concept === 'atelier' && !inspectorOpen && (
        <IconButton label="Show inspector" className="max-xl:hidden" onClick={() => set({ inspectorOpen: true })}>
          <PanelRightOpen />
        </IconButton>
      )}
      {concept === 'atelier' && (
        <IconButton label="Model settings" className="xl:hidden" onClick={() => set({ modelPanelOpen: true })}>
          <SlidersHorizontal />
        </IconButton>
      )}
      <IconButton label={t('newChat')} className="lg:hidden" onClick={newChat}>
        <SquarePen />
      </IconButton>
    </>
  )

  if (concept === 'parchment')
    return (
      <header className="flex h-14 shrink-0 items-center gap-2 px-3">
        {left}
        <div className="flex min-w-0 flex-1 items-center justify-center">
          {conv?.messages.length ? (
            <span className="truncate font-display text-[1rem] text-fg">{conv.title}</span>
          ) : (
            <ModelSelector />
          )}
        </div>
        <div className="flex items-center gap-1">{right}</div>
      </header>
    )

  if (concept === 'prism')
    return (
      <header className="flex h-16 shrink-0 items-center gap-2 px-3">
        {left}
        <div className="flex min-w-0 flex-1 flex-col items-start pl-1">
          <span className="text-[1.25rem] leading-none font-medium tracking-tight text-fg">Aether</span>
          <div className="-ml-2.5">
            <ModelSelector variant="compact" />
          </div>
        </div>
        <div className="flex items-center gap-1">{right}</div>
      </header>
    )

  if (concept === 'nebula')
    return (
      <header className="mx-3 mt-3 flex h-12 shrink-0 items-center gap-2 rounded-card px-2 glass shadow-soft">
        {left}
        <ModelSelector />
        <div className="hidden items-center gap-3 border-l border-line pl-3 font-mono text-[0.6562rem] tracking-wider text-subtle uppercase md:flex">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-[var(--accent-2)] shadow-[0_0_8px_var(--accent-2)]" /> link: local
          </span>
          <span>ctx {formatTokens(m.contextTokens)}</span>
          <span>temp {m.supportsTemperature ? model.temperature.toFixed(1) : '—'}</span>
          {model.reasoning && <span className="text-accent">reasoning:{model.reasoningEffort}</span>}
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-1">{right}</div>
      </header>
    )

  if (concept === 'atelier')
    return (
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3">
        {left}
        <div className="flex min-w-0 flex-1 items-center gap-2 text-[0.8125rem]">
          <span className="hidden text-subtle sm:inline">{useStore.getState().projects.find((p) => p.id === conv?.projectId)?.name ?? 'Chats'}</span>
          <span className="hidden text-subtle sm:inline">/</span>
          <span className="truncate font-medium text-fg">{conv?.title ?? 'New conversation'}</span>
        </div>
        <div className="max-sm:hidden">
          <ModelSelector variant="chip" />
        </div>
        <div className="flex items-center gap-1">{right}</div>
      </header>
    )

  return (
    <header className="flex h-14 shrink-0 items-center gap-1 px-2">
      {left}
      <ModelSelector />
      <div className="flex-1" />
      <div className="flex items-center gap-1">{right}</div>
    </header>
  )
}

/* ----------------------------------------------------------- Thread */
function Thread() {
  const concept = useConcept()
  const conv = useActiveConversation()
  const ref = useRef<HTMLDivElement>(null)
  const [atBottom, setAtBottom] = useState(true)
  const last = conv?.messages[conv.messages.length - 1]
  const sig = `${conv?.id}:${conv?.messages.length}:${last?.content.length}:${last?.thinking?.length}`

  useLayoutEffect(() => {
    const el = ref.current
    if (el && atBottom) el.scrollTop = el.scrollHeight
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
    setAtBottom(true)
  }, [conv?.id])

  if (!conv) return null
  const width =
    concept === 'parchment' ? 'max-w-[700px]' : concept === 'atelier' ? 'max-w-[820px]' : concept === 'prism' ? 'max-w-[800px]' : 'max-w-[768px]'

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget
          setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80)
        }}
        className="scroll-thin h-full overflow-y-auto"
      >
        <div className={cn('mx-auto flex w-full flex-col px-4 pt-6 pb-10 sm:px-6', width)} style={{ gap: 'var(--gap-msg)' }}>
          {conv.messages.map((m, i) => (
            <MessageView key={m.id} m={m} cid={conv.id} isLast={i === conv.messages.length - 1} />
          ))}
        </div>
      </div>
      {!atBottom && (
        <button
          aria-label="Scroll to bottom"
          onClick={() => ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' })}
          className="anim-pop absolute bottom-3 left-1/2 inline-flex size-9 -translate-x-1/2 items-center justify-center rounded-full border border-line-strong bg-panel text-fg shadow-pop hover:bg-hover"
        >
          <ArrowDown className="size-4" />
        </button>
      )}
    </div>
  )
}

function ChatArea() {
  const concept = useConcept()
  const conv = useActiveConversation()
  const { m, live } = useCurrentLive()
  const hasMessages = !!conv && conv.messages.length > 0
  const width =
    concept === 'parchment' ? 'max-w-[700px]' : concept === 'atelier' ? 'max-w-[820px]' : concept === 'prism' ? 'max-w-[800px]' : 'max-w-[768px]'

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {hasMessages ? (
        <>
          <Thread />
          <div className={cn('mx-auto w-full px-3 pb-3 sm:px-6', width)}>
            <Composer />
            <p className={cn('mt-2 text-center text-[0.7188rem] text-subtle', concept === 'nebula' && 'font-mono text-[0.6562rem] tracking-wide')}>
              {live ? (
                concept === 'atelier' ? (
                  <>
                    {PROVIDERS[m.provider].name} · {m.apiModel} · live — AI can make mistakes, check important info
                  </>
                ) : (
                  <>{m.name} can make mistakes. Check important info.</>
                )
              ) : concept === 'atelier' ? (
                <>
                  {PROVIDERS[m.provider].name} · {m.name} · demo mode — responses are simulated, not real model output
                </>
              ) : (
                <>Demo mode — replies are simulated locally. Add an API key in Settings for real responses.</>
              )}
            </p>
          </div>
        </>
      ) : (
        <div className="scroll-thin flex min-h-0 flex-1 flex-col overflow-y-auto">
          <EmptyState />
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------ Atelier rail */
function AtelierRail() {
  const { set, newChat, openSettings } = useStore.getState()
  const collapsed = useStore((s) => s.sidebarCollapsed)
  const settingsOpen = useStore((s) => s.settingsOpen)
  const item = (label: string, icon: React.ReactNode, onClick: () => void, active?: boolean) => (
    <Tooltip content={label} side="right">
      <button
        aria-label={label}
        onClick={onClick}
        className={cn(
          'relative inline-flex size-10 items-center justify-center rounded-[10px] text-[var(--rail-fg)] transition hover:bg-white/8 hover:text-white [&_svg]:size-[19px]',
          active && 'bg-white/10 text-white before:absolute before:-left-[10px] before:h-5 before:w-[3px] before:rounded-r before:bg-accent',
        )}
      >
        {icon}
      </button>
    </Tooltip>
  )
  return (
    <nav className="hidden w-[60px] shrink-0 flex-col items-center gap-1 bg-[var(--rail)] py-3 lg:flex" aria-label="Workspace">
      <AIMark size={32} className="mb-3" />
      {item('Chats', <MessageSquare />, () => set({ settingsOpen: false, sidebarCollapsed: collapsed ? false : collapsed }), !settingsOpen)}
      {item('New chat', <SquarePen />, newChat)}
      {item('Search', <Search />, () => set({ searchOpen: true }))}
      {item('Projects', <FolderKanban />, () => set({ sidebarCollapsed: false, settingsOpen: false }))}
      {item('Models', <Bot />, () => set({ modelPanelOpen: true }))}
      {item('Library', <Library />, () => useStore.getState().toast('Library is a placeholder in this demo'))}
      <div className="flex-1" />
      {item('Switch design', <LayoutGrid />, () => set({ view: 'showcase' }))}
      {item('Settings', <Settings />, () => openSettings(), settingsOpen)}
      <div className="mt-1 [&_button]:hover:bg-white/10">
        <UserMenu compact side="right" />
      </div>
    </nav>
  )
}

/* ---------------------------------------------------- Signed out */
function SignedOut() {
  const setAccount = useStore((s) => s.setAccount)
  const set = useStore((s) => s.set)
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-6 text-center">
      <AIMark size={48} />
      <div>
        <Wordmark className="text-[1.375rem]" />
        <p className="mt-2 text-[0.875rem] text-muted">You’ve been signed out (demo). Your local data is still on this device.</p>
      </div>
      <div className="flex gap-2">
        <Button variant="primary" size="md" onClick={() => setAccount({ signedOut: false })}>
          Sign back in
        </Button>
        <Button variant="outline" size="md" onClick={() => set({ view: 'showcase' })}>
          View designs
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ Shell */
function Shell() {
  const concept = useConcept()
  const mobileSidebar = useStore((s) => s.mobileSidebar)
  const settingsOpen = useStore((s) => s.settingsOpen)
  const inspectorOpen = useStore((s) => s.inspectorOpen)
  const signedOut = useStore((s) => s.account.signedOut)
  const set = useStore((s) => s.set)

  if (signedOut) return <SignedOut />

  return (
    <div className="relative flex h-full overflow-hidden">
      {concept === 'nebula' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="aurora top-[-20%] left-[-10%] size-[55vw] bg-[var(--aurora-1)]" />
          <div className="aurora right-[-15%] bottom-[-25%] size-[50vw] bg-[var(--aurora-2)]" style={{ animationDelay: '-8s' }} />
          <div className="aurora top-[30%] left-[40%] size-[30vw] bg-[var(--aurora-3)]" style={{ animationDelay: '-16s' }} />
          <div className="grid-bg absolute inset-0 opacity-60" />
        </div>
      )}

      {concept === 'atelier' && <AtelierRail />}

      {/* desktop sidebar */}
      <div className="relative hidden lg:flex">
        <Sidebar />
      </div>

      {/* mobile drawer */}
      <div className={cn('fixed inset-0 z-50 lg:hidden', mobileSidebar ? 'pointer-events-auto' : 'pointer-events-none')}>
        <div
          onClick={() => set({ mobileSidebar: false })}
          className={cn('absolute inset-0 bg-black/45 transition-opacity duration-300', mobileSidebar ? 'opacity-100' : 'opacity-0')}
        />
        <div
          className={cn(
            'absolute inset-y-0 left-0 flex w-[86vw] max-w-[320px] shadow-pop transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)]',
            mobileSidebar ? 'translate-x-0' : '-translate-x-full',
          )}
          role="dialog"
          aria-label="Navigation"
        >
          <Sidebar variant="mobile" />
        </div>
      </div>

      <main
        className={cn(
          'relative flex min-w-0 flex-1 flex-col',
          concept === 'monolith' && 'bg-bg',
          concept === 'parchment' && 'bg-bg',
          concept === 'prism' && 'bg-bg',
          concept === 'atelier' && 'bg-bg',
        )}
      >
        {settingsOpen ? (
          <SettingsView />
        ) : (
          <>
            <Header />
            <ChatArea />
          </>
        )}
      </main>

      {concept === 'atelier' && inspectorOpen && !settingsOpen && <Inspector />}
    </div>
  )
}

/* ------------------------------------------------------ Password gate */
function PasswordGate() {
  const locked = useLive((s) => s.locked)
  const refresh = useLive((s) => s.refresh)
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Modal open={locked} onOpenChange={() => {}} hideClose title="This site is password-protected" description="Enter the access password to chat with the connected AI models.">
      <form
        className="space-y-3 px-5 pt-3 pb-5"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          auth.setPassword(value)
          await refresh()
          setBusy(false)
          if (useLive.getState().locked) {
            auth.setPassword('')
            setError('Wrong password')
          } else setValue('')
        }}
      >
        <Input type="password" autoFocus autoComplete="current-password" placeholder="Password" value={value} onChange={(e) => (setValue(e.target.value), setError(''))} aria-label="Password" />
        {error && <p className="text-[0.8125rem] text-danger">{error}</p>}
        <div className="flex justify-between gap-2">
          <Button type="button" variant="ghost" onClick={() => useLive.setState({ locked: false, backend: 'offline' })}>
            Continue in demo mode
          </Button>
          <Button type="submit" disabled={!value || busy}>
            {busy ? 'Checking…' : 'Unlock'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/* ------------------------------------------------- Keyboard shortcuts */
function useShortcuts(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const h = (e: KeyboardEvent) => {
      const s = useStore.getState()
      const mod = e.metaKey || e.ctrlKey
      const typing = (e.target as HTMLElement)?.closest('input, textarea, select, [contenteditable]')
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        s.set({ searchOpen: !s.searchOpen })
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault()
        s.newChat()
      } else if (mod && (e.key === '\\' || e.key.toLowerCase() === 'b')) {
        e.preventDefault()
        if (window.innerWidth < 1024) s.set({ mobileSidebar: !s.mobileSidebar })
        else s.set({ sidebarCollapsed: !s.sidebarCollapsed })
      } else if (mod && e.key === ',') {
        e.preventDefault()
        s.settingsOpen ? s.set({ settingsOpen: false }) : s.openSettings()
      } else if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault()
        const list = s.conversations.filter((c) => c.messages.length).sort((a, b) => b.updatedAt - a.updatedAt)
        const pinned = list.filter((c) => c.pinned)
        const ordered = [...pinned, ...list.filter((c) => !c.pinned)]
        if (!ordered.length) return
        const i = ordered.findIndex((c) => c.id === s.activeId)
        const next = e.key === 'ArrowDown' ? Math.min(i + 1, ordered.length - 1) : Math.max(i - 1, 0)
        s.selectChat(ordered[i < 0 ? 0 : next].id)
      } else if (e.key === '/' && !typing && !mod) {
        e.preventDefault()
        window.dispatchEvent(new Event('aether:focus-composer'))
      } else if (e.key === 'Escape' && s.settingsOpen && !typing) {
        s.set({ settingsOpen: false })
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [enabled])
}

export function Dashboard({
  concept,
  interactive = true,
  className,
  mode,
  chatId,
}: {
  concept: ConceptId
  interactive?: boolean
  className?: string
  mode?: 'light' | 'dark'
  chatId?: string
}) {
  useShortcuts(interactive)
  useEffect(() => {
    if (interactive) useLive.getState().refresh()
  }, [interactive])
  return (
    <Scope concept={concept} className={cn('h-full w-full', className)} forceMode={mode}>
      <ChatOverrideCtx.Provider value={chatId ?? null}>
        <Shell />
      </ChatOverrideCtx.Provider>
      {interactive && (
        <>
          <ModelSettingsDialog />
          <ShareDialog />
          <SearchDialog />
          <PasswordGate />
          <Toasts />
        </>
      )}
    </Scope>
  )
}

