import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { ConceptId } from '@/config/concepts'
import { useStore } from '@/lib/store'
import { PortalContext } from '@/components/ui'
import { cn } from '@/lib/utils'

const ModeCtx = createContext<'light' | 'dark'>('light')
const ConceptCtx = createContext<ConceptId>('monolith')
/** Lets previews pin a conversation (or '__empty__') without touching global state. */
export const ChatOverrideCtx = createContext<string | null>(null)
export const useMode = () => useContext(ModeCtx)
export const useConcept = () => useContext(ConceptCtx)

export function useResolvedMode() {
  const theme = useStore((s) => s.prefs.theme)
  const [sys, setSys] = useState(() =>
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  )
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const h = () => setSys(mq.matches ? 'dark' : 'light')
    mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [])
  return theme === 'system' ? (sys as 'light' | 'dark') : theme
}

/** Applies a concept's tokens + user preferences to a subtree. */
export function Scope({
  concept,
  children,
  className,
  forceMode,
}: {
  concept: ConceptId
  children: ReactNode
  className?: string
  forceMode?: 'light' | 'dark'
}) {
  const resolved = useResolvedMode()
  const mode = forceMode ?? resolved
  const prefs = useStore((s) => s.prefs)
  const [portal, setPortal] = useState<HTMLDivElement | null>(null)
  const accentStyle = prefs.accent
    ? ({ ['--accent' as string]: prefs.accent, ['--accent-soft' as string]: `color-mix(in oklab, ${prefs.accent} 16%, transparent)`, ['--accent-fg' as string]: '#fff' } as React.CSSProperties)
    : undefined
  return (
    <ConceptCtx.Provider value={concept}>
      <ModeCtx.Provider value={mode}>
        <PortalContext.Provider value={portal}>
          <div
            className={cn('scope', className)}
            data-concept={concept}
            data-mode={mode}
            data-density={prefs.density}
            data-motion={prefs.motion}
            style={accentStyle}
          >
            {children}
            <div ref={setPortal} className="contents" />
          </div>
        </PortalContext.Provider>
      </ModeCtx.Provider>
    </ConceptCtx.Provider>
  )
}

export function useActiveConversation() {
  const override = useContext(ChatOverrideCtx)
  return useStore((s) => {
    const id = override ?? s.activeId
    return s.conversations.find((c) => c.id === id) ?? null
  })
}
export const useIsPreview = () => useContext(ChatOverrideCtx) !== null
