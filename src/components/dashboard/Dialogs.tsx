import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Download, Globe, Link2, Lock, MessageSquare, Search, SquarePen } from 'lucide-react'
import { useStore } from '@/lib/store'
import { cn, copyText, download, formatDateTime, NEW_CHAT_KEYS } from '@/lib/utils'
import { Button, Kbd, Modal, Segmented } from '@/components/ui'
import { Command } from 'lucide-react'

/* -------------------------------------------------------------- Share */
export function ShareDialog() {
  const cid = useStore((s) => s.shareOpenFor)
  const c = useStore((s) => s.conversations.find((x) => x.id === s.shareOpenFor))
  const { set, patchConversation, toast } = useStore.getState()
  const [copied, setCopied] = useState(false)
  const access = c?.shared?.access ?? 'private'
  const url = c?.shared?.url ?? `https://aether.demo/share/${cid ?? ''}`

  const toMarkdown = () =>
    `# ${c?.title}\n\n` +
    (c?.messages ?? [])
      .map((m) => `**${m.role === 'user' ? 'You' : 'Assistant (simulated)'}** — ${formatDateTime(m.createdAt)}\n\n${m.content}`)
      .join('\n\n---\n\n')

  return (
    <Modal
      open={!!cid}
      onOpenChange={(v) => !v && set({ shareOpenFor: null })}
      title="Share conversation"
      description="Demo mode: links are generated locally and are not publicly hosted."
    >
      {c && (
        <div className="space-y-4 px-5 pt-3 pb-5">
          <div className="rounded-card border border-line bg-surface p-3.5">
            <div className="truncate text-[0.8438rem] font-semibold text-fg">{c.title}</div>
            <div className="mt-0.5 text-[0.75rem] text-muted">
              {c.messages.length} messages · updated {formatDateTime(c.updatedAt)}
            </div>
          </div>
          <Segmented
            className="w-full"
            value={access}
            onChange={(v) => {
              patchConversation(c.id, { shared: { url, access: v } })
              toast(v === 'link' ? 'Link sharing on' : 'Sharing turned off')
            }}
            options={[
              { value: 'private', label: 'Private', icon: <Lock className="size-3.5" /> },
              { value: 'link', label: 'Anyone with link', icon: <Globe className="size-3.5" /> },
            ]}
          />
          <div className={cn('flex items-center gap-2 rounded-ui border border-line-strong bg-panel p-1 pl-3', access === 'private' && 'opacity-50')}>
            <Link2 className="size-4 shrink-0 text-subtle" />
            <span className="min-w-0 flex-1 truncate font-mono text-[0.75rem] text-muted">{url}</span>
            <Button
              size="xs"
              variant="primary"
              disabled={access === 'private'}
              onClick={async () => {
                await copyText(url)
                setCopied(true)
                setTimeout(() => setCopied(false), 1500)
              }}
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? 'Copied' : 'Copy link'}
            </Button>
          </div>
          <p className="text-[0.75rem] leading-relaxed text-muted">
            Messages you send after sharing stay private. Your name and memories are not included in shared links.
          </p>
          <div className="flex justify-between gap-2 border-t border-line pt-4">
            <Button variant="outline" onClick={() => download(`${c.title}.md`, toMarkdown(), 'text/markdown')}>
              <Download className="size-3.5" /> Export Markdown
            </Button>
            <Button variant="ghost" onClick={() => set({ shareOpenFor: null })}>
              Done
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

/* ------------------------------------------------------ Search palette */
export function SearchDialog() {
  const open = useStore((s) => s.searchOpen)
  const conversations = useStore((s) => s.conversations)
  const projects = useStore((s) => s.projects)
  const { set, selectChat, newChat } = useStore.getState()
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    if (open) {
      setQ('')
      setIdx(0)
    }
  }, [open])

  const results = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return conversations
      .filter((c) => c.messages.length)
      .map((c) => {
        if (!ql) return { c, snippet: c.messages[c.messages.length - 1]?.content ?? '' }
        if (c.title.toLowerCase().includes(ql)) return { c, snippet: c.messages[0]?.content ?? '' }
        const m = c.messages.find((x) => x.content.toLowerCase().includes(ql))
        if (!m) return null
        const i = m.content.toLowerCase().indexOf(ql)
        return { c, snippet: (i > 30 ? '…' : '') + m.content.slice(Math.max(0, i - 30), i + 90) }
      })
      .filter(Boolean)
      .sort((a, b) => b!.c.updatedAt - a!.c.updatedAt)
      .slice(0, 8) as { c: (typeof conversations)[number]; snippet: string }[]
  }, [q, conversations])

  const go = (i: number) => {
    const r = results[i]
    if (r) {
      selectChat(r.c.id)
      set({ searchOpen: false })
    }
  }

  const hl = (text: string) => {
    const ql = q.trim()
    if (!ql) return text
    const i = text.toLowerCase().indexOf(ql.toLowerCase())
    if (i < 0) return text
    return (
      <>
        {text.slice(0, i)}
        <mark className="rounded-sm bg-accent-soft px-0.5 text-fg">{text.slice(i, i + ql.length)}</mark>
        {text.slice(i + ql.length)}
      </>
    )
  }

  return (
    <Modal open={open} onOpenChange={(v) => set({ searchOpen: v })} className="top-[14vh] max-w-[620px] translate-y-0">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="size-[18px] text-subtle" />
        <input
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setIdx(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setIdx((i) => Math.min(i + 1, results.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setIdx((i) => Math.max(i - 1, 0))
            } else if (e.key === 'Enter') go(idx)
          }}
          placeholder="Search conversations and messages…"
          aria-label="Search conversations"
          className="h-14 flex-1 bg-transparent text-[0.9375rem] text-fg outline-none placeholder:text-subtle"
        />
        <Kbd>Esc</Kbd>
      </div>
      <div className="scroll-thin max-h-[50vh] overflow-y-auto p-2">
        {!q && (
          <button
            onClick={() => {
              newChat()
              set({ searchOpen: false })
            }}
            className="mb-1 flex h-10 w-full items-center gap-3 rounded-ui px-3 text-[0.8438rem] text-fg hover:bg-hover"
          >
            <SquarePen className="size-4 text-muted" /> New chat
            <span className="ml-auto text-[0.7188rem] text-subtle">{NEW_CHAT_KEYS}</span>
          </button>
        )}
        <div className="px-3 pt-2 pb-1 text-[0.7188rem] font-medium text-subtle">{q ? `${results.length} results` : 'Recent'}</div>
        {results.map((r, i) => {
          const p = projects.find((x) => x.id === r.c.projectId)
          return (
            <button
              key={r.c.id}
              onMouseEnter={() => setIdx(i)}
              onClick={() => go(i)}
              className={cn('flex w-full items-start gap-3 rounded-ui px-3 py-2.5 text-left', i === idx && 'bg-hover')}
            >
              <MessageSquare className="mt-0.5 size-4 shrink-0 text-subtle" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[0.8438rem] font-medium text-fg">{hl(r.c.title)}</span>
                  {p && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[0.6875rem] text-subtle">
                      <span className="size-1.5 rounded-full" style={{ background: p.color }} /> {p.name}
                    </span>
                  )}
                  <span className="ml-auto shrink-0 text-[0.6875rem] text-subtle">{formatDateTime(r.c.updatedAt)}</span>
                </span>
                <span className="mt-0.5 line-clamp-1 text-[0.7812rem] text-muted">{hl(r.snippet.replace(/[#*`>|]/g, ''))}</span>
              </span>
            </button>
          )
        })}
        {q && results.length === 0 && <div className="py-10 text-center text-[0.8125rem] text-subtle">No matches for “{q}”</div>}
      </div>
      <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-[0.7188rem] text-subtle">
        <span className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> navigate
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>↵</Kbd> open
        </span>
        <span className="ml-auto flex items-center gap-1">
          <Command className="size-3" /> K to toggle
        </span>
      </div>
    </Modal>
  )
}
