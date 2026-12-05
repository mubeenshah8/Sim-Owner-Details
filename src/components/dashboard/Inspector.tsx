import { useState } from 'react'
import { FileText, FolderOpen, MemoryStick, PanelRightClose } from 'lucide-react'
import { useStore } from '@/lib/store'
import { useActiveConversation } from './scope'
import { formatTokens, modelById } from '@/config/models'
import { formatBytes } from '@/lib/utils'
import { IconButton, Segmented } from '@/components/ui'
import { ModelSettingsBody } from './ModelSelector'

/** Atelier's right-hand inspector: model parameters + live context. */
export function Inspector() {
  const [tab, setTab] = useState<'model' | 'context'>('model')
  const conv = useActiveConversation()
  const model = useStore((s) => s.model)
  const projects = useStore((s) => s.projects)
  const memories = useStore((s) => s.privacy.memories)
  const memoryOn = useStore((s) => s.privacy.memory && s.model.memory)
  const set = useStore((s) => s.set)
  const m = modelById(model.modelId)
  const chars = (conv?.messages ?? []).reduce((n, x) => n + x.content.length, 0) + model.systemInstructions.length
  const tokens = Math.ceil(chars / 4)
  const pct = Math.min(100, (tokens / m.contextTokens) * 100)
  const files = (conv?.messages ?? []).flatMap((x) => x.attachments ?? [])
  const project = projects.find((p) => p.id === conv?.projectId)

  return (
    <aside className="hidden w-[320px] shrink-0 flex-col border-l border-line bg-surface xl:flex">
      <div className="flex h-12 items-center justify-between border-b border-line px-3">
        <Segmented
          size="xs"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'model', label: 'Model' },
            { value: 'context', label: 'Context' },
          ]}
        />
        <IconButton label="Hide inspector" size="sm" onClick={() => set({ inspectorOpen: false })}>
          <PanelRightClose />
        </IconButton>
      </div>
      <div className="scroll-thin flex-1 overflow-y-auto p-4">
        {tab === 'model' ? (
          <ModelSettingsBody dense />
        ) : (
          <div className="space-y-6">
            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-[0.6875rem] font-semibold tracking-wider text-subtle uppercase">Context window</h3>
                <span className="font-mono text-[0.7188rem] text-muted">
                  {tokens.toLocaleString()} / {formatTokens(m.contextTokens)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${Math.max(pct, 0.8)}%` }} />
              </div>
              <p className="mt-2 text-[0.7188rem] text-subtle">Estimated at ~4 characters per token. {(100 - pct).toFixed(1)}% remaining.</p>
            </section>

            <section>
              <h3 className="mb-2 text-[0.6875rem] font-semibold tracking-wider text-subtle uppercase">Project</h3>
              {project ? (
                <div className="flex items-center gap-2.5 rounded-ui border border-line bg-panel p-2.5">
                  <FolderOpen className="size-4" style={{ color: project.color }} />
                  <div className="min-w-0">
                    <div className="truncate text-[0.8125rem] font-medium text-fg">{project.name}</div>
                    <div className="truncate text-[0.7188rem] text-muted">{project.description ?? 'No description'}</div>
                  </div>
                </div>
              ) : (
                <p className="text-[0.7812rem] text-muted">Not in a project. Use the chat menu to move it.</p>
              )}
            </section>

            <section>
              <h3 className="mb-2 text-[0.6875rem] font-semibold tracking-wider text-subtle uppercase">Files in this chat</h3>
              {files.length ? (
                <ul className="space-y-1.5">
                  {files.map((f) => (
                    <li key={f.id} className="flex items-center gap-2.5 rounded-ui border border-line bg-panel p-2">
                      {f.dataUrl ? <img src={f.dataUrl} alt="" className="size-7 rounded object-cover" /> : <FileText className="size-4 text-muted" />}
                      <span className="min-w-0 flex-1 truncate text-[0.7812rem] text-fg">{f.name}</span>
                      <span className="text-[0.6875rem] text-subtle">{formatBytes(f.size)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[0.7812rem] text-muted">Drop files on the composer to add them.</p>
              )}
            </section>

            <section>
              <h3 className="mb-2 flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-wider text-subtle uppercase">
                <MemoryStick className="size-3.5" /> Memory {memoryOn ? 'on' : 'off'}
              </h3>
              <ul className="space-y-1.5">
                {memories.slice(0, 4).map((mm) => (
                  <li key={mm.id} className="rounded-ui bg-hover px-2.5 py-2 text-[0.75rem] leading-snug text-muted">
                    {mm.text}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </aside>
  )
}
