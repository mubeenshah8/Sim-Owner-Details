import { useMemo, useRef, useState } from 'react'
import {
  Archive,
  ChevronDown,
  Folder,
  FolderInput,
  Keyboard,
  LayoutGrid,
  LogOut,
  Monitor,
  Moon,
  MoreHorizontal,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  Share2,
  Sparkles,
  SquarePen,
  Sun,
  Trash2,
  X,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { useT } from '@/lib/i18n'
import { cn, groupLabel, modKey, NEW_CHAT_KEYS } from '@/lib/utils'
import type { Conversation } from '@/lib/types'
import {
  Avatar,
  Button,
  IconButton,
  Input,
  Kbd,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Modal,
  SubMenu,
  Tooltip,
} from '@/components/ui'
import { AIMark, Wordmark } from './Brand'
import { useConcept } from './scope'

const PROJECT_COLORS = ['#F59E0B', '#8B5CF6', '#10B981', '#3B82F6', '#EF4444', '#EC4899', '#14B8A6', '#64748B']

/* ----------------------------------------------------------- User menu */
export function UserMenu({ compact, side = 'top' }: { compact?: boolean; side?: 'top' | 'right' }) {
  const account = useStore((s) => s.account)
  const prefs = useStore((s) => s.prefs)
  const { setPrefs, openSettings, set, setAccount } = useStore.getState()
  const concept = useConcept()
  const planLabel = account.plan === 'pro' ? 'Pro' : account.plan === 'team' ? 'Team' : 'Free'
  return (
    <Menu>
      <MenuTrigger asChild>
        <button
          className={cn(
            'flex items-center gap-2.5 rounded-ui text-left transition-colors hover:bg-hover',
            compact ? 'size-9 justify-center' : 'w-full p-2',
          )}
          aria-label="Account menu"
        >
          <Avatar name={account.name} src={account.avatar} color={account.avatarColor} size={compact ? 28 : 30} />
          {!compact && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.8125rem] font-medium text-fg">{account.name}</span>
                <span className={cn('block truncate text-[0.7188rem] text-subtle', concept === 'nebula' && 'font-mono tracking-wide')}>
                  {planLabel} plan
                </span>
              </span>
              <ChevronDown className="size-4 text-subtle" />
            </>
          )}
        </button>
      </MenuTrigger>
      <MenuContent side={side} align={side === 'right' ? 'end' : 'start'} className="w-[248px]">
        <div className="flex items-center gap-2.5 px-2 pt-1.5 pb-2">
          <Avatar name={account.name} src={account.avatar} color={account.avatarColor} size={34} />
          <div className="min-w-0">
            <div className="truncate text-[0.8125rem] font-medium">{account.name}</div>
            <div className="truncate text-[0.75rem] text-muted">{account.email}</div>
          </div>
        </div>
        <MenuSeparator />
        <MenuItem icon={<Settings />} onSelect={() => openSettings('general')} shortcut={modKey === 'Ctrl' ? 'Ctrl+,' : '⌘,'}>
          Settings
        </MenuItem>
        <MenuItem icon={<Sparkles />} onSelect={() => openSettings('account')}>
          Upgrade & plan
        </MenuItem>
        <SubMenu label="Theme" icon={<Palette />}>
          <MenuItem icon={<Sun />} checked={prefs.theme === 'light'} onSelect={() => setPrefs({ theme: 'light' })}>
            Light
          </MenuItem>
          <MenuItem icon={<Moon />} checked={prefs.theme === 'dark'} onSelect={() => setPrefs({ theme: 'dark' })}>
            Dark
          </MenuItem>
          <MenuItem icon={<Monitor />} checked={prefs.theme === 'system'} onSelect={() => setPrefs({ theme: 'system' })}>
            System
          </MenuItem>
        </SubMenu>
        <MenuItem icon={<Keyboard />} onSelect={() => openSettings('shortcuts')}>
          Keyboard shortcuts
        </MenuItem>
        <MenuItem icon={<LayoutGrid />} onSelect={() => set({ view: 'showcase', settingsOpen: false })}>
          Switch design
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={<LogOut />} onSelect={() => setAccount({ signedOut: true })}>
          Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}

/* ------------------------------------------------------------ Chat row */
function ChatRow({ c, active }: { c: Conversation; active: boolean }) {
  const { selectChat, patchConversation, deleteConversation, set, toast } = useStore.getState()
  const projects = useStore((s) => s.projects)
  const concept = useConcept()
  const [renaming, setRenaming] = useState(false)
  const [title, setTitle] = useState(c.title)
  const [confirm, setConfirm] = useState(false)
  const project = projects.find((p) => p.id === c.projectId)

  if (renaming)
    return (
      <form
        className="px-1 py-0.5"
        onSubmit={(e) => {
          e.preventDefault()
          patchConversation(c.id, { title: title.trim() || c.title })
          setRenaming(false)
        }}
      >
        <Input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => {
            patchConversation(c.id, { title: title.trim() || c.title })
            setRenaming(false)
          }}
          onKeyDown={(e) => e.key === 'Escape' && setRenaming(false)}
          className="h-8 text-[0.8125rem]"
        />
      </form>
    )

  return (
    <div
      className={cn(
        'group/row relative flex items-center rounded-ui transition-colors',
        active ? 'bg-active text-fg' : 'text-fg/85 hover:bg-hover',
        concept === 'nebula' && active && 'glow-line',
        concept === 'parchment' && 'rounded-[10px]',
      )}
    >
      <button
        onClick={() => selectChat(c.id)}
        className={cn('flex h-[34px] min-w-0 flex-1 items-center gap-2 pr-8 pl-2.5 text-left text-[0.8438rem]', concept === 'atelier' && 'h-[30px] text-[0.8125rem]')}
        title={c.title}
      >
        {concept !== 'monolith' && (
          <span className="size-1.5 shrink-0 rounded-full" style={{ background: project?.color ?? 'transparent' }} />
        )}
        <span className="truncate">{c.title}</span>
      </button>
      <Menu>
        <MenuTrigger asChild>
          <button
            aria-label={`Options for ${c.title}`}
            className={cn(
              'absolute right-1 inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-active hover:text-fg',
              'opacity-0 group-hover/row:opacity-100 focus:opacity-100 data-[state=open]:opacity-100 max-lg:opacity-60',
            )}
          >
            <MoreHorizontal className="size-4" />
          </button>
        </MenuTrigger>
        <MenuContent align="start" className="w-[210px]">
          <MenuItem icon={c.pinned ? <PinOff /> : <Pin />} onSelect={() => patchConversation(c.id, { pinned: !c.pinned })}>
            {c.pinned ? 'Unpin' : 'Pin'}
          </MenuItem>
          <MenuItem icon={<Pencil />} onSelect={() => setTimeout(() => setRenaming(true), 50)}>
            Rename
          </MenuItem>
          <SubMenu label="Move to project" icon={<FolderInput />}>
            <MenuItem checked={!c.projectId} onSelect={() => patchConversation(c.id, { projectId: null })}>
              No project
            </MenuItem>
            {projects.map((p) => (
              <MenuItem
                key={p.id}
                checked={c.projectId === p.id}
                icon={<span className="ml-1 size-2 rounded-full" style={{ background: p.color }} />}
                onSelect={() => {
                  patchConversation(c.id, { projectId: p.id })
                  toast(`Moved to ${p.name}`)
                }}
              >
                {p.name}
              </MenuItem>
            ))}
          </SubMenu>
          <MenuItem icon={<Share2 />} onSelect={() => set({ shareOpenFor: c.id })}>
            Share
          </MenuItem>
          <MenuItem
            icon={<Archive />}
            onSelect={() => {
              deleteConversation(c.id)
              toast('Conversation archived')
            }}
          >
            Archive
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon={<Trash2 />} danger onSelect={() => setConfirm(true)}>
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>
      <Modal open={confirm} onOpenChange={setConfirm} title="Delete conversation?" description={`“${c.title}” will be permanently removed.`}>
        <div className="flex justify-end gap-2 px-5 pt-3 pb-5">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              deleteConversation(c.id)
              setConfirm(false)
              toast('Conversation deleted')
            }}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------- Project dialog */
export function NewProjectDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(PROJECT_COLORS[3])
  const { addProject, set, toast } = useStore.getState()
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="New project" description="Projects group related chats, files and instructions.">
      <form
        className="space-y-4 px-5 pt-3 pb-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          const id = addProject(name.trim(), color)
          set({ projectFilter: id })
          toast(`Project “${name.trim()}” created`, 'success')
          setName('')
          onOpenChange(false)
        }}
      >
        <Input autoFocus placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex items-center gap-2">
          {PROJECT_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              aria-label={`Color ${c}`}
              onClick={() => setColor(c)}
              className={cn('size-6 rounded-full ring-offset-2 ring-offset-panel transition', color === c && 'ring-2 ring-fg/60')}
              style={{ background: c }}
            />
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!name.trim()}>
            Create project
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/* -------------------------------------------------------------- Lists */
export function ConversationLists({ hideProjects }: { hideProjects?: boolean }) {
  const t = useT()
  const concept = useConcept()
  const conversations = useStore((s) => s.conversations)
  const projects = useStore((s) => s.projects)
  const activeId = useStore((s) => s.activeId)
  const filter = useStore((s) => s.projectFilter)
  const q = useStore((s) => s.sidebarQuery)
  const { set, deleteProject, renameProject } = useStore.getState()
  const [newProject, setNewProject] = useState(false)
  const [projectsOpen, setProjectsOpen] = useState(true)
  const [renameProjectState, setRenameProject] = useState<{ id: string; name: string } | null>(null)

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return conversations
      .filter((c) => c.messages.length > 0 || c.id === activeId)
      .filter((c) => !filter || c.projectId === filter)
      .filter(
        (c) =>
          !ql ||
          c.title.toLowerCase().includes(ql) ||
          c.messages.some((m) => m.content.toLowerCase().includes(ql)),
      )
      .sort((a, b) => b.updatedAt - a.updatedAt)
  }, [conversations, filter, q, activeId])

  const pinned = filtered.filter((c) => c.pinned)
  const rest = filtered.filter((c) => !c.pinned)
  const groups: [string, Conversation[]][] = []
  for (const c of rest) {
    const g = groupLabel(c.updatedAt)
    const last = groups[groups.length - 1]
    if (last && last[0] === g) last[1].push(c)
    else groups.push([g, [c]])
  }

  const heading = (label: string, right?: React.ReactNode) => (
    <div
      className={cn(
        'flex h-8 items-center justify-between px-2.5 pt-2 text-[0.7188rem] font-medium text-subtle',
        concept === 'nebula' && 'font-mono text-[0.6562rem] tracking-[0.18em] uppercase',
        concept === 'atelier' && 'text-[0.6875rem] font-semibold tracking-wider uppercase',
        concept === 'parchment' && 'text-[0.75rem]',
      )}
    >
      <span>{label}</span>
      {right}
    </div>
  )

  return (
    <div className="space-y-1">
      {!hideProjects && (
        <div>
          {heading(
            t('projects'),
            <span className="flex items-center">
              <button onClick={() => setNewProject(true)} aria-label={t('newProject')} className="rounded-md p-1 hover:bg-hover hover:text-fg">
                <Plus className="size-3.5" />
              </button>
              <button onClick={() => setProjectsOpen((o) => !o)} aria-label="Toggle projects" className="rounded-md p-1 hover:bg-hover hover:text-fg">
                <ChevronDown className={cn('size-3.5 transition-transform', !projectsOpen && '-rotate-90')} />
              </button>
            </span>,
          )}
          {projectsOpen &&
            projects.map((p) => {
              const count = conversations.filter((c) => c.projectId === p.id).length
              const on = filter === p.id
              return (
                <div key={p.id} className={cn('group/p flex items-center rounded-ui', on ? 'bg-active' : 'hover:bg-hover')}>
                  <button
                    onClick={() => set({ projectFilter: on ? null : p.id })}
                    className="flex h-[34px] min-w-0 flex-1 items-center gap-2.5 px-2.5 text-left text-[0.8438rem] text-fg/90"
                  >
                    <Folder className="size-4 shrink-0" style={{ color: p.color }} fill={`color-mix(in oklab, ${p.color} 22%, transparent)`} />
                    <span className="truncate">{p.name}</span>
                    <span className="ml-auto text-[0.7188rem] text-subtle tabular-nums">{count}</span>
                  </button>
                  <Menu>
                    <MenuTrigger asChild>
                      <button aria-label={`Options for ${p.name}`} className="mr-1 inline-flex size-6 items-center justify-center rounded-md text-muted opacity-0 group-hover/p:opacity-100 hover:bg-active focus:opacity-100 max-lg:opacity-60">
                        <MoreHorizontal className="size-4" />
                      </button>
                    </MenuTrigger>
                    <MenuContent>
                      <MenuItem icon={<Pencil />} onSelect={() => setRenameProject({ id: p.id, name: p.name })}>
                        Rename
                      </MenuItem>
                      <MenuItem icon={<Trash2 />} danger onSelect={() => deleteProject(p.id)}>
                        Delete project
                      </MenuItem>
                    </MenuContent>
                  </Menu>
                </div>
              )
            })}
          {filter && (
            <button onClick={() => set({ projectFilter: null })} className="ml-2.5 mt-1 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[0.7188rem] font-medium text-accent">
              Filtered by project <X className="size-3" />
            </button>
          )}
        </div>
      )}

      {pinned.length > 0 && (
        <div>
          {heading(t('pinned'))}
          {pinned.map((c) => (
            <ChatRow key={c.id} c={c} active={c.id === activeId} />
          ))}
        </div>
      )}

      {groups.map(([g, list]) => (
        <div key={g}>
          {heading(g === 'Today' && !pinned.length ? `${t('recents')} · ${g}` : g)}
          {list.map((c) => (
            <ChatRow key={c.id} c={c} active={c.id === activeId} />
          ))}
        </div>
      ))}

      {filtered.length === 0 && (
        <div className="px-3 py-8 text-center text-[0.7812rem] text-subtle">{t('noResults')}</div>
      )}
      <NewProjectDialog open={newProject} onOpenChange={setNewProject} />
      <Modal open={!!renameProjectState} onOpenChange={(v) => !v && setRenameProject(null)} title="Rename project">
        <form
          className="space-y-4 px-5 pt-3 pb-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (renameProjectState?.name.trim()) renameProject(renameProjectState.id, renameProjectState.name.trim())
            setRenameProject(null)
          }}
        >
          <Input autoFocus value={renameProjectState?.name ?? ''} onChange={(e) => setRenameProject((s) => (s ? { ...s, name: e.target.value } : s))} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setRenameProject(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

/* ---------------------------------------------------------- Search box */
function SidebarSearch() {
  const t = useT()
  const q = useStore((s) => s.sidebarQuery)
  const set = useStore((s) => s.set)
  const ref = useRef<HTMLInputElement>(null)
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle" />
      <input
        ref={ref}
        value={q}
        onChange={(e) => set({ sidebarQuery: e.target.value })}
        placeholder={t('searchChats')}
        aria-label={t('searchChats')}
        className="h-[34px] w-full rounded-ui border border-transparent bg-transparent pr-14 pl-8 text-[0.8438rem] text-fg outline-none placeholder:text-muted hover:bg-hover focus:border-line-strong focus:bg-panel"
      />
      {q ? (
        <button aria-label="Clear search" onClick={() => set({ sidebarQuery: '' })} className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-subtle hover:text-fg">
          <X className="size-3.5" />
        </button>
      ) : (
        <button onClick={() => set({ searchOpen: true })} className="absolute top-1/2 right-2 -translate-y-1/2" aria-label="Open search palette">
          <Kbd>{modKey === 'Ctrl' ? 'Ctrl K' : '⌘K'}</Kbd>
        </button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------- Sidebar */
export function Sidebar({ variant = 'default' }: { variant?: 'default' | 'mobile' }) {
  const t = useT()
  const concept = useConcept()
  const collapsed = useStore((s) => s.sidebarCollapsed) && variant !== 'mobile'
  const { set, newChat } = useStore.getState()

  if (collapsed && concept !== 'atelier' && concept !== 'nebula') {
    return (
      <aside className="hidden w-[60px] shrink-0 flex-col items-center gap-1 border-r border-line bg-surface py-3 lg:flex">
        <IconButton label="Open sidebar" onClick={() => set({ sidebarCollapsed: false })}>
          <PanelLeftOpen />
        </IconButton>
        <IconButton label={t('newChat')} onClick={newChat}>
          <SquarePen />
        </IconButton>
        <IconButton label={t('search')} onClick={() => set({ searchOpen: true })}>
          <Search />
        </IconButton>
        <div className="flex-1" />
        <UserMenu compact side="right" />
      </aside>
    )
  }
  if (collapsed) return null

  const newChatBtn =
    concept === 'parchment' ? (
      <button onClick={newChat} className="flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-[0.875rem] font-medium text-accent hover:bg-hover">
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent text-accent-fg">
          <Plus className="size-4" />
        </span>
        {t('newChat')}
      </button>
    ) : concept === 'prism' ? (
      <button onClick={newChat} className="inline-flex h-11 items-center gap-3 rounded-full bg-hover pr-5 pl-4 text-[0.875rem] font-medium text-muted transition hover:bg-active hover:text-fg">
        <Plus className="size-5" /> {t('newChat')}
      </button>
    ) : concept === 'nebula' ? (
      <button onClick={newChat} className="group flex h-10 w-full items-center gap-2.5 rounded-ui border border-line-strong bg-accent-soft px-3 text-[0.8125rem] font-medium text-fg transition hover:border-accent hover:shadow-[0_0_24px_-6px_var(--accent)]">
        <Plus className="size-4 text-accent" />
        {t('newChat')}
        <span className="ml-auto font-mono text-[0.6562rem] text-subtle">{NEW_CHAT_KEYS}</span>
      </button>
    ) : concept === 'atelier' ? (
      <Button variant="primary" className="w-full" onClick={newChat}>
        <Plus className="size-4" /> {t('newChat')}
        <span className="ml-auto text-[0.6875rem] opacity-70">{NEW_CHAT_KEYS}</span>
      </Button>
    ) : (
      <button onClick={newChat} className="flex h-9 w-full items-center gap-2.5 rounded-ui px-2.5 text-[0.8438rem] font-medium text-fg hover:bg-hover">
        <SquarePen className="size-[17px]" /> {t('newChat')}
      </button>
    )

  return (
    <aside
      className={cn(
        'flex h-full shrink-0 flex-col',
        variant === 'mobile' ? 'w-full' : 'w-[272px]',
        concept === 'monolith' && 'bg-surface',
        concept === 'parchment' && 'bg-surface',
        concept === 'prism' && 'bg-surface',
        concept === 'nebula' && variant !== 'mobile' && 'glass m-3 mr-0 h-[calc(100%-1.5rem)] rounded-card shadow-soft',
        concept === 'nebula' && variant === 'mobile' && 'bg-panel',
        concept === 'atelier' && 'border-r border-line bg-surface',
        variant === 'mobile' && concept !== 'nebula' && 'bg-surface',
      )}
    >
      <div className={cn('flex h-14 shrink-0 items-center gap-2 px-3', concept === 'prism' && 'h-16')}>
        {concept !== 'prism' && concept !== 'atelier' && <AIMark size={concept === 'parchment' ? 22 : 26} />}
        {concept === 'atelier' ? (
          <div className="min-w-0 flex-1">
            <div className="text-[0.8125rem] font-semibold text-fg">Workspace</div>
            <div className="text-[0.7188rem] text-subtle">Design Team · 3 projects</div>
          </div>
        ) : concept === 'prism' ? (
          <span className="flex-1" />
        ) : (
          <Wordmark className="flex-1" />
        )}
        {variant === 'mobile' ? (
          <IconButton label="Close sidebar" onClick={() => set({ mobileSidebar: false })}>
            <X />
          </IconButton>
        ) : (
          <IconButton label="Collapse sidebar" onClick={() => set({ sidebarCollapsed: true })} className={cn(concept === 'prism' && 'order-first')}>
            {concept === 'prism' ? <PanelLeftClose /> : <PanelLeftClose />}
          </IconButton>
        )}
      </div>

      <div className="space-y-1 px-2.5 pb-2">
        {newChatBtn}
        <SidebarSearch />
      </div>

      <nav className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2.5 pb-3" aria-label="Conversations">
        <ConversationLists hideProjects={concept === 'atelier' && variant !== 'mobile' ? false : false} />
      </nav>

      <div className={cn('shrink-0 border-t border-line p-2', concept === 'prism' && 'border-0')}>
        {concept === 'prism' ? (
          <div className="flex items-center gap-1">
            <div className="min-w-0 flex-1">
              <UserMenu />
            </div>
            <Tooltip content={t('settings')}>
              <IconButton label={t('settings')} tip={false} onClick={() => useStore.getState().openSettings('general')}>
                <Settings />
              </IconButton>
            </Tooltip>
          </div>
        ) : (
          <UserMenu />
        )}
      </div>
    </aside>
  )
}
