import { useEffect, useRef, useState } from 'react'
import {
  ArrowUp,
  Brain,
  FileText,
  Globe,
  Image as ImageIcon,
  ImagePlus,
  Mic,
  Paperclip,
  Plus,
  Square,
  Upload,
  X,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { sendPrompt, stopGeneration } from '@/lib/engine'
import { useT } from '@/lib/i18n'
import { modelById } from '@/config/models'
import { cn, formatBytes, uid } from '@/lib/utils'
import type { Attachment } from '@/lib/types'
import { rememberFile } from '@/lib/files'
import { IconButton, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, Tooltip } from '@/components/ui'
import { ModelSelector } from './ModelSelector'
import { useActiveConversation, useConcept } from './scope'

const MAX_FILE = 20 * 1024 * 1024

function readAsDataUrl(f: File) {
  return new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = rej
    r.readAsDataURL(f)
  })
}

/* Minimal typing for the Web Speech API. */
type SpeechRec = {
  lang: string
  interimResults: boolean
  continuous: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
}

function useVoice(onText: (t: string) => void) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [supported] = useState(() => typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window))
  const rec = useRef<SpeechRec | null>(null)
  const base = useRef('')

  useEffect(() => {
    if (!recording) return
    setSeconds(0)
    const i = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(i)
  }, [recording])

  const start = (current: string) => {
    base.current = current
    setRecording(true)
    if (!supported) return
    const W = window as unknown as Record<string, new () => SpeechRec>
    const R = W.SpeechRecognition ?? W.webkitSpeechRecognition
    const r = new R()
    r.lang = navigator.language || 'en-US'
    r.interimResults = true
    r.continuous = true
    r.onresult = (e) => {
      let text = ''
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript
      onText((base.current ? base.current + ' ' : '') + text)
    }
    r.onend = () => setRecording(false)
    r.onerror = () => setRecording(false)
    rec.current = r
    try {
      r.start()
    } catch {
      setRecording(false)
    }
  }
  const stop = () => {
    rec.current?.stop()
    rec.current = null
    setRecording(false)
  }
  return { recording, seconds, supported, start, stop }
}

export function Composer({ hero }: { hero?: boolean }) {
  const t = useT()
  const concept = useConcept()
  const draft = useStore((s) => s.draft)
  const attachments = useStore((s) => s.draftAttachments)
  const model = useStore((s) => s.model)
  const enterToSend = useStore((s) => s.prefs.enterToSend)
  const conv = useActiveConversation()
  const streamingId = conv?.messages.find((m) => m.status === 'streaming')?.id ?? null
  const { set, setModel, toast } = useStore.getState()
  const taRef = useRef<HTMLTextAreaElement>(null)
  const imgRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const m = modelById(model.modelId)
  const voice = useVoice((text) => set({ draft: text }))

  useEffect(() => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = '0px'
    ta.style.height = Math.min(ta.scrollHeight, 240) + 'px'
  }, [draft])

  useEffect(() => {
    const h = () => taRef.current?.focus()
    window.addEventListener('aether:focus-composer', h)
    return () => window.removeEventListener('aether:focus-composer', h)
  }, [])

  const addFiles = async (files: FileList | File[]) => {
    const next: Attachment[] = []
    for (const f of Array.from(files)) {
      if (f.size > MAX_FILE) {
        toast(`${f.name} is larger than 20 MB`, 'error')
        continue
      }
      const isImg = f.type.startsWith('image/')
      if (isImg && !m.capabilities.includes('vision')) toast(`${m.name} can’t view images — attached anyway`, 'error')
      const id = uid()
      rememberFile(id, f)
      next.push({
        id,
        name: f.name,
        size: f.size,
        mime: f.type,
        kind: isImg ? 'image' : 'file',
        dataUrl: isImg && f.size < 1.5 * 1024 * 1024 ? await readAsDataUrl(f) : undefined,
      })
    }
    if (next.length) set({ draftAttachments: [...useStore.getState().draftAttachments, ...next] })
  }

  const submit = () => {
    if (streamingId) return
    if (voice.recording) voice.stop()
    sendPrompt(draft)
  }
  const canSend = !!draft.trim() || attachments.length > 0

  const pill = (on: boolean, label: string, icon: React.ReactNode, onClick: () => void, disabled?: boolean, tip?: string) => (
    <Tooltip content={tip ?? label}>
      <button
        onClick={onClick}
        disabled={disabled}
        aria-pressed={on}
        className={cn(
          'inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[0.7812rem] font-medium transition-colors disabled:opacity-40 [&_svg]:size-4',
          on ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-hover hover:text-fg',
          concept === 'atelier' && 'rounded-ui',
        )}
      >
        {icon}
        <span className="hidden sm:inline">{label}</span>
      </button>
    </Tooltip>
  )

  return (
    <div
      className={cn('relative w-full', hero ? '' : '')}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files)
      }}
    >
      <input ref={imgRef} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && (addFiles(e.target.files), (e.target.value = ''))} />
      <input ref={fileRef} type="file" multiple hidden accept=".pdf,.txt,.md,.csv,.json,.doc,.docx,.xls,.xlsx,.ts,.tsx,.js,.py" onChange={(e) => e.target.files && (addFiles(e.target.files), (e.target.value = ''))} />

      <div
        className={cn(
          'relative bg-[var(--composer)] transition-shadow',
          concept === 'monolith' && 'rounded-[28px] border border-line-strong shadow-soft focus-within:shadow-pop',
          concept === 'parchment' && 'rounded-card border border-line-strong shadow-soft focus-within:border-accent/50',
          concept === 'prism' && 'grad-border rounded-[28px]',
          concept === 'nebula' && 'glass rounded-card shadow-pop focus-within:border-[color-mix(in_oklab,var(--accent)_55%,transparent)] focus-within:shadow-[0_0_0_1px_var(--accent),0_0_40px_-10px_var(--accent)]',
          concept === 'atelier' && 'rounded-card border border-line-strong shadow-soft focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-soft)]',
          dragging && 'ring-2 ring-accent',
        )}
      >
        {dragging && (
          <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-[inherit] bg-accent-soft text-[0.8125rem] font-medium text-accent backdrop-blur-sm">
            <Upload className="size-4" /> Drop files to attach
          </div>
        )}

        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-3 pt-3">
            {attachments.map((a) => (
              <div key={a.id} className="group/att relative">
                {a.kind === 'image' && a.dataUrl ? (
                  <img src={a.dataUrl} alt={a.name} className="size-14 rounded-ui border border-line object-cover" />
                ) : (
                  <div className="flex h-14 items-center gap-2 rounded-ui border border-line bg-panel pr-3 pl-2">
                    <span className={cn('inline-flex size-9 items-center justify-center rounded-md text-white', a.kind === 'image' ? 'bg-sky-500' : 'bg-rose-500')}>
                      {a.kind === 'image' ? <ImageIcon className="size-4" /> : <FileText className="size-4" />}
                    </span>
                    <span>
                      <span className="block max-w-[140px] truncate text-[0.75rem] font-medium text-fg">{a.name}</span>
                      <span className="block text-[0.6875rem] text-subtle">{formatBytes(a.size)}</span>
                    </span>
                  </div>
                )}
                <button
                  aria-label={`Remove ${a.name}`}
                  onClick={() => set({ draftAttachments: attachments.filter((x) => x.id !== a.id) })}
                  className="absolute -top-1.5 -right-1.5 inline-flex size-5 items-center justify-center rounded-full bg-fg text-bg shadow"
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {voice.recording ? (
          <div className="flex h-[52px] items-center gap-3 px-4">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-60" />
              <span className="relative inline-flex size-2.5 rounded-full bg-red-500" />
            </span>
            <div className="flex h-6 flex-1 items-center gap-[3px] overflow-hidden" aria-hidden>
              {Array.from({ length: 48 }).map((_, i) => (
                <span key={i} className="h-full w-[3px] origin-center rounded-full bg-accent/70" style={{ animation: `wave ${0.7 + ((i * 37) % 9) / 10}s ${(i % 7) * 0.08}s ease-in-out infinite` }} />
              ))}
            </div>
            <span className="font-mono text-[0.75rem] text-muted tabular-nums">
              0:{String(voice.seconds).padStart(2, '0')}
            </span>
            {!voice.supported && <span className="hidden text-[0.7188rem] text-subtle md:inline">Speech recognition unavailable — UI demo</span>}
          </div>
        ) : (
          <textarea
            ref={taRef}
            rows={1}
            value={draft}
            onChange={(e) => set({ draft: e.target.value })}
            onPaste={(e) => {
              const files = Array.from(e.clipboardData.files)
              if (files.length) {
                e.preventDefault()
                addFiles(files)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && (enterToSend || e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                submit()
              }
            }}
            placeholder={concept === 'parchment' ? `${t('howCanIHelp')}` : concept === 'prism' ? `${t('askAnything')}` : concept === 'nebula' ? `${t('askAnything')}…` : t('askAnything')}
            aria-label="Message"
            className={cn(
              'scroll-thin block max-h-60 w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-fg outline-none placeholder:text-subtle',
              concept === 'parchment' ? 'font-reading text-[1.0312rem]' : 'text-[0.9375rem]',
              hero && 'min-h-[56px]',
              concept === 'atelier' && 'text-[0.875rem]',
            )}
          />
        )}

        <div className="flex items-center gap-1 px-2 pt-1 pb-2">
          <Menu>
            <MenuTrigger asChild>
              <button aria-label="Add attachments and tools" className="inline-flex size-8 items-center justify-center rounded-full text-muted transition hover:bg-hover hover:text-fg data-[state=open]:bg-hover">
                <Plus className="size-[18px]" />
              </button>
            </MenuTrigger>
            <MenuContent side="top" className="w-[230px]">
              <MenuItem icon={<ImagePlus />} onSelect={() => imgRef.current?.click()}>
                Upload image
              </MenuItem>
              <MenuItem icon={<Paperclip />} onSelect={() => fileRef.current?.click()}>
                Upload file
              </MenuItem>
              <MenuSeparator />
              <MenuItem icon={<Globe />} checked={model.webSearch} onSelect={() => setModel({ webSearch: !model.webSearch })}>
                Web search
              </MenuItem>
              <MenuItem
                icon={<ImageIcon />}
                checked={model.imageGen}
                onSelect={() =>
                  m.capabilities.includes('image-gen')
                    ? setModel({ imageGen: !model.imageGen })
                    : toast(`${m.name} doesn’t support image generation`, 'error')
                }
              >
                Create image
              </MenuItem>
              <MenuItem icon={<Brain />} checked={model.reasoning} onSelect={() => (m.capabilities.includes('reasoning') ? setModel({ reasoning: !model.reasoning }) : toast(`${m.name} doesn’t support reasoning mode`, 'error'))}>
                Reasoning mode
              </MenuItem>
            </MenuContent>
          </Menu>

          {concept !== 'monolith' && pill(model.webSearch, 'Search', <Globe />, () => setModel({ webSearch: !model.webSearch }), !m.capabilities.includes('web'), m.capabilities.includes('web') ? 'Web search' : `Not supported by ${m.name}`)}
          {pill(model.reasoning, concept === 'prism' ? 'Thinking' : 'Think', <Brain />, () => setModel({ reasoning: !model.reasoning }), !m.capabilities.includes('reasoning'), m.capabilities.includes('reasoning') ? 'Reasoning mode' : `Not supported by ${m.name}`)}
          {model.imageGen && pill(true, 'Image', <ImageIcon />, () => setModel({ imageGen: false }), false, 'Image generation on — click to turn off')}

          <div className="flex-1" />

          {(concept === 'parchment' || concept === 'nebula') && (
            <div className="hidden sm:block">
              <ModelSelector variant="compact" />
            </div>
          )}

          <IconButton
            label={voice.recording ? 'Stop voice input' : 'Voice input'}
            active={voice.recording}
            className={cn('rounded-full', voice.recording && 'bg-red-500/15 text-red-500')}
            onClick={() => {
              if (voice.recording) voice.stop()
              else {
                voice.start(draft)
                if (!voice.supported) toast('Voice recognition isn’t available in this browser — showing the recording UI only')
              }
            }}
          >
            {voice.recording ? <Square className="fill-current" /> : <Mic />}
          </IconButton>

          {streamingId ? (
            <Tooltip content="Stop generating">
              <button
                aria-label="Stop generating"
                onClick={() => stopGeneration(streamingId)}
                className={cn('inline-flex size-9 items-center justify-center bg-fg text-bg transition hover:opacity-85', concept === 'atelier' || concept === 'nebula' ? 'rounded-ui' : 'rounded-full')}
              >
                <Square className="size-3.5 fill-current" />
              </button>
            </Tooltip>
          ) : (
            <Tooltip content="Send message">
              <button
                aria-label="Send message"
                disabled={!canSend}
                onClick={submit}
                className={cn(
                  'inline-flex size-9 items-center justify-center transition disabled:opacity-30',
                  concept === 'monolith' && 'rounded-full bg-fg text-bg',
                  concept === 'parchment' && 'rounded-[10px] bg-accent text-accent-fg',
                  concept === 'prism' && 'rounded-full bg-accent text-accent-fg',
                  concept === 'nebula' && 'rounded-ui bg-accent text-accent-fg shadow-[0_0_20px_-4px_var(--accent)]',
                  concept === 'atelier' && 'rounded-ui bg-accent text-accent-fg',
                  canSend && 'hover:brightness-110 active:scale-95',
                )}
              >
                <ArrowUp className="size-[18px]" strokeWidth={2.4} />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  )
}
