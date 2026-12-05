import { useConcept } from './scope'
import { cn } from '@/lib/utils'
import type { ConceptId } from '@/config/concepts'

/** Per-concept assistant mark. */
export function AIMark({ size = 28, className, concept: c }: { size?: number; className?: string; concept?: ConceptId }) {
  const ctx = useConcept()
  const concept = c ?? ctx
  const s = size
  if (concept === 'monolith')
    return (
      <span
        className={cn('inline-flex shrink-0 items-center justify-center rounded-full border border-line bg-panel text-fg', className)}
        style={{ width: s, height: s }}
      >
        <svg viewBox="0 0 24 24" width={s * 0.58} height={s * 0.58} fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M12 3.5c2.6 0 4.6 2 4.6 4.5v2.4l2.1 1.2c2.2 1.3 3 4.1 1.7 6.3s-4.1 3-6.3 1.7L12 18.4l-2.1 1.2c-2.2 1.3-5 .5-6.3-1.7s-.5-5 1.7-6.3l2.1-1.2V8c0-2.5 2-4.5 4.6-4.5z" />
          <circle cx="12" cy="12.5" r="2.2" />
        </svg>
      </span>
    )
  if (concept === 'parchment')
    return (
      <span className={cn('inline-flex shrink-0 items-center justify-center text-accent', className)} style={{ width: s, height: s }}>
        <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor">
          {Array.from({ length: 12 }).map((_, i) => (
            <rect key={i} x="11.1" y="2" width="1.8" height="8" rx="0.9" transform={`rotate(${i * 30} 12 12)`} opacity={i % 2 ? 0.75 : 1} />
          ))}
        </svg>
      </span>
    )
  if (concept === 'prism')
    return (
      <span className={cn('inline-flex shrink-0 items-center justify-center', className)} style={{ width: s, height: s }}>
        <svg viewBox="0 0 24 24" width={s * 0.9} height={s * 0.9}>
          <defs>
            <linearGradient id="prism-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#4285F4" />
              <stop offset=".55" stopColor="#9B72CB" />
              <stop offset="1" stopColor="#D96570" />
            </linearGradient>
          </defs>
          <path d="M12 1.5C12.9 7.3 16.7 11.1 22.5 12 16.7 12.9 12.9 16.7 12 22.5 11.1 16.7 7.3 12.9 1.5 12 7.3 11.1 11.1 7.3 12 1.5z" fill="url(#prism-g)" />
        </svg>
      </span>
    )
  if (concept === 'nebula')
    return (
      <span className={cn('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: s, height: s }}>
        <span className="orb absolute inset-[14%]" style={{ animationDuration: '8s' }} />
        <span className="absolute inset-0 rounded-full border border-[color-mix(in_oklab,var(--accent)_40%,transparent)]" />
      </span>
    )
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-[7px] bg-accent text-accent-fg', className)}
      style={{ width: s, height: s }}
    >
      <svg viewBox="0 0 24 24" width={s * 0.6} height={s * 0.6} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
        <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" opacity=".55" />
      </svg>
    </span>
  )
}

export function Wordmark({ className }: { className?: string }) {
  const concept = useConcept()
  const label =
    concept === 'parchment' ? 'Aether' : concept === 'nebula' ? 'AETHER' : concept === 'atelier' ? 'Aether Studio' : 'Aether'
  return (
    <span
      className={cn(
        'truncate text-fg',
        concept === 'parchment' && 'font-display text-[1.1875rem] font-medium tracking-tight',
        concept === 'monolith' && 'text-[0.9375rem] font-semibold tracking-tight',
        concept === 'prism' && 'text-[1.125rem] font-semibold tracking-tight',
        concept === 'nebula' && 'font-mono text-[0.7812rem] font-semibold tracking-[0.32em]',
        concept === 'atelier' && 'text-[0.875rem] font-semibold',
        className,
      )}
    >
      {label}
    </span>
  )
}
