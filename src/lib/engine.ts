/**
 * DEMO RESPONSE ENGINE
 * --------------------
 * Produces clearly-labelled simulated replies locally so every interaction
 * in the UI can be exercised without an API. Nothing here pretends to be a
 * real model: each reply carries a "Simulated" label in the UI and a
 * disclaimer line in its content.
 *
 * To connect real models, replace `streamReply` with a call to the server
 * route (/api/chat) — keys stay on the server, never in the browser.
 */
import { useStore } from './store'
import { modelById } from '@/config/models'
import type { Message } from './types'
import { uid } from './utils'

const controllers = new Map<string, { stopped: boolean }>()

const CODE_TS = `\`\`\`ts
type Task = { id: string; title: string; done: boolean }

export function summarize(tasks: Task[]) {
  const done = tasks.filter((t) => t.done).length
  return {
    total: tasks.length,
    done,
    progress: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
  }
}
\`\`\``

const CODE_PY = `\`\`\`python
from dataclasses import dataclass

@dataclass
class Task:
    title: str
    done: bool = False

def progress(tasks: list[Task]) -> float:
    if not tasks:
        return 0.0
    return sum(t.done for t in tasks) / len(tasks)
\`\`\``

function topicOf(prompt: string) {
  const clean = prompt.replace(/\s+/g, ' ').trim()
  return clean.length > 80 ? clean.slice(0, 77) + '…' : clean
}

function compose(prompt: string, hasFiles: boolean): string {
  const p = prompt.toLowerCase()
  const s = useStore.getState()
  const style = s.model.responseStyle
  const topic = topicOf(prompt)
  const footer = `\n\n---\n*Simulated reply from the demo engine — connect a provider in **Settings → API & Integrations** for real model output.*`

  if (/(code|function|typescript|javascript|react|python|bug|script|api|sql)/.test(p) || s.model.codingMode) {
    const py = /python|pandas|django/.test(p)
    return `Here's how I'd approach **${topic}** — a small, typed building block you can extend.

${py ? CODE_PY : CODE_TS}

**Notes**

- Keep the function pure so it is trivial to unit-test.
- Guard the empty case explicitly instead of relying on \`NaN\` checks.
- If this runs on large lists, a single \`reduce\` pass avoids the extra \`filter\` allocation.

Want me to add tests or wire it into a component?${footer}`
  }

  if (/(compare|vs|versus|table|difference|pros|cons)/.test(p)) {
    return `A side-by-side view helps for **${topic}**:

| Criteria | Option A | Option B |
| --- | --- | --- |
| Speed | ★★★ | ★★☆ |
| Depth | ★★☆ | ★★★ |
| Cost | Low | Medium |
| Best for | Quick iteration | Complex analysis |

**Recommendation:** start with *Option A* and switch to *Option B* when the task needs multi-step reasoning.${footer}`
  }

  if (/(email|write|draft|post|letter|copy|story|poem)/.test(p)) {
    return `Here's a first draft for **${topic}**:

> Hi team — quick update. We shipped the new workspace this week. Early feedback is strong: people love that projects keep their context, and model switching takes one click. Next up: shared prompts and team memory.

**Variations you could try**

1. *Warmer:* open with a thank-you to early testers.
2. *Shorter:* keep only the first and last sentence.
3. *Bolder:* lead with a single metric.${footer}`
  }

  const sections =
    style === 'concise'
      ? `In short: break **${topic}** into the smallest decision you can make today, then iterate.`
      : `Let's think about **${topic}** in three layers.

### 1. Clarify the goal
Write the outcome in one sentence. If it doesn't fit, the scope is too wide.

### 2. Map the constraints
- **Time** — what has to be true by when?
- **People** — who decides, who is affected?
- **Unknowns** — what would change the plan if you learned it?

### 3. Choose the next step
Pick the action that *reduces the most uncertainty* for the least effort, then revisit.

${style === 'detailed' || style === 'technical' ? '> **Tip:** keep a running decision log — future you will thank you.\n\n' : ''}`

  return `${hasFiles ? '_I can see your attachment in this demo, but its contents are not analysed without a connected model._\n\n' : ''}${sections}${footer}`
}

const THINKING = [
  'Restating the request and identifying what a good answer needs to cover…',
  'Considering a structured answer: goal → constraints → next step.',
  'Checking whether an example or table would make this clearer.',
  'Drafting the response and keeping it within the requested style.',
]

export function stopGeneration(messageId: string) {
  const c = controllers.get(messageId)
  if (c) c.stopped = true
}

export function isGenerating() {
  for (const v of controllers.values()) if (!v.stopped) return true
  return false
}

export async function streamReply(cid: string, prompt: string, hasFiles = false) {
  const st = useStore.getState()
  const settings = st.model
  const model = modelById(settings.modelId)
  const id = uid()
  const ctrl = { stopped: false }
  controllers.set(id, ctrl)

  const tools: string[] = []
  if (settings.webSearch && model.capabilities.includes('web')) tools.push('Web search (simulated)')
  if (hasFiles && settings.fileAnalysis) tools.push('File analysis (simulated)')
  const wantsImage =
    settings.imageGen && model.capabilities.includes('image-gen') && /(image|picture|draw|logo|illustration|photo)/i.test(prompt)
  if (wantsImage) tools.push('Image generation (simulated)')

  const msg: Message = {
    id,
    role: 'assistant',
    content: '',
    createdAt: Date.now(),
    modelId: model.id,
    status: 'streaming',
    feedback: null,
    tools,
    thinking: settings.reasoning ? '' : undefined,
  }
  st.addMessage(cid, msg)

  const conv = useStore.getState().conversations.find((c) => c.id === cid)
  if (conv && conv.messages.filter((m) => m.role === 'user').length === 1 && conv.title === 'New conversation') {
    const t = prompt.replace(/\s+/g, ' ').trim()
    st.patchConversation(cid, { title: t.length > 42 ? t.slice(0, 40) + '…' : t || 'Untitled' })
  }

  const animate = useStore.getState().prefs.typingAnimation && useStore.getState().prefs.motion !== 'off'
  const wait = (ms: number) => new Promise((r) => setTimeout(r, animate ? ms : 0))
  const fast = model.speed

  await wait(350)

  if (settings.reasoning) {
    let thought = ''
    const n = settings.reasoningEffort === 'low' ? 2 : settings.reasoningEffort === 'medium' ? 3 : 4
    for (const line of THINKING.slice(0, n)) {
      if (ctrl.stopped) break
      thought += (thought ? '\n' : '') + line
      useStore.getState().patchMessage(cid, id, { thinking: thought })
      await wait(420)
    }
  }

  const full = wantsImage
    ? `Here's a generated concept for **${topicOf(prompt)}**.\n\n*This preview is a procedurally drawn placeholder — no image model was called in demo mode.*`
    : compose(prompt, hasFiles)
  if (wantsImage) useStore.getState().patchMessage(cid, id, { image: { prompt, seed: Math.floor(Math.random() * 9999) } })

  const tokens = full.match(/\s+|[^\s]+/g) ?? [full]
  let out = ''
  const step = animate ? 2 + fast : tokens.length
  for (let i = 0; i < tokens.length; i += step) {
    if (ctrl.stopped) break
    out += tokens.slice(i, i + step).join('')
    useStore.getState().patchMessage(cid, id, { content: out })
    await wait(28)
  }

  useStore.getState().patchMessage(cid, id, { status: ctrl.stopped ? 'stopped' : 'done', content: ctrl.stopped ? out : full })
  controllers.delete(id)
}

export async function sendPrompt(text: string) {
  const s = useStore.getState()
  const attachments = s.draftAttachments
  if (!text.trim() && !attachments.length) return
  const cid = s.ensureConversation()
  s.patchConversation(cid, { modelId: s.model.modelId })
  s.addMessage(cid, {
    id: uid(),
    role: 'user',
    content: text.trim(),
    createdAt: Date.now(),
    attachments: attachments.length ? attachments : undefined,
  })
  s.set({ draft: '', draftAttachments: [] })
  await streamReply(cid, text || attachments.map((a) => a.name).join(', '), attachments.length > 0)
}

export async function regenerate(cid: string, assistantId: string) {
  const s = useStore.getState()
  const c = s.conversations.find((x) => x.id === cid)
  if (!c) return
  const idx = c.messages.findIndex((m) => m.id === assistantId)
  const prev = [...c.messages.slice(0, idx)].reverse().find((m) => m.role === 'user')
  s.truncateAfter(cid, assistantId, true)
  await streamReply(cid, prev?.content ?? '', !!prev?.attachments?.length)
}

export async function editAndResend(cid: string, userId: string, text: string) {
  const s = useStore.getState()
  s.patchMessage(cid, userId, { content: text, editedAt: Date.now() })
  s.truncateAfter(cid, userId)
  const m = useStore.getState().conversations.find((c) => c.id === cid)?.messages.find((x) => x.id === userId)
  await streamReply(cid, text, !!m?.attachments?.length)
}
