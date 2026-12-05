import { memo, useState } from 'react'
import {
  AlertTriangle,
  Brain,
  Check,
  ChevronDown,
  Copy,
  FileText,
  Pencil,
  RefreshCw,
  Share2,
  Square,
  ThumbsDown,
  ThumbsUp,
  Wrench,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { editAndResend, regenerate, stopGeneration } from '@/lib/engine'
import type { Attachment, Message as Msg } from '@/lib/types'
import { modelById } from '@/config/models'
import { cn, copyText, formatBytes, formatDateTime, formatTime } from '@/lib/utils'
import { Avatar, Badge, Button, IconButton, Textarea, Tooltip } from '@/components/ui'
import { Markdown } from './Markdown'
import { AIMark } from './Brand'
import { useConcept } from './scope'

function AttachmentChips({ items, align = 'end' }: { items: Attachment[]; align?: 'start' | 'end' }) {
  return (
    <div className={cn('mb-2 flex flex-wrap gap-2', align === 'end' ? 'justify-end' : 'justify-start')}>
      {items.map((a) =>
        a.kind === 'image' && a.dataUrl ? (
          <img key={a.id} src={a.dataUrl} alt={a.name} className="h-28 max-w-[220px] rounded-ui border border-line object-cover" />
        ) : (
          <div key={a.id} className="flex items-center gap-2.5 rounded-ui border border-line bg-panel py-2 pr-3 pl-2">
            <span className="inline-flex size-8 items-center justify-center rounded-md bg-accent text-accent-fg">
              <FileText className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block max-w-[180px] truncate text-[0.7812rem] font-medium text-fg">{a.name}</span>
              <span className="block text-[0.6875rem] text-subtle">{formatBytes(a.size)}</span>
            </span>
          </div>
        ),
      )}
    </div>
  )
}

/** Procedural placeholder used when "image generation" runs in demo mode. */
function GeneratedImage({ seed, prompt }: { seed: number; prompt: string }) {
  const r = (n: number) => ((Math.sin(seed * 9301 + n * 49297) + 1) / 2)
  const hues = [r(1) * 360, r(2) * 360, r(3) * 360]
  return (
    <figure className="my-3 w-full max-w-[420px] overflow-hidden rounded-card border border-line">
      <svg viewBox="0 0 400 280" className="block w-full" role="img" aria-label={`Simulated image for: ${prompt}`}>
        <defs>
          <linearGradient id={`g${seed}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={`hsl(${hues[0]} 70% 60%)`} />
            <stop offset="1" stopColor={`hsl(${hues[1]} 70% 35%)`} />
          </linearGradient>
          <filter id={`b${seed}`}>
            <feGaussianBlur stdDeviation="28" />
          </filter>
        </defs>
        <rect width="400" height="280" fill={`url(#g${seed})`} />
        <g filter={`url(#b${seed})`} opacity=".9">
          <circle cx={80 + r(4) * 240} cy={60 + r(5) * 160} r={70 + r(6) * 40} fill={`hsl(${hues[2]} 85% 65%)`} />
          <circle cx={60 + r(7) * 280} cy={80 + r(8) * 120} r={50 + r(9) * 40} fill={`hsl(${hues[0]} 90% 75%)`} />
        </g>
        <path d={`M0 ${200 + r(10) * 30} Q 100 ${150 + r(11) * 60} 200 ${200 + r(12) * 20} T 400 ${190 + r(13) * 40} V280 H0z`} fill="rgb(0 0 0 / .25)" />
      </svg>
      <figcaption className="flex items-center justify-between gap-2 bg-panel px-3 py-2 text-[0.7188rem] text-muted">
        <span className="truncate">“{prompt}”</span>
        <Badge>SIMULATED</Badge>
      </figcaption>
    </figure>
  )
}

function Thinking({ text, live }: { text: string; live: boolean }) {
  const [open, setOpen] = useState(false)
  const concept = useConcept()
  return (
    <div className="mb-3">
      <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 text-[0.7812rem] font-medium text-muted hover:text-fg">
        <Brain className={cn('size-3.5', live && 'text-accent')} />
        <span className={cn(live && 'shimmer-text', concept === 'nebula' && 'font-mono text-[0.7188rem] uppercase tracking-wider')}>
          {live ? 'Thinking…' : 'Thought process (simulated)'}
        </span>
        <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
      </button>
      {(open || live) && text && (
        <div className="anim-fade-in mt-2 border-l-2 border-line-strong pl-3 text-[0.7812rem] leading-relaxed whitespace-pre-line text-muted">
          {text}
        </div>
      )}
    </div>
  )
}

const ActionBtn = ({ label, onClick, children, active }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) => (
  <IconButton label={label} size="sm" onClick={onClick} active={active} className={cn(active && 'text-accent')}>
    {children}
  </IconButton>
)

export const MessageView = memo(function MessageView({ m, cid, isLast }: { m: Msg; cid: string; isLast: boolean }) {
  const concept = useConcept()
  const account = useStore((s) => s.account)
  const { patchMessage, toast, set } = useStore.getState()
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(m.content)
  const streaming = m.status === 'streaming'

  /* ------------------------------------------------------------- USER */
  if (m.role === 'user') {
    if (editing)
      return (
        <div className="anim-fade-in ml-auto w-full max-w-[85%] rounded-card border border-line-strong bg-panel p-2 shadow-soft">
          <Textarea
            autoFocus
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="border-0 bg-transparent focus:shadow-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                setEditing(false)
                editAndResend(cid, m.id, draft)
              }
              if (e.key === 'Escape') setEditing(false)
            }}
          />
          <div className="flex items-center justify-between gap-2 px-1 pt-1">
            <span className="text-[0.7188rem] text-subtle">Saving will regenerate the reply below.</span>
            <div className="flex gap-2">
              <Button variant="ghost" size="xs" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="xs"
                disabled={!draft.trim()}
                onClick={() => {
                  setEditing(false)
                  editAndResend(cid, m.id, draft)
                }}
              >
                Save & submit
              </Button>
            </div>
          </div>
        </div>
      )

    const bubble = (
      <div
        className={cn(
          'text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-bubble-fg',
          concept === 'monolith' && 'rounded-[22px] bg-bubble px-4 py-2.5',
          concept === 'parchment' && 'font-reading text-[1rem]',
          concept === 'prism' && 'rounded-[22px] rounded-tr-md bg-bubble px-4 py-3',
          concept === 'nebula' && 'rounded-ui border border-[color-mix(in_oklab,var(--accent)_30%,transparent)] bg-bubble px-4 py-2.5 backdrop-blur',
          concept === 'atelier' && 'rounded-ui border border-line bg-bubble px-3.5 py-2.5 text-[0.875rem]',
        )}
      >
        {m.content}
      </div>
    )

    const actions = (
      <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/msg:opacity-100 focus-within:opacity-100 max-lg:opacity-100">
        <span className="mr-1 text-[0.6875rem] text-subtle tabular-nums" title={formatDateTime(m.createdAt)}>
          {formatTime(m.createdAt)}
          {m.editedAt ? ' · edited' : ''}
        </span>
        <ActionBtn
          label={copied ? 'Copied' : 'Copy'}
          onClick={async () => {
            await copyText(m.content)
            setCopied(true)
            setTimeout(() => setCopied(false), 1400)
          }}
        >
          {copied ? <Check /> : <Copy />}
        </ActionBtn>
        <ActionBtn
          label="Edit prompt"
          onClick={() => {
            setDraft(m.content)
            setEditing(true)
          }}
        >
          <Pencil />
        </ActionBtn>
      </div>
    )

    if (concept === 'parchment')
      return (
        <div className="group/msg anim-fade-up">
          <div className="flex gap-3 rounded-card bg-bubble px-4 py-3.5">
            <Avatar name={account.name} src={account.avatar} color={account.avatarColor} size={26} className="mt-0.5" />
            <div className="min-w-0 flex-1">
              {m.attachments && <AttachmentChips items={m.attachments} align="start" />}
              {bubble}
            </div>
          </div>
          <div className="mt-1 flex justify-end">{actions}</div>
        </div>
      )

    return (
      <div className="group/msg anim-fade-up flex flex-col items-end">
        {m.attachments && <AttachmentChips items={m.attachments} />}
        {m.content && <div className={cn('max-w-[85%]', concept === 'atelier' && 'max-w-[90%]')}>{bubble}</div>}
        <div className="mt-1">{actions}</div>
      </div>
    )
  }

  /* -------------------------------------------------------- ASSISTANT */
  const model = modelById(m.modelId ?? '')
  const empty = streaming && !m.content && !m.thinking

  return (
    <div
      className={cn(
        'group/msg anim-fade-up flex gap-3.5',
        concept === 'nebula' && 'glass rounded-card p-4 pl-5 shadow-soft sm:p-5 sm:pl-6',
        concept === 'atelier' && 'gap-3',
      )}
    >
      {concept !== 'parchment' && concept !== 'nebula' && <AIMark size={concept === 'atelier' ? 26 : 28} className="mt-0.5" />}
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          {concept === 'parchment' && <AIMark size={18} />}
          {concept === 'nebula' && <AIMark size={20} />}
          <span className={cn('text-[0.8125rem] font-semibold text-fg', concept === 'nebula' && 'font-mono text-[0.7188rem] tracking-wider uppercase')}>
            {model.name}
          </span>
          {m.live ? (
            <Tooltip content={`Real reply from ${model.apiModel} via your server`}>
              <span>
                <Badge color="#16a34a" className="cursor-help">LIVE</Badge>
              </span>
            </Tooltip>
          ) : (
            <Tooltip content="Generated locally by the demo engine — not a real model output">
              <span>
                <Badge className="cursor-help">SIMULATED</Badge>
              </span>
            </Tooltip>
          )}
          {m.status === 'stopped' && <Badge color="#d97706">STOPPED</Badge>}
          {m.status === 'error' && <Badge color="#dc2626">ERROR</Badge>}
        </div>

        {m.tools && m.tools.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {m.tools.map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[0.7188rem] text-muted">
                <Wrench className="size-3" /> {t}
              </span>
            ))}
          </div>
        )}

        {m.thinking !== undefined && <Thinking text={m.thinking} live={streaming && !m.content} />}

        {empty ? (
          <div className="flex h-7 items-center gap-1.5" aria-label="Generating">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-2 rounded-full bg-accent" style={{ animation: `pulse-dot 1.2s ${i * 0.16}s infinite ease-in-out` }} />
            ))}
          </div>
        ) : (
          <>
            {m.image && <GeneratedImage seed={m.image.seed} prompt={m.image.prompt} />}
            {m.status === 'error' && (
              <div role="alert" className="mb-2 flex items-start gap-2 rounded-ui border border-red-500/30 bg-red-500/8 px-3 py-2.5 text-[0.8125rem] text-fg">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-500" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium">The reply failed</div>
                  <div className="mt-0.5 break-words text-muted">{m.error}</div>
                </div>
                <Button size="xs" variant="outline" onClick={() => regenerate(cid, m.id)}>
                  <RefreshCw className="size-3" /> Retry
                </Button>
              </div>
            )}
            <Markdown
              text={m.content}
              className={cn(
                'text-[0.9375rem] text-fg',
                concept === 'parchment' && 'font-reading text-[1.0312rem] leading-[1.75]',
                concept === 'atelier' && 'text-[0.875rem]',
                streaming && 'is-streaming',
              )}
            />
          </>
        )}

        {streaming ? (
          <div className="mt-3">
            <Button size="xs" variant="outline" onClick={() => stopGeneration(m.id)}>
              <Square className="size-3 fill-current" /> Stop generating
            </Button>
          </div>
        ) : (
          <div
            className={cn(
              'mt-2 -ml-1.5 flex items-center gap-0.5 transition-opacity',
              !isLast && 'opacity-0 group-hover/msg:opacity-100 focus-within:opacity-100 max-lg:opacity-100',
            )}
          >
            <ActionBtn
              label={copied ? 'Copied' : 'Copy response'}
              onClick={async () => {
                await copyText(m.content)
                setCopied(true)
                setTimeout(() => setCopied(false), 1400)
              }}
            >
              {copied ? <Check /> : <Copy />}
            </ActionBtn>
            <ActionBtn
              label="Good response"
              active={m.feedback === 'up'}
              onClick={() => {
                patchMessage(cid, m.id, { feedback: m.feedback === 'up' ? null : 'up' })
                if (m.feedback !== 'up') toast('Thanks for the feedback')
              }}
            >
              <ThumbsUp />
            </ActionBtn>
            <ActionBtn
              label="Bad response"
              active={m.feedback === 'down'}
              onClick={() => {
                patchMessage(cid, m.id, { feedback: m.feedback === 'down' ? null : 'down' })
                if (m.feedback !== 'down') toast('Feedback noted — we’ll use it to improve')
              }}
            >
              <ThumbsDown />
            </ActionBtn>
            <ActionBtn label="Regenerate" onClick={() => regenerate(cid, m.id)}>
              <RefreshCw />
            </ActionBtn>
            <ActionBtn label="Share" onClick={() => set({ shareOpenFor: cid })}>
              <Share2 />
            </ActionBtn>
            <span className="ml-1.5 text-[0.6875rem] text-subtle tabular-nums" title={formatDateTime(m.createdAt)}>
              {formatTime(m.createdAt)}
            </span>
          </div>
        )}
      </div>
    </div>
  )
})
