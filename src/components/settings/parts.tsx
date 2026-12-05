import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function SectionTitle({ title, desc }: { title: string; desc?: string }) {
  return (
    <div>
      <h2 className="font-display text-[1.375rem] font-semibold tracking-tight text-fg">{title}</h2>
      {desc && <p className="mt-1 text-[0.8438rem] text-muted">{desc}</p>}
    </div>
  )
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-card border border-line bg-panel', className)}>{children}</div>
}

export function Group({ title, children, desc }: { title?: string; desc?: string; children: ReactNode }) {
  return (
    <section>
      {title && <h3 className="mb-1 text-[0.75rem] font-semibold tracking-wide text-subtle uppercase">{title}</h3>}
      {desc && <p className="mb-2 text-[0.7812rem] text-muted">{desc}</p>}
      <div className="divide-y divide-line">{children}</div>
    </section>
  )
}
