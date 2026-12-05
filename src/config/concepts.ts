export type ConceptId = 'monolith' | 'parchment' | 'prism' | 'nebula' | 'atelier'

export interface Concept {
  id: ConceptId
  index: number
  name: string
  inspiration: string
  tagline: string
  description: string
  fonts: string
  palette: string[]
  traits: string[]
}

/**
 * Five distinct visual directions. Each one owns its own tokens in
 * src/styles/themes.css (scoped by [data-concept]) and its own layout
 * decisions inside the dashboard components.
 */
export const CONCEPTS: Concept[] = [
  {
    id: 'monolith',
    index: 1,
    name: 'Monolith',
    inspiration: 'Minimal · ChatGPT-inspired',
    tagline: 'Quiet chrome. Loud ideas.',
    description:
      'A restrained, monochrome interface with a soft gray sidebar, pill composer and full-width answers. Nothing competes with the conversation.',
    fonts: 'Inter',
    palette: ['#FFFFFF', '#F7F7F8', '#0D0D0D', '#10A37F'],
    traits: ['Neutral grays', 'Pill composer', 'Right-aligned prompts'],
  },
  {
    id: 'parchment',
    index: 2,
    name: 'Parchment',
    inspiration: 'Warm · Claude-inspired',
    tagline: 'Written like a letter, read like a book.',
    description:
      'Cream paper tones, a terracotta accent and serif long-form answers in a narrow reading column. Built for thinking, not scrolling.',
    fonts: 'Fraunces · Source Serif 4',
    palette: ['#F5F1E8', '#EDE6D6', '#2B2622', '#C2643F'],
    traits: ['Serif reading column', 'Spacious rhythm', 'Distraction-free'],
  },
  {
    id: 'prism',
    index: 3,
    name: 'Prism',
    inspiration: 'Vivid · Gemini-inspired',
    tagline: 'Color as a signal, not decoration.',
    description:
      'A luminous gradient greeting, model chips up front and colorful capability accents. Rich interactions that still breathe.',
    fonts: 'Plus Jakarta Sans',
    palette: ['#FFFFFF', '#F0F4F9', '#4285F4', '#D96570'],
    traits: ['Gradient greeting', 'Model chips', 'Suggestion cards'],
  },
  {
    id: 'nebula',
    index: 4,
    name: 'Nebula',
    inspiration: 'Futuristic · Next-gen',
    tagline: 'An interface that feels alive.',
    description:
      'Floating glass panels over a slow aurora, mono-spaced telemetry and a breathing core orb. A cockpit for working with intelligence.',
    fonts: 'Space Grotesk · JetBrains Mono',
    palette: ['#07080F', '#111327', '#7C5CFF', '#2EE6D6'],
    traits: ['Glass panels', 'Aurora motion', 'Telemetry HUD'],
  },
  {
    id: 'atelier',
    index: 5,
    name: 'Atelier',
    inspiration: 'Professional · AI workspace',
    tagline: 'Chat, projects and tools in one place.',
    description:
      'A three-pane workspace: app rail, project tree, conversation and a live inspector for model, tools, context and files.',
    fonts: 'IBM Plex Sans · JetBrains Mono',
    palette: ['#FBFBFC', '#F1F2F5', '#1F2333', '#4F5BD5'],
    traits: ['Three-pane layout', 'Inspector panel', 'Dense & precise'],
  },
]

export const conceptById = (id: ConceptId) => CONCEPTS.find((c) => c.id === id)!
