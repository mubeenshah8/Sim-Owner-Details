import { BarChart3, BookOpen, Code2, Compass, Feather, Lightbulb, Mail, PenLine, Plane, Sparkles, Wand2 } from 'lucide-react'
import { useStore } from '@/lib/store'
import { useT } from '@/lib/i18n'
import { cn, greetingByTime } from '@/lib/utils'
import { Composer } from './Composer'
import { AIMark } from './Brand'
import { useConcept } from './scope'

const PROMPTS = [
  { icon: Code2, title: 'Write a TypeScript utility', text: 'Write a TypeScript function that summarizes task progress', color: '#22A06B' },
  { icon: Mail, title: 'Draft a launch email', text: 'Draft a short launch email for our new AI workspace', color: '#3B82F6' },
  { icon: BarChart3, title: 'Compare two approaches', text: 'Compare server-side rendering vs static generation in a table', color: '#F59E0B' },
  { icon: Lightbulb, title: 'Plan a hard decision', text: 'Help me plan whether to rewrite or refactor a legacy service', color: '#8B5CF6' },
]

const usePrompt = () => (text: string) => {
  useStore.getState().set({ draft: text })
  window.dispatchEvent(new Event('aether:focus-composer'))
}

export function EmptyState() {
  const concept = useConcept()
  const t = useT()
  const name = useStore((s) => s.account.name.split(' ')[0])
  const fill = usePrompt()
  const greet = `${t('good')} ${t(greetingByTime() as 'morning')}`.trim()

  /* -------------------------------------------------- Monolith */
  if (concept === 'monolith')
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-[12vh]">
        <h1 className="anim-fade-up mb-7 text-center text-[1.75rem] font-semibold tracking-tight text-fg">{t('howCanIHelp')}</h1>
        <div className="w-full max-w-[760px]">
          <Composer hero />
        </div>
        <div className="anim-fade-up mt-5 flex max-w-[760px] flex-wrap justify-center gap-2" style={{ animationDelay: '80ms' }}>
          {PROMPTS.map((p) => (
            <button key={p.title} onClick={() => fill(p.text)} className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong px-3.5 text-[0.8125rem] text-muted transition hover:bg-hover hover:text-fg">
              <p.icon className="size-4" style={{ color: p.color }} />
              {p.title}
            </button>
          ))}
        </div>
      </div>
    )

  /* -------------------------------------------------- Parchment */
  if (concept === 'parchment')
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-[10vh]">
        <div className="anim-fade-up mb-8 flex items-center gap-3">
          <AIMark size={36} />
          <h1 className="font-display text-[clamp(30px,4.5vw,44px)] leading-none font-light tracking-tight text-fg">
            {greet}, <span className="italic">{name}</span>
          </h1>
        </div>
        <div className="w-full max-w-[680px]">
          <Composer hero />
        </div>
        <div className="anim-fade-up mt-5 flex max-w-[680px] flex-wrap justify-center gap-2" style={{ animationDelay: '80ms' }}>
          {[
            { icon: PenLine, label: 'Write', text: 'Draft a short launch email for our new AI workspace' },
            { icon: BookOpen, label: 'Learn', text: 'Explain retrieval-augmented generation like I’m new to it' },
            { icon: Code2, label: 'Code', text: 'Write a TypeScript function that summarizes task progress' },
            { icon: Feather, label: 'Reflect', text: 'Help me plan whether to rewrite or refactor a legacy service' },
          ].map((p) => (
            <button key={p.label} onClick={() => fill(p.text)} className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-line-strong bg-panel/60 px-3 text-[0.8438rem] text-muted transition hover:border-accent/40 hover:text-fg">
              <p.icon className="size-4 text-accent" /> {p.label}
            </button>
          ))}
        </div>
      </div>
    )

  /* -------------------------------------------------- Prism */
  if (concept === 'prism')
    return (
      <div className="flex flex-1 flex-col px-4 pb-4">
        <div className="mx-auto flex w-full max-w-[820px] flex-1 flex-col justify-center py-8">
          <h1 className="anim-fade-up text-[clamp(34px,5.5vw,56px)] leading-[1.1] font-semibold tracking-tight">
            <span className="grad-text">
              {t('hello')}, {name}
            </span>
          </h1>
          <p className="anim-fade-up mt-1 text-[clamp(26px,4vw,44px)] leading-tight font-medium tracking-tight text-subtle/80" style={{ animationDelay: '60ms' }}>
            {t('howCanIHelp')}
          </p>
          <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
            {PROMPTS.map((p, i) => (
              <button
                key={p.title}
                onClick={() => fill(p.text)}
                className="anim-fade-up group flex h-[150px] flex-col justify-between rounded-card bg-surface p-4 text-left transition hover:bg-hover max-sm:h-[120px]"
                style={{ animationDelay: `${100 + i * 50}ms` }}
              >
                <span className="text-[0.875rem] leading-snug font-medium text-fg">{p.text}</span>
                <span className="ml-auto inline-flex size-9 items-center justify-center rounded-full bg-bg transition group-hover:scale-105">
                  <p.icon className="size-[18px]" style={{ color: p.color }} />
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="mx-auto w-full max-w-[820px]">
          <Composer hero />
        </div>
      </div>
    )

  /* -------------------------------------------------- Nebula */
  if (concept === 'nebula')
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-[8vh]">
        <div className="relative mt-10 mb-8 size-20 sm:mt-0 sm:size-28">
          <div className="orb absolute inset-0" />
          <div className="absolute -inset-5 rounded-full border border-line" />
          <div className="absolute -inset-10 rounded-full border border-dashed border-line" style={{ animation: 'spin 40s linear infinite' }} />
        </div>
        <div className="mb-2 font-mono text-[0.6875rem] tracking-[0.3em] text-subtle uppercase">Core online · {greetingByTime()}</div>
        <h1 className="anim-fade-up mb-8 text-center text-[clamp(26px,4vw,38px)] font-medium tracking-tight text-fg">
          What are we building, {name}?
        </h1>
        <div className="w-full max-w-[720px]">
          <Composer hero />
        </div>
        <div className="mt-6 grid w-full max-w-[720px] grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { icon: Code2, k: 'BUILD', text: 'Write a TypeScript function that summarizes task progress' },
            { icon: Compass, k: 'EXPLORE', text: 'Compare server-side rendering vs static generation in a table' },
            { icon: Wand2, k: 'CREATE', text: 'Draft a short launch email for our new AI workspace' },
            { icon: Plane, k: 'PLAN', text: 'Help me plan whether to rewrite or refactor a legacy service' },
          ].map((p) => (
            <button key={p.k} onClick={() => fill(p.text)} className="glass group rounded-ui p-3 text-left transition hover:border-[color-mix(in_oklab,var(--accent)_50%,transparent)] hover:shadow-[0_0_30px_-12px_var(--accent)]">
              <div className="flex items-center gap-2 font-mono text-[0.6562rem] tracking-[0.2em] text-subtle">
                <p.icon className="size-3.5 text-accent" /> {p.k}
              </div>
              <div className="mt-1.5 line-clamp-2 text-[0.7812rem] leading-snug text-muted group-hover:text-fg">{p.text}</div>
            </button>
          ))}
        </div>
      </div>
    )

  /* -------------------------------------------------- Atelier */
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 pb-[6vh]">
      <div className="w-full max-w-[720px]">
        <div className="mb-6 flex items-center gap-3">
          <AIMark size={36} />
          <div>
            <h1 className="text-[1.25rem] font-semibold tracking-tight text-fg">New conversation</h1>
            <p className="text-[0.8125rem] text-muted">Start from a template or ask anything. Files you add stay in this project.</p>
          </div>
        </div>
        <Composer hero />
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {PROMPTS.map((p) => (
            <button key={p.title} onClick={() => fill(p.text)} className="group flex items-start gap-3 rounded-ui border border-line p-3 text-left transition hover:border-accent/40 hover:bg-accent-soft/40">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-ui" style={{ background: `color-mix(in oklab, ${p.color} 14%, transparent)` }}>
                <p.icon className="size-4" style={{ color: p.color }} />
              </span>
              <span className="min-w-0">
                <span className="block text-[0.8125rem] font-medium text-fg">{p.title}</span>
                <span className="block truncate text-[0.75rem] text-muted">{p.text}</span>
              </span>
            </button>
          ))}
        </div>
        <div className={cn('mt-6 flex items-center gap-2 text-[0.75rem] text-subtle')}>
          <Sparkles className="size-3.5" /> Tip: press <kbd className="font-mono">/</kbd> to focus the composer from anywhere.
        </div>
      </div>
    </div>
  )
}
