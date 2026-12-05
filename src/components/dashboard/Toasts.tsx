import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export function Toasts() {
  const toasts = useStore((s) => s.toasts)
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[90] flex -translate-x-1/2 flex-col items-center gap-2" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn('anim-pop pointer-events-auto flex items-center gap-2 rounded-full bg-fg py-2 pr-4 pl-3 text-[0.8125rem] font-medium text-bg shadow-pop')}
        >
          {t.tone === 'success' ? (
            <CheckCircle2 className="size-4 text-emerald-400" />
          ) : t.tone === 'error' ? (
            <XCircle className="size-4 text-red-400" />
          ) : (
            <Info className="size-4 opacity-70" />
          )}
          {t.text}
        </div>
      ))}
    </div>
  )
}
