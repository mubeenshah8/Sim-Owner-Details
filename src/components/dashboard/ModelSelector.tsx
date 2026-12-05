import { useState } from 'react'
import {
  Brain,
  Check,
  ChevronDown,
  Code2,
  FileSearch,
  Gauge,
  Globe,
  ImagePlus,
  MemoryStick,
  SlidersHorizontal,
  Zap,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { CAPABILITY_META, MODELS, PROVIDERS, formatTokens, modelById, type ModelDef } from '@/config/models'
import type { ResponseStyle } from '@/lib/types'
import { cn } from '@/lib/utils'
import {
  Badge,
  Modal,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Segmented,
  Select,
  Slider,
  Switch,
  Textarea,
} from '@/components/ui'
import { useConcept } from './scope'

export function ProviderDot({ m, size = 22 }: { m: ModelDef; size?: number }) {
  const p = PROVIDERS[m.provider]
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[7px] font-mono text-[0.5938rem] font-bold text-white"
      style={{ width: size, height: size, background: p.color }}
      aria-hidden
    >
      {p.short}
    </span>
  )
}

export function CapabilityBadges({ m, max = 6 }: { m: ModelDef; max?: number }) {
  return (
    <div className="flex flex-wrap gap-1">
      {m.capabilities.slice(0, max).map((c) => (
        <Badge key={c} color={CAPABILITY_META[c].color}>
          {CAPABILITY_META[c].label}
        </Badge>
      ))}
    </div>
  )
}

function Meter({ n, icon }: { n: number; icon: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-subtle">
      {icon}
      <span className="flex gap-0.5">
        {[1, 2, 3].map((i) => (
          <span key={i} className={cn('h-1.5 w-2.5 rounded-full', i <= n ? 'bg-accent' : 'bg-line-strong')} />
        ))}
      </span>
    </span>
  )
}

/* ----------------------------------------------------------- Selector */
export function ModelSelector({ variant = 'default' }: { variant?: 'default' | 'chip' | 'compact' }) {
  const concept = useConcept()
  const model = useStore((s) => s.model)
  const enabled = useStore((s) => s.enabledModels)
  const { setModel, set, toast, activeId, patchConversation } = useStore.getState()
  const [open, setOpen] = useState(false)
  const [tier, setTier] = useState<'all' | 'fast' | 'advanced'>('all')
  const current = modelById(model.modelId)
  const list = MODELS.filter((m) => enabled[m.id] !== false).filter((m) => tier === 'all' || m.tier === tier)

  const choose = (m: ModelDef) => {
    setModel({
      modelId: m.id,
      mode: m.tier,
      reasoning: m.capabilities.includes('reasoning') ? model.reasoning : false,
    })
    const aid = useStore.getState().activeId ?? activeId
    if (aid) patchConversation(aid, { modelId: m.id })
    setOpen(false)
    toast(`Switched to ${m.name}`)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            'inline-flex min-w-0 items-center gap-1.5 transition-colors',
            variant === 'default' && 'h-9 rounded-ui px-2.5 text-[0.9375rem] font-semibold text-fg hover:bg-hover',
            variant === 'chip' && 'h-8 rounded-full border border-line-strong bg-panel px-3 text-[0.7812rem] font-medium text-fg hover:bg-hover',
            variant === 'compact' && 'h-8 rounded-ui px-2 text-[0.7812rem] font-medium text-muted hover:bg-hover hover:text-fg',
            concept === 'parchment' && variant === 'default' && 'font-display text-[1rem] font-medium',
            concept === 'nebula' && variant === 'default' && 'font-mono text-[0.7812rem] tracking-wide uppercase',
          )}
          aria-label={`Model: ${current.name}. Change model`}
        >
          {variant === 'chip' && <ProviderDot m={current} size={16} />}
          <span className="truncate">{current.name}</span>
          {variant === 'default' && concept !== 'nebula' && (
            <span className="hidden text-[0.8125rem] font-normal text-subtle sm:inline">{model.reasoning ? 'Thinking' : current.tier === 'fast' ? 'Fast' : ''}</span>
          )}
          <ChevronDown className="size-4 shrink-0 text-subtle" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(380px,calc(100vw-20px))] p-1.5">
        <div className="flex items-center justify-between gap-2 px-2 pt-1.5 pb-2">
          <span className="text-[0.75rem] font-medium text-subtle">Choose a model</span>
          <Segmented
            size="xs"
            value={tier}
            onChange={setTier}
            options={[
              { value: 'all', label: 'All' },
              { value: 'fast', label: 'Fast', icon: <Zap className="size-3" /> },
              { value: 'advanced', label: 'Advanced', icon: <Brain className="size-3" /> },
            ]}
          />
        </div>
        <div className="scroll-thin max-h-[min(52vh,420px)] overflow-y-auto">
          {list.map((m) => {
            const sel = m.id === model.modelId
            return (
              <button
                key={m.id}
                onClick={() => choose(m)}
                className={cn('flex w-full items-start gap-3 rounded-ui px-2 py-2.5 text-left transition-colors hover:bg-hover', sel && 'bg-hover')}
              >
                <ProviderDot m={m} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[0.8438rem] font-semibold text-fg">{m.name}</span>
                    {m.isNew && <Badge color="#16a34a">NEW</Badge>}
                    <span className="ml-auto font-mono text-[0.6562rem] text-subtle">{formatTokens(m.contextTokens)} ctx</span>
                  </span>
                  <span className="mt-0.5 block text-[0.75rem] leading-snug text-muted">{m.description}</span>
                  <span className="mt-1.5 flex items-center gap-3 text-[0.6562rem]">
                    <Meter n={m.speed} icon={<Zap className="size-3" />} />
                    <Meter n={m.intelligence} icon={<Brain className="size-3" />} />
                  </span>
                  <span className="mt-1.5 block">
                    <CapabilityBadges m={m} />
                  </span>
                </span>
                <Check className={cn('mt-0.5 size-4 shrink-0 text-accent', !sel && 'invisible')} />
              </button>
            )
          })}
          {list.length === 0 && <div className="px-3 py-6 text-center text-[0.7812rem] text-subtle">No models enabled in this tier.</div>}
        </div>
        <div className="mt-1 border-t border-line pt-1">
          <button
            onClick={() => {
              setOpen(false)
              set({ modelPanelOpen: true })
            }}
            className="flex h-9 w-full items-center gap-2 rounded-ui px-2 text-[0.8125rem] text-fg hover:bg-hover"
          >
            <SlidersHorizontal className="size-4 text-muted" /> Advanced model settings
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/* ------------------------------------------------------ Settings body */
const STYLES: { value: ResponseStyle; label: string }[] = [
  { value: 'balanced', label: 'Balanced' },
  { value: 'concise', label: 'Concise' },
  { value: 'detailed', label: 'Detailed' },
  { value: 'creative', label: 'Creative' },
  { value: 'technical', label: 'Technical' },
]

function ToggleRow({
  icon,
  title,
  desc,
  checked,
  onChange,
  disabled,
  reason,
}: {
  icon: React.ReactNode
  title: string
  desc: string
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
  reason?: string
}) {
  return (
    <div className={cn('flex items-center gap-3 py-2.5', disabled && 'opacity-60')}>
      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-ui bg-hover text-muted [&_svg]:size-4">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="text-[0.8125rem] font-medium text-fg">{title}</div>
        <div className="text-[0.7188rem] leading-snug text-muted">{disabled && reason ? reason : desc}</div>
      </div>
      <Switch checked={checked && !disabled} onChange={onChange} disabled={disabled} label={title} />
    </div>
  )
}

export function ModelSettingsBody({ dense }: { dense?: boolean }) {
  const model = useStore((s) => s.model)
  const setModel = useStore((s) => s.setModel)
  const m = modelById(model.modelId)
  const has = (c: string) => m.capabilities.includes(c as never)
  const noCap = `Not supported by ${m.name}`

  return (
    <div className={cn('space-y-5', dense && 'space-y-4')}>
      {/* Model summary */}
      <div className="rounded-card border border-line p-3.5">
        <div className="flex items-center gap-2.5">
          <ProviderDot m={m} size={28} />
          <div className="min-w-0 flex-1">
            <div className="text-[0.875rem] font-semibold text-fg">{m.name}</div>
            <div className="truncate text-[0.7188rem] text-muted">
              {PROVIDERS[m.provider].name} · <span className="font-mono">{m.apiModel}</span>
            </div>
          </div>
          <Badge color={m.tier === 'fast' ? '#F59E0B' : '#8B5CF6'}>{m.tier === 'fast' ? 'FAST' : 'ADVANCED'}</Badge>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[0.7188rem]">
          <div className="rounded-ui bg-hover px-2.5 py-2">
            <div className="text-subtle">Context window</div>
            <div className="mt-0.5 font-mono text-[0.8125rem] font-semibold text-fg">{formatTokens(m.contextTokens)} tokens</div>
          </div>
          <div className="rounded-ui bg-hover px-2.5 py-2">
            <div className="text-subtle">Max output</div>
            <div className="mt-0.5 font-mono text-[0.8125rem] font-semibold text-fg">{formatTokens(m.maxOutputTokens)} tokens</div>
          </div>
        </div>
        <div className="mt-3">
          <CapabilityBadges m={m} max={8} />
        </div>
      </div>

      {/* Mode */}
      <div>
        <div className="mb-2 text-[0.75rem] font-semibold text-muted">Mode</div>
        <Segmented
          className="w-full"
          value={model.reasoning ? 'reasoning' : model.mode}
          onChange={(v) => {
            if (v === 'reasoning') setModel({ reasoning: true, mode: 'advanced' })
            else {
              const target = MODELS.find((x) => x.provider === m.provider && x.tier === v) ?? m
              setModel({ mode: v as 'fast' | 'advanced', reasoning: false, modelId: m.tier === v ? m.id : target.id })
            }
          }}
          options={[
            { value: 'fast', label: 'Fast', icon: <Zap className="size-3.5" /> },
            { value: 'advanced', label: 'Advanced', icon: <Gauge className="size-3.5" /> },
            ...(has('reasoning') ? [{ value: 'reasoning', label: 'Reasoning', icon: <Brain className="size-3.5" /> }] : []),
          ]}
        />
        {model.reasoning && (
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[0.7812rem] text-muted">Thinking effort</span>
            <Segmented
              size="xs"
              value={model.reasoningEffort}
              onChange={(v) => setModel({ reasoningEffort: v })}
              options={[
                { value: 'low', label: 'Low' },
                { value: 'medium', label: 'Medium' },
                { value: 'high', label: 'High' },
              ]}
            />
          </div>
        )}
      </div>

      {/* Temperature */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[0.75rem] font-semibold text-muted">Temperature</span>
          <span className="font-mono text-[0.75rem] text-fg">{m.supportsTemperature ? model.temperature.toFixed(1) : 'fixed'}</span>
        </div>
        <Slider label="Temperature" min={0} max={2} step={0.1} value={model.temperature} disabled={!m.supportsTemperature} onChange={(v) => setModel({ temperature: v })} />
        <div className="mt-1.5 flex justify-between text-[0.6562rem] text-subtle">
          <span>Precise</span>
          <span>{m.supportsTemperature ? 'Balanced' : `${m.name} uses fixed sampling`}</span>
          <span>Creative</span>
        </div>
      </div>

      {/* Max tokens + style */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="mb-2 text-[0.75rem] font-semibold text-muted">Response style</div>
          <Select ariaLabel="Response style" value={model.responseStyle} onChange={(v) => setModel({ responseStyle: v })} options={STYLES} />
        </div>
        <div>
          <div className="mb-2 text-[0.75rem] font-semibold text-muted">Max output</div>
          <Select
            ariaLabel="Max output tokens"
            value={String(model.maxTokens)}
            onChange={(v) => setModel({ maxTokens: Number(v) })}
            options={[1024, 2048, 4096, 8192, 16384].filter((n) => n <= m.maxOutputTokens).map((n) => ({ value: String(n), label: `${formatTokens(n)} tokens` }))}
          />
        </div>
      </div>

      {/* Tools */}
      <div>
        <div className="mb-1 text-[0.75rem] font-semibold text-muted">Tools & capabilities</div>
        <div className="divide-y divide-line">
          <ToggleRow icon={<Globe />} title="Web search" desc="Look up current information" checked={model.webSearch} onChange={(v) => setModel({ webSearch: v })} disabled={!has('web')} reason={noCap} />
          <ToggleRow icon={<ImagePlus />} title="Image generation" desc="Create images from prompts" checked={model.imageGen} onChange={(v) => setModel({ imageGen: v })} disabled={!has('image-gen')} reason={noCap} />
          <ToggleRow icon={<FileSearch />} title="File analysis" desc="Read uploaded documents & images" checked={model.fileAnalysis} onChange={(v) => setModel({ fileAnalysis: v })} disabled={!has('files') && !has('vision')} reason={noCap} />
          <ToggleRow icon={<Code2 />} title="Coding mode" desc="Prefer code-first, typed answers" checked={model.codingMode} onChange={(v) => setModel({ codingMode: v })} />
          <ToggleRow icon={<MemoryStick />} title="Memory" desc="Use saved memories in this chat" checked={model.memory} onChange={(v) => setModel({ memory: v })} />
        </div>
      </div>

      {/* System instructions */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[0.75rem] font-semibold text-muted">Custom system instructions</span>
          <span className="text-[0.6562rem] text-subtle">{model.systemInstructions.length}/1500</span>
        </div>
        <Textarea
          rows={dense ? 3 : 4}
          maxLength={1500}
          placeholder="e.g. You are a senior TypeScript reviewer. Be direct and cite line numbers."
          value={model.systemInstructions}
          onChange={(e) => setModel({ systemInstructions: e.target.value })}
        />
      </div>
    </div>
  )
}

export function ModelSettingsDialog() {
  const open = useStore((s) => s.modelPanelOpen)
  const set = useStore((s) => s.set)
  return (
    <Modal
      open={open}
      onOpenChange={(v) => set({ modelPanelOpen: v })}
      title="Model settings"
      description="Applies to new messages in this conversation. Values come from mock model config."
      className="max-w-[460px]"
    >
      <div className="px-5 pt-3 pb-5">
        <ModelSettingsBody />
      </div>
    </Modal>
  )
}
