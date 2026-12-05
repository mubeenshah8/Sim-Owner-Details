import { useEffect } from 'react'
import { useStore } from '@/lib/store'
import { conceptById } from '@/config/concepts'
import { TooltipProvider } from '@/components/ui'
import { Showcase } from '@/components/showcase/Showcase'
import { Dashboard } from '@/components/dashboard/Dashboard'

const FONT_SIZE = { sm: '14.5px', md: '16px', lg: '17.5px' } as const

export function App() {
  const view = useStore((s) => s.view)
  const concept = useStore((s) => s.concept)
  const fontSize = useStore((s) => s.prefs.fontSize)

  useEffect(() => {
    document.documentElement.style.fontSize = view === 'app' ? FONT_SIZE[fontSize] : '16px'
  }, [fontSize, view])

  useEffect(() => {
    document.title = view === 'app' ? `${conceptById(concept).name} · Aether` : 'Aether · AI Dashboard Concepts'
  }, [view, concept])

  return (
    <TooltipProvider delayDuration={350}>
      {view === 'showcase' ? <Showcase /> : <Dashboard concept={concept} className="h-dvh" />}
    </TooltipProvider>
  )
}
