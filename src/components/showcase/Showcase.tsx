import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, Eye, Moon, Sun, X } from 'lucide-react'
import { CONCEPTS, type Concept, type ConceptId } from '@/config/concepts'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import { Dashboard } from '@/components/dashboard/Dashboard'
import { useResolvedMode } from '@/components/dashboard/scope'

/** Live, scaled-down render of a concept. */
function LivePreview({ concept, mode }: { concept: ConceptId; mode: 'light' | 'dark' }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.4)
  const W = 1360
  const H = 850
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(el.clientWidth / W))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className="relative aspect-[1360/850] w-full overflow-hidden" aria-hidden>
      <div className="pointer-events-none absolute top-0 left-0 origin-top-left select-none" style={{ width: W, height: H, transform: `scale(${scale})` }} inert>
        <PreviewFrame concept={concept} mode={mode} />
      </div>
    </div>
  )
}

/* Renders the real dashboard with a forced mode, without global shortcuts. */
const PREVIEW_CHAT: Record<ConceptId, string> = {
  monolith: 'c-debounce',
  parchment: '__empty__',
  prism: '__empty__',
  nebula: '__empty__',
  atelier: 'c-sql',
}
function PreviewFrame({ concept, mode }: { concept: ConceptId; mode: 'light' | 'dark' }) {
  return <Dashboard concept={concept} interactive={false} mode={mode} chatId={PREVIEW_CHAT[concept]} />
}

function ConceptCard({ c, mode, onPreview }: { c: Concept; mode: 'light' | 'dark'; onPreview: () => void }) {
  const current = useStore((s) => s.concept)
  const openConcept = useStore((s) => s.openConcept)
  const selected = current === c.id
  return (
    <article className="group flex flex-col">
      <button
        onClick={onPreview}
        className={cn(
          'relative overflow-hidden rounded-[18px] border bg-white/5 text-left shadow-[0_1px_0_rgb(255_255_255/0.04)_inset,0_30px_60px_-30px_rgb(0_0_0/0.6)] transition duration-300',
          'border-white/10 hover:-translate-y-1 hover:border-white/25',
          selected && 'border-white/40',
        )}
        aria-label={`Preview ${c.name}`}
      >
        <LivePreview concept={c.id} mode={mode} />
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/25 group-hover:opacity-100">
          <span className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[0.8125rem] font-semibold text-zinc-900 shadow-xl">
            <Eye className="size-4" /> Live preview
          </span>
        </div>
        {selected && (
          <span className="absolute bottom-3 left-3 inline-flex h-6 items-center gap-1 rounded-full bg-white px-2 text-[0.6875rem] font-semibold text-zinc-900">
            <Check className="size-3" /> Selected
          </span>
        )}
      </button>
      <div className="mt-5 flex items-start gap-4">
        <span className="font-mono text-[0.75rem] text-zinc-500 tabular-nums">0{c.index}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="text-[1.375rem] font-semibold tracking-tight text-white">{c.name}</h3>
            <span className="text-[0.7812rem] text-zinc-400">{c.inspiration}</span>
          </div>
          <p className="mt-1.5 max-w-[60ch] text-[0.875rem] leading-relaxed text-zinc-400">{c.description}</p>
          <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.75rem] text-zinc-500">
            <span className="flex items-center gap-1">
              {c.palette.map((p) => (
                <span key={p} className="size-3.5 rounded-full ring-1 ring-white/15" style={{ background: p }} />
              ))}
            </span>
            <span>{c.fonts}</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{c.traits.join(' · ')}</span>
          </div>
          <div className="mt-5 flex gap-2">
            <button onClick={onPreview} className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 px-4 text-[0.8125rem] font-medium text-white transition hover:bg-white/10">
              <Eye className="size-4" /> Preview
            </button>
            <button
              onClick={() => openConcept(c.id)}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 text-[0.8125rem] font-semibold text-zinc-900 transition hover:bg-zinc-200"
            >
              {selected ? 'Open design' : 'Select design'} <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

/* ---------------------------------------------------- Full preview */
function PreviewOverlay({ id, onClose }: { id: ConceptId; onClose: (next?: ConceptId) => void }) {
  const openConcept = useStore((s) => s.openConcept)
  const c = CONCEPTS.find((x) => x.id === id)!
  const i = CONCEPTS.indexOf(c)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role=dialog]:not([aria-label=Navigation])')) onClose()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-zinc-950">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-white/10 px-3 text-white">
        <button onClick={() => onClose()} className="inline-flex size-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white" aria-label="Close preview">
          <X className="size-4" />
        </button>
        <span className="text-[0.8125rem] text-zinc-400">Previewing</span>
        <span className="text-[0.8125rem] font-semibold">
          0{c.index} · {c.name}
        </span>
        <div className="mx-auto hidden items-center gap-1 md:flex">
          {CONCEPTS.map((x) => (
            <button
              key={x.id}
              onClick={() => onClose(x.id)}
              className={cn('h-7 rounded-full px-3 text-[0.75rem] font-medium transition', x.id === id ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:bg-white/10 hover:text-white')}
            >
              {x.name}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <button onClick={() => onClose(CONCEPTS[(i + 1) % CONCEPTS.length].id)} className="hidden h-8 items-center rounded-full px-3 text-[0.7812rem] text-zinc-300 hover:bg-white/10 sm:inline-flex md:hidden">
            Next
          </button>
          <button onClick={() => openConcept(id)} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3.5 text-[0.7812rem] font-semibold text-zinc-900 hover:bg-zinc-200">
            Select design <ArrowRight className="size-3.5" />
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <Dashboard concept={id} />
      </div>
    </div>
  )
}

/* -------------------------------------------------------- Showcase */
export function Showcase() {
  const systemMode = useResolvedMode()
  const [mode, setMode] = useState<'light' | 'dark'>(systemMode)
  const [preview, setPreview] = useState<ConceptId | null>(null)
  const concept = useStore((s) => s.concept)
  const set = useStore((s) => s.set)
  const current = CONCEPTS.find((c) => c.id === concept)!

  return (
    <div className="min-h-full bg-[#0A0A0B] text-white" style={{ fontFamily: "'Inter Variable', system-ui, sans-serif" }}>
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_50%_0%,rgb(120_119_198/0.18),transparent)]" />
      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#0A0A0B]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-3 px-5">
          <svg viewBox="0 0 32 32" className="size-7">
            <rect width="32" height="32" rx="9" fill="#fff" />
            <path d="M16 6l2.6 7.4L26 16l-7.4 2.6L16 26l-2.6-7.4L6 16l7.4-2.6z" fill="#0A0A0B" />
          </svg>
          <span className="text-[0.9375rem] font-semibold tracking-tight">Aether</span>
          <span className="hidden text-[0.8125rem] text-zinc-500 sm:inline">/ Design concepts</span>
          <div className="flex-1" />
          <div className="flex rounded-full border border-white/10 p-0.5">
            {(['light', 'dark'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                aria-pressed={mode === m}
                aria-label={`Preview in ${m} mode`}
                className={cn('inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[0.75rem] font-medium transition', mode === m ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-white')}
              >
                {m === 'light' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                <span className="hidden sm:inline">{m === 'light' ? 'Light' : 'Dark'}</span>
              </button>
            ))}
          </div>
          <button onClick={() => set({ view: 'app' })} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3.5 text-[0.7812rem] font-semibold text-zinc-900 hover:bg-zinc-200">
            Open {current.name} <ArrowUpRight className="size-3.5" />
          </button>
        </div>
      </header>

      <main className="relative mx-auto max-w-[1240px] px-5 pb-24">
        <section className="pt-16 pb-14 sm:pt-24 sm:pb-20">
          <div className="inline-flex h-7 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 text-[0.75rem] text-zinc-400">
            <span className="size-1.5 rounded-full bg-emerald-400" /> 5 concepts · fully interactive · live AI or labelled demo
          </div>
          <h1 className="mt-6 max-w-[16ch] text-[clamp(40px,6.4vw,76px)] leading-[1.02] font-semibold tracking-[-0.035em]">
            Five ways to talk to intelligence.
          </h1>
          <p className="mt-6 max-w-[56ch] text-[1.0625rem] leading-relaxed text-zinc-400">
            Each concept is a complete AI chat dashboard with its own palette, typography and layout — chat, projects, model controls and a full settings suite. Preview any of them live, then select one to make it yours.
          </p>
          <div className="mt-9 flex flex-wrap gap-2">
            {CONCEPTS.map((c) => (
              <a key={c.id} href={`#${c.id}`} className="inline-flex h-8 items-center gap-2 rounded-full border border-white/10 px-3 text-[0.7812rem] text-zinc-300 transition hover:border-white/25 hover:text-white">
                <span className="size-2 rounded-full" style={{ background: c.palette[3] }} />
                {c.name}
              </a>
            ))}
          </div>
        </section>

        <div className="grid gap-x-10 gap-y-20 lg:grid-cols-2">
          {CONCEPTS.map((c, i) => (
            <div key={c.id} id={c.id} className={cn('scroll-mt-24', i === 4 && 'lg:col-span-2')}>
              <ConceptCard c={c} mode={mode} onPreview={() => setPreview(c.id)} />
            </div>
          ))}
        </div>

        <footer className="mt-28 flex flex-col justify-between gap-4 border-t border-white/[0.06] pt-8 text-[0.7812rem] text-zinc-500 sm:flex-row">
          <span>React · TypeScript · Tailwind CSS · Radix primitives</span>
          <span>All AI replies in this build are simulated locally and labelled as such.</span>
        </footer>
      </main>

      {preview && <PreviewOverlay id={preview} onClose={(next) => setPreview(next ?? null)} />}
    </div>
  )
}
