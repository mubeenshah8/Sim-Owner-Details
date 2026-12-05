import { useRef, useState } from 'react'
import {
  ArrowLeft,
  Bot,
  Check,
  Download,
  KeyRound,
  Keyboard,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  UserRound,
  X,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { LANGUAGES } from '@/lib/i18n'
import { CONCEPTS } from '@/config/concepts'
import { MODELS, PROVIDERS, formatTokens } from '@/config/models'
import { cn, download, modKey } from '@/lib/utils'
import type { Conversation, SettingsSection } from '@/lib/types'
import { Avatar, Badge, Button, IconButton, Input, Kbd, Modal, Row, Segmented, Select, Slider, Switch, Textarea } from '@/components/ui'
import { CapabilityBadges, ProviderDot } from '@/components/dashboard/ModelSelector'
import { useConcept } from '@/components/dashboard/scope'
import { ApiSection } from './ApiSection'
import { Card, Group, SectionTitle } from './parts'

const NAV: { id: SettingsSection; label: string; icon: React.ElementType }[] = [
  { id: 'general', label: 'General', icon: Palette },
  { id: 'personalization', label: 'Personalization', icon: Sparkles },
  { id: 'models', label: 'Models', icon: Bot },
  { id: 'api', label: 'API & Integrations', icon: KeyRound },
  { id: 'privacy', label: 'Privacy & Data', icon: Shield },
  { id: 'account', label: 'Account', icon: UserRound },
  { id: 'shortcuts', label: 'Keyboard shortcuts', icon: Keyboard },
]

const ACCENTS = ['#10A37F', '#C2643F', '#0B57D0', '#7C5CFF', '#4F5BD5', '#E11D48', '#D97706', '#0891B2']

/* ============================================================ GENERAL */
function General() {
  const prefs = useStore((s) => s.prefs)
  const concept = useStore((s) => s.concept)
  const { setPrefs, openConcept } = useStore.getState()
  return (
    <div className="space-y-8">
      <SectionTitle title="General" desc="Appearance and interface behaviour. Saved on this device." />
      <Group title="Appearance">
        <div className="py-4">
          <div className="mb-3 text-[0.8438rem] font-medium text-fg">Theme</div>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                ['light', 'Light', Sun],
                ['dark', 'Dark', Moon],
                ['system', 'System', Monitor],
              ] as const
            ).map(([v, l, I]) => (
              <button
                key={v}
                onClick={() => setPrefs({ theme: v })}
                aria-pressed={prefs.theme === v}
                className={cn('group rounded-card border p-2 text-left transition', prefs.theme === v ? 'border-accent ring-2 ring-accent-soft' : 'border-line hover:border-line-strong')}
              >
                <div
                  className={cn(
                    'mb-2 h-16 overflow-hidden rounded-ui border border-line',
                    v === 'light' && 'bg-white',
                    v === 'dark' && 'bg-zinc-900',
                    v === 'system' && 'bg-[linear-gradient(135deg,#fff_50%,#18181b_50%)]',
                  )}
                >
                  <div className="m-2 h-2 w-10 rounded-full bg-zinc-400/50" />
                  <div className="mx-2 h-2 w-16 rounded-full bg-zinc-400/30" />
                </div>
                <div className="flex items-center gap-1.5 px-1 text-[0.7812rem] font-medium text-fg">
                  <I className="size-3.5 text-muted" /> {l}
                </div>
              </button>
            ))}
          </div>
        </div>
        <Row title="Accent color" desc="Overrides the design’s default accent.">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setPrefs({ accent: null })}
              aria-label="Design default"
              className={cn('inline-flex h-7 items-center rounded-full border px-2.5 text-[0.7188rem] font-medium', !prefs.accent ? 'border-accent text-accent' : 'border-line-strong text-muted')}
            >
              Default
            </button>
            {ACCENTS.map((c) => (
              <button
                key={c}
                aria-label={`Accent ${c}`}
                onClick={() => setPrefs({ accent: c })}
                className="inline-flex size-7 items-center justify-center rounded-full ring-offset-2 ring-offset-panel transition hover:scale-110"
                style={{ background: c, boxShadow: prefs.accent === c ? `0 0 0 2px var(--panel), 0 0 0 4px ${c}` : undefined }}
              >
                {prefs.accent === c && <Check className="size-3.5 text-white" />}
              </button>
            ))}
          </div>
        </Row>
        <Row title="Design concept" desc="Switch between the five interface designs.">
          <Select
            ariaLabel="Design concept"
            className="w-48"
            value={concept}
            onChange={(v) => {
              openConcept(v)
              useStore.getState().openSettings('general')
            }}
            options={CONCEPTS.map((c) => ({ value: c.id, label: `${c.index}. ${c.name}` }))}
          />
        </Row>
      </Group>

      <Group title="Interface">
        <Row title="Language" desc="Interface language for navigation and composer.">
          <Select ariaLabel="Language" className="w-40" value={prefs.language} onChange={(v) => setPrefs({ language: v })} options={LANGUAGES.map((l) => ({ value: l.id, label: l.label }))} />
        </Row>
        <Row title="Font size">
          <Segmented value={prefs.fontSize} onChange={(v) => setPrefs({ fontSize: v })} options={[{ value: 'sm', label: 'Small' }, { value: 'md', label: 'Default' }, { value: 'lg', label: 'Large' }]} />
        </Row>
        <Row title="Chat density" desc="Spacing between messages.">
          <Segmented value={prefs.density} onChange={(v) => setPrefs({ density: v })} options={[{ value: 'compact', label: 'Compact' }, { value: 'comfortable', label: 'Comfortable' }, { value: 'spacious', label: 'Spacious' }]} />
        </Row>
        <Row title="Send with Enter" desc={`Off: use ${modKey}+Enter to send, Enter for a new line.`}>
          <Switch label="Send with Enter" checked={prefs.enterToSend} onChange={(v) => setPrefs({ enterToSend: v })} />
        </Row>
      </Group>

      <Group title="Motion">
        <Row title="Animations" desc="Reduced keeps only essential feedback.">
          <Segmented value={prefs.motion} onChange={(v) => setPrefs({ motion: v })} options={[{ value: 'full', label: 'Full' }, { value: 'reduced', label: 'Reduced' }, { value: 'off', label: 'Off' }]} />
        </Row>
        <Row title="Typing animation" desc="Stream replies word by word.">
          <Switch label="Typing animation" checked={prefs.typingAnimation} onChange={(v) => setPrefs({ typingAnimation: v })} />
        </Row>
      </Group>
    </div>
  )
}

/* ==================================================== PERSONALIZATION */
function Personalization() {
  const p = useStore((s) => s.personalization)
  const setP = useStore((s) => s.setPersonalization)
  return (
    <div className="space-y-8">
      <SectionTitle title="Personalization" desc="Shape how the assistant responds to you across every chat." />
      <Group title="Custom instructions">
        <div className="space-y-4 py-4">
          <label className="block">
            <span className="mb-1.5 block text-[0.8125rem] font-medium text-fg">What should the assistant know about you?</span>
            <Textarea rows={3} maxLength={1500} value={p.aboutYou} onChange={(e) => setP({ aboutYou: e.target.value })} placeholder="I’m a product designer working on B2B SaaS. I prefer examples in TypeScript." />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[0.8125rem] font-medium text-fg">How should it respond?</span>
            <Textarea rows={3} maxLength={1500} value={p.customInstructions} onChange={(e) => setP({ customInstructions: e.target.value })} placeholder="Be direct. Lead with the answer, then explain trade-offs." />
          </label>
        </div>
      </Group>
      <Group title="Response preferences">
        <Row title="Tone">
          <Select ariaLabel="Tone" className="w-40" value={p.tone} onChange={(v) => setP({ tone: v })} options={[{ value: 'neutral', label: 'Neutral' }, { value: 'friendly', label: 'Friendly' }, { value: 'professional', label: 'Professional' }, { value: 'direct', label: 'Direct' }]} />
        </Row>
        <Row title="Length">
          <Segmented value={p.length} onChange={(v) => setP({ length: v })} options={[{ value: 'short', label: 'Short' }, { value: 'medium', label: 'Medium' }, { value: 'long', label: 'Long' }]} />
        </Row>
        <Row title="Use headings & lists">
          <Switch label="Use headings" checked={p.useHeadings} onChange={(v) => setP({ useHeadings: v })} />
        </Row>
        <Row title="Use emoji">
          <Switch label="Use emoji" checked={p.useEmoji} onChange={(v) => setP({ useEmoji: v })} />
        </Row>
        <Row title="Preferred response language">
          <Select
            ariaLabel="Response language"
            className="w-48"
            value={p.responseLanguage}
            onChange={(v) => setP({ responseLanguage: v })}
            options={['Same as my message', 'English', 'Español', 'Français', 'Deutsch', '日本語', 'हिन्दी', 'اردو', '中文'].map((l) => ({ value: l, label: l }))}
          />
        </Row>
      </Group>
      <Group title="Personal AI profile">
        <div className="grid gap-4 py-4 sm:grid-cols-[200px_1fr]">
          <label className="block">
            <span className="mb-1.5 block text-[0.8125rem] font-medium text-fg">Assistant name</span>
            <Input value={p.aiName} onChange={(e) => setP({ aiName: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[0.8125rem] font-medium text-fg">Personality</span>
            <Input value={p.aiPersona} onChange={(e) => setP({ aiPersona: e.target.value })} />
          </label>
        </div>
      </Group>
    </div>
  )
}

/* ============================================================= MODELS */
function Models() {
  const enabled = useStore((s) => s.enabledModels)
  const def = useStore((s) => s.defaultModel)
  const model = useStore((s) => s.model)
  const { set, setModel, openSettings } = useStore.getState()
  return (
    <div className="space-y-8">
      <SectionTitle title="Models" desc="Choose defaults and which models appear in the picker. Model data is mock configuration (src/config/models.ts)." />
      <Group title="Defaults">
        <Row title="Default model" desc="Used for every new chat.">
          <Select
            ariaLabel="Default model"
            className="w-52"
            value={def}
            onChange={(v) => {
              set({ defaultModel: v })
              setModel({ modelId: v })
            }}
            options={MODELS.filter((m) => enabled[m.id] !== false).map((m) => ({ value: m.id, label: m.name }))}
          />
        </Row>
        <Row title="Default temperature" desc="Applied to models that support it.">
          <div className="flex w-56 items-center gap-3">
            <Slider label="Default temperature" min={0} max={2} step={0.1} value={model.temperature} onChange={(v) => setModel({ temperature: v })} />
            <span className="w-8 font-mono text-[0.75rem] text-fg">{model.temperature.toFixed(1)}</span>
          </div>
        </Row>
        <Row title="Response style">
          <Select ariaLabel="Response style" className="w-40" value={model.responseStyle} onChange={(v) => setModel({ responseStyle: v })} options={['balanced', 'concise', 'detailed', 'creative', 'technical'].map((v) => ({ value: v as typeof model.responseStyle, label: v[0].toUpperCase() + v.slice(1) }))} />
        </Row>
        <Row title="Reasoning by default" desc="Think before answering when the model supports it.">
          <Switch label="Reasoning by default" checked={model.reasoning} onChange={(v) => setModel({ reasoning: v })} />
        </Row>
        <Row title="Web search by default">
          <Switch label="Web search by default" checked={model.webSearch} onChange={(v) => setModel({ webSearch: v })} />
        </Row>
      </Group>

      <Group title="Model availability">
        {MODELS.map((m) => (
          <div key={m.id} className="flex items-start gap-3 py-3.5">
            <ProviderDot m={m} size={30} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[0.8438rem] font-semibold text-fg">{m.name}</span>
                <Badge color={m.tier === 'fast' ? '#F59E0B' : '#8B5CF6'}>{m.tier.toUpperCase()}</Badge>
                {def === m.id && <Badge color="#16a34a">DEFAULT</Badge>}
              </div>
              <div className="mt-0.5 text-[0.75rem] text-muted">
                {PROVIDERS[m.provider].name} · <span className="font-mono">{m.apiModel}</span> · {formatTokens(m.contextTokens)} context · {m.supportsTemperature ? 'temperature' : 'fixed sampling'}
              </div>
              <div className="mt-2">
                <CapabilityBadges m={m} max={8} />
              </div>
            </div>
            <Switch
              label={`Enable ${m.name}`}
              checked={enabled[m.id] !== false}
              disabled={def === m.id}
              onChange={(v) => set({ enabledModels: { ...enabled, [m.id]: v } })}
            />
          </div>
        ))}
      </Group>

      <Card className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center">
        <KeyRound className="size-5 text-accent" />
        <div className="flex-1 text-[0.8125rem]">
          <div className="font-medium text-fg">API configuration</div>
          <div className="text-muted">Provider keys and custom endpoints are managed in API & Integrations.</div>
        </div>
        <Button variant="outline" onClick={() => openSettings('api')}>
          Configure APIs
        </Button>
      </Card>
    </div>
  )
}

/* ============================================================ PRIVACY */
function Privacy() {
  const p = useStore((s) => s.privacy)
  const conversations = useStore((s) => s.conversations)
  const { setPrivacy, deleteAllConversations, importConversations, toast } = useStore.getState()
  const [confirm, setConfirm] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  return (
    <div className="space-y-8">
      <SectionTitle title="Privacy & Data" desc="Control what is stored and remembered. Demo data lives only in this browser." />
      <Group title="Chat history">
        <Row title="Save chat history" desc="When off, new chats are temporary and never written to storage.">
          <Switch label="Save chat history" checked={p.saveHistory} onChange={(v) => setPrivacy({ saveHistory: v })} />
        </Row>
        <Row title="Auto-delete chats">
          <Select ariaLabel="Auto-delete" className="w-40" value={p.autoDelete} onChange={(v) => setPrivacy({ autoDelete: v })} options={[{ value: 'never', label: 'Never' }, { value: '30', label: 'After 30 days' }, { value: '90', label: 'After 90 days' }, { value: '365', label: 'After 1 year' }]} />
        </Row>
      </Group>

      <Group title="Memory">
        <Row title="Reference saved memories" desc="Let the assistant remember useful details across chats.">
          <Switch label="Memory" checked={p.memory} onChange={(v) => setPrivacy({ memory: v })} />
        </Row>
        <div className="py-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[0.8125rem] font-medium text-fg">Saved memories ({p.memories.length})</span>
            {p.memories.length > 0 && (
              <Button variant="ghost" size="xs" onClick={() => setPrivacy({ memories: [] })}>
                Clear all
              </Button>
            )}
          </div>
          <ul className={cn('space-y-1.5', !p.memory && 'opacity-50')}>
            {p.memories.map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-ui border border-line bg-panel px-3 py-2">
                <span className="flex-1 text-[0.8125rem] text-fg">{m.text}</span>
                <IconButton label="Forget" size="sm" onClick={() => setPrivacy({ memories: p.memories.filter((x) => x.id !== m.id) })}>
                  <X />
                </IconButton>
              </li>
            ))}
            {!p.memories.length && <li className="text-[0.7812rem] text-subtle">No memories saved.</li>}
          </ul>
        </div>
      </Group>

      <Group title="Your data">
        <Row title="Export conversations" desc={`${conversations.length} conversations as JSON.`}>
          <Button
            variant="outline"
            onClick={() => {
              download(`aether-export-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), conversations }, null, 2))
              toast('Export downloaded', 'success')
            }}
          >
            <Download className="size-3.5" /> Export
          </Button>
        </Row>
        <Row title="Import conversations" desc="From a previous Aether export.">
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try {
                const data = JSON.parse(await f.text())
                const list = (data.conversations ?? []) as Conversation[]
                const existing = new Set(useStore.getState().conversations.map((c) => c.id))
                const fresh = list.filter((c) => c && c.id && Array.isArray(c.messages) && !existing.has(c.id))
                importConversations(fresh)
                toast(`Imported ${fresh.length} conversations`, 'success')
              } catch {
                toast('That file isn’t a valid export', 'error')
              }
            }}
          />
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="size-3.5" /> Import
          </Button>
        </Row>
        <Row title="Delete all conversations" desc="This can’t be undone.">
          <Button variant="danger" onClick={() => setConfirm(true)} disabled={!conversations.length}>
            <Trash2 className="size-3.5" /> Delete all
          </Button>
        </Row>
      </Group>

      <Group title="Data privacy">
        <Row title="Exclude my chats from model training" desc="Applies to providers that honor opt-out headers.">
          <Switch label="Training opt-out" checked={p.trainingOptOut} onChange={(v) => setPrivacy({ trainingOptOut: v })} />
        </Row>
        <Row title="Share anonymous usage analytics">
          <Switch label="Analytics" checked={p.analytics} onChange={(v) => setPrivacy({ analytics: v })} />
        </Row>
      </Group>

      <Modal open={confirm} onOpenChange={setConfirm} title="Delete all conversations?" description={`${conversations.length} conversations will be permanently removed from this device.`}>
        <div className="flex justify-end gap-2 px-5 pt-3 pb-5">
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              deleteAllConversations()
              setConfirm(false)
              toast('All conversations deleted')
            }}
          >
            Delete everything
          </Button>
        </div>
      </Modal>
    </div>
  )
}

/* ============================================================ ACCOUNT */
const PLANS = [
  { id: 'free', name: 'Free', price: '$0', features: ['Fast models', '40 messages / 3h', 'Basic file uploads'] },
  { id: 'pro', name: 'Pro', price: '$20', features: ['All models', 'Reasoning mode', '5× higher limits', 'Projects & memory'] },
  { id: 'team', name: 'Team', price: '$30', features: ['Everything in Pro', 'Shared projects', 'Admin controls', 'SSO'] },
] as const

function Account() {
  const a = useStore((s) => s.account)
  const { setAccount, toast } = useStore.getState()
  const ref = useRef<HTMLInputElement>(null)
  const limits = [
    { label: 'Advanced model messages', used: 62, total: 150 },
    { label: 'Reasoning requests', used: 14, total: 50 },
    { label: 'File storage', used: 1.2, total: 10, unit: 'GB' },
  ]
  return (
    <div className="space-y-8">
      <SectionTitle title="Account" desc="Profile, plan and usage. Demo account — changes stay on this device." />
      <Group title="Profile">
        <div className="flex flex-col gap-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <Avatar name={a.name || '?'} src={a.avatar} color={a.avatarColor} size={64} />
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  ref={ref}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (!f) return
                    if (f.size > 2 * 1024 * 1024) return toast('Choose an image under 2 MB', 'error')
                    const r = new FileReader()
                    r.onload = () => setAccount({ avatar: String(r.result) })
                    r.readAsDataURL(f)
                  }}
                />
                <Button variant="outline" size="xs" onClick={() => ref.current?.click()}>
                  <Upload className="size-3" /> Upload
                </Button>
                {a.avatar && (
                  <Button variant="ghost" size="xs" onClick={() => setAccount({ avatar: null })}>
                    Remove
                  </Button>
                )}
              </div>
              <div className="flex gap-1.5">
                {['#6366F1', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#64748B'].map((c) => (
                  <button key={c} aria-label={`Avatar color ${c}`} onClick={() => setAccount({ avatarColor: c, avatar: null })} className="size-5 rounded-full" style={{ background: c, boxShadow: a.avatarColor === c && !a.avatar ? `0 0 0 2px var(--panel), 0 0 0 3.5px ${c}` : undefined }} />
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="grid gap-4 py-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-[0.8125rem] font-medium text-fg">Full name</span>
            <Input value={a.name} onChange={(e) => setAccount({ name: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[0.8125rem] font-medium text-fg">Email</span>
            <Input type="email" value={a.email} onChange={(e) => setAccount({ email: e.target.value })} />
          </label>
        </div>
      </Group>

      <Group title="Subscription">
        <div className="grid gap-3 py-4 md:grid-cols-3">
          {PLANS.map((p) => {
            const cur = a.plan === p.id
            return (
              <div key={p.id} className={cn('flex flex-col rounded-card border p-4', cur ? 'border-accent bg-accent-soft/40' : 'border-line')}>
                <div className="flex items-center justify-between">
                  <span className="text-[0.875rem] font-semibold text-fg">{p.name}</span>
                  {cur && <Badge color="var(--accent)">CURRENT</Badge>}
                </div>
                <div className="mt-2 text-[1.5rem] font-semibold tracking-tight text-fg">
                  {p.price}
                  <span className="text-[0.75rem] font-normal text-muted"> /month</span>
                </div>
                <ul className="mt-3 flex-1 space-y-1.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-[0.7812rem] text-muted">
                      <Check className="size-3.5 text-accent" /> {f}
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-4"
                  variant={cur ? 'outline' : 'primary'}
                  disabled={cur}
                  onClick={() => {
                    setAccount({ plan: p.id })
                    toast(`Switched to ${p.name} (demo — no billing)`, 'success')
                  }}
                >
                  {cur ? 'Current plan' : `Switch to ${p.name}`}
                </Button>
              </div>
            )
          })}
        </div>
      </Group>

      <Group title="Usage limits" desc="Resets every 3 hours. Simulated values.">
        <div className="space-y-4 py-4">
          {limits.map((l) => (
            <div key={l.label}>
              <div className="mb-1.5 flex justify-between text-[0.7812rem]">
                <span className="text-fg">{l.label}</span>
                <span className="font-mono text-muted">
                  {l.used}
                  {l.unit ? ` ${l.unit}` : ''} / {l.total}
                  {l.unit ? ` ${l.unit}` : ''}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-line">
                <div className={cn('h-full rounded-full', l.used / l.total > 0.8 ? 'bg-danger' : 'bg-accent')} style={{ width: `${(l.used / l.total) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Group>

      <Group title="Session">
        <Row title="Sign out" desc="Sign out of this device.">
          <Button variant="outline" onClick={() => setAccount({ signedOut: true })}>
            <LogOut className="size-3.5" /> Sign out
          </Button>
        </Row>
      </Group>
    </div>
  )
}

/* ========================================================== SHORTCUTS */
function Shortcuts() {
  const rows: [string, string[]][] = [
    ['New chat', [modKey, '⇧', 'O']],
    ['Search conversations', [modKey, 'K']],
    ['Toggle sidebar', [modKey, 'B']],
    ['Next conversation', ['Alt', '↓']],
    ['Previous conversation', ['Alt', '↑']],
    ['Focus composer', ['/']],
    ['Open settings', [modKey, ',']],
    ['Send message', ['Enter']],
    ['New line', ['⇧', 'Enter']],
    ['Close dialog / settings', ['Esc']],
  ]
  return (
    <div className="space-y-6">
      <SectionTitle title="Keyboard shortcuts" desc="Work faster without leaving the keyboard." />
      <Card className="divide-y divide-line">
        {rows.map(([label, keys]) => (
          <div key={label} className="flex items-center justify-between px-4 py-3">
            <span className="text-[0.8438rem] text-fg">{label}</span>
            <span className="flex gap-1">
              {keys.map((k) => (
                <Kbd key={k}>{k}</Kbd>
              ))}
            </span>
          </div>
        ))}
      </Card>
    </div>
  )
}

/* ============================================================== SHELL */
export function SettingsView() {
  const section = useStore((s) => s.settingsSection)
  const set = useStore((s) => s.set)
  const concept = useConcept()
  const body = {
    general: <General />,
    personalization: <Personalization />,
    models: <Models />,
    api: <ApiSection />,
    privacy: <Privacy />,
    account: <Account />,
    shortcuts: <Shortcuts />,
  }[section]

  return (
    <div className={cn('anim-fade-in flex min-h-0 flex-1 flex-col', concept === 'nebula' && 'glass m-3 rounded-card shadow-soft')}>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3">
        <IconButton label="Back to chat" onClick={() => set({ settingsOpen: false })}>
          <ArrowLeft />
        </IconButton>
        <h1 className="font-display text-[1rem] font-semibold text-fg">Settings</h1>
        <div className="flex-1" />
        <Kbd className="max-sm:hidden">Esc</Kbd>
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav className="scroll-thin flex shrink-0 gap-1 overflow-x-auto border-b border-line p-2 md:w-[230px] md:flex-col md:overflow-visible md:border-r md:border-b-0 md:p-3" aria-label="Settings sections">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => set({ settingsSection: n.id })}
              aria-current={section === n.id ? 'page' : undefined}
              className={cn(
                'flex h-9 shrink-0 items-center gap-2.5 rounded-ui px-3 text-[0.8438rem] whitespace-nowrap transition-colors',
                section === n.id ? 'bg-active font-medium text-fg' : 'text-muted hover:bg-hover hover:text-fg',
              )}
            >
              <n.icon className="size-4" /> {n.label}
            </button>
          ))}
          <div className="hidden flex-1 md:block" />
          <div className="hidden items-center gap-2 rounded-ui bg-hover p-3 text-[0.7188rem] leading-snug text-muted md:flex">
            <User className="size-4 shrink-0" /> Settings persist locally on this device.
          </div>
        </nav>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
          <div key={section} className="anim-fade-up mx-auto max-w-[760px] px-5 py-8 sm:px-8">
            {body}
          </div>
        </div>
      </div>
    </div>
  )
}
