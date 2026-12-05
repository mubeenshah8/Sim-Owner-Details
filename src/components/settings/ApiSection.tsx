import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Plus, PlugZap, Server, ShieldCheck, Trash2, XCircle } from 'lucide-react'
import { api, auth, type ProviderStatus } from '@/lib/api'
import { useLive, type Backend } from '@/lib/live'
import { useStore } from '@/lib/store'
import { MODELS, PROVIDERS } from '@/config/models'
import { cn, uid } from '@/lib/utils'
import { Badge, Button, Input } from '@/components/ui'
import { Card, SectionTitle } from './parts'

function KeyField({ onSubmit, disabled, placeholder }: { onSubmit: (k: string) => Promise<void>; disabled: boolean; placeholder: string }) {
  const [value, setValue] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!value.trim()) return
        setBusy(true)
        try {
          await onSubmit(value.trim())
          setValue('') // never keep the key in memory after sending it
          setShow(false)
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="relative flex-1">
        <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
        <Input
          type={show ? 'text' : 'password'}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={disabled ? 'Unavailable — see the notice above' : placeholder}
          className="pr-10 pl-9 font-mono text-[0.8125rem]"
          aria-label="API key"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          disabled={disabled || !value}
          aria-label={show ? 'Hide key' : 'Show key'}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-subtle hover:text-fg disabled:opacity-30"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      <Button type="submit" variant="primary" size="md" disabled={disabled || !value.trim() || busy}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : 'Save'}
      </Button>
    </form>
  )
}

function StatusPill({ s, backend }: { s?: ProviderStatus; backend: Backend }) {
  if (backend !== 'online') return <Badge color="#d97706">DEMO</Badge>
  if (!s?.configured) return <Badge>NOT CONFIGURED</Badge>
  if (s.lastTest && !s.lastTest.ok) return <Badge color="#dc2626">ERROR</Badge>
  if (s.lastTest?.ok) return <Badge color="#16a34a">CONNECTED</Badge>
  return <Badge color="#2563eb">KEY SAVED</Badge>
}

function ProviderCard({
  id,
  name,
  color,
  placeholder,
  status,
  backend,
  canEdit,
  refresh,
  baseUrlField,
  modelField,
}: {
  id: string
  name: string
  color: string
  placeholder: string
  status?: ProviderStatus
  backend: Backend
  canEdit: boolean
  refresh: () => void
  baseUrlField?: string
  modelField?: string
}) {
  const toast = useStore((s) => s.toast)
  const [testing, setTesting] = useState(false)
  const models = MODELS.filter((m) => m.provider === id)
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-ui font-mono text-[0.6875rem] font-bold text-white" style={{ background: color }}>
          {name.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[0.875rem] font-semibold text-fg">{name}</span>
            <StatusPill s={status} backend={backend} />
          </div>
          <div className="mt-0.5 text-[0.75rem] text-muted">
            {models.length ? `${models.length} models: ${models.map((m) => m.name).join(', ')}` : 'OpenAI-compatible endpoint'}
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
        {status?.configured ? (
          <div className="flex flex-wrap items-center gap-2 rounded-ui border border-line bg-surface px-3 py-2">
            <ShieldCheck className="size-4 text-success" />
            <span className="text-[0.7812rem] text-muted">{status.source === 'env' ? 'Key set by server environment variable' : 'Key stored on server'}</span>
            {status.hint && <span className="font-mono text-[0.75rem] text-fg">{status.hint}</span>}
            {status.lastTest && (
              <span className={cn('flex items-center gap-1 text-[0.75rem]', status.lastTest.ok ? 'text-success' : 'text-danger')}>
                {status.lastTest.ok ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
                {status.lastTest.message}
                {status.lastTest.latencyMs ? ` · ${status.lastTest.latencyMs} ms` : ''}
              </span>
            )}
          </div>
        ) : (
          <KeyField
            disabled={!canEdit}
            placeholder={placeholder}
            onSubmit={async (k) => {
              try {
                await api.saveKey(id, k, baseUrlField, modelField)
                toast(`${name} key saved on server`, 'success')
                refresh()
              } catch (e) {
                toast((e as Error).message, 'error')
              }
            }}
          />
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={!canEdit || !status?.configured || testing}
            onClick={async () => {
              setTesting(true)
              try {
                const r = await api.test(id)
                toast(r.lastTest?.ok ? `${name}: connected` : `${name}: ${r.lastTest?.message}`, r.lastTest?.ok ? 'success' : 'error')
                refresh()
              } catch (e) {
                toast((e as Error).message, 'error')
              } finally {
                setTesting(false)
              }
            }}
          >
            {testing ? <Loader2 className="size-3.5 animate-spin" /> : <PlugZap className="size-3.5" />} Test connection
          </Button>
          {status?.configured && canEdit && status.source !== 'env' && (
            <Button
              variant="ghost"
              onClick={async () => {
                await api.removeKey(id)
                toast(`${name} key removed`)
                refresh()
              }}
            >
              <Trash2 className="size-3.5" /> Remove key
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

/* Deterministic simulated usage for the stats UI. */
function useUsage() {
  return useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => {
      const v = Math.round(18 + 30 * Math.abs(Math.sin(i * 1.7)) + (i % 3) * 6)
      const d = new Date(Date.now() - (13 - i) * 86400000)
      return { label: d.toLocaleDateString([], { month: 'short', day: 'numeric' }), k: v }
    })
    const byModel = [
      { name: 'Claude Sonnet', share: 0.46, color: PROVIDERS.anthropic.color },
      { name: 'GPT Flagship', share: 0.27, color: PROVIDERS.openai.color },
      { name: 'Gemini Flash', share: 0.18, color: PROVIDERS.google.color },
      { name: 'Other', share: 0.09, color: '#94a3b8' },
    ]
    return { days, byModel, total: days.reduce((n, d) => n + d.k, 0) }
  }, [])
}

function AdminTokenForm({ refresh }: { refresh: () => Promise<void> }) {
  const [value, setValue] = useState('')
  const toast = useStore((s) => s.toast)
  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        auth.setAdminToken(value.trim())
        await refresh()
        if (useLive.getState().canManageKeys) {
          toast('Admin access granted for this tab', 'success')
          setValue('')
        } else {
          auth.setAdminToken('')
          toast('Admin token rejected', 'error')
        }
      }}
    >
      <Input type="password" autoComplete="off" placeholder="ADMIN_TOKEN" value={value} onChange={(e) => setValue(e.target.value)} aria-label="Admin token" className="font-mono text-[0.8125rem]" />
      <Button type="submit" variant="secondary" size="md" disabled={!value.trim()}>
        Unlock
      </Button>
    </form>
  )
}

export function ApiSection() {
  const backend = useLive((s) => s.backend)
  const statuses = useLive((s) => s.providers)
  const canManageKeys = useLive((s) => s.canManageKeys)
  const adminTokenEnabled = useLive((s) => s.adminTokenEnabled)
  const refresh = useLive((s) => s.refresh)
  const canEdit = backend === 'online' && canManageKeys
  const endpoints = useStore((s) => s.customEndpoints)
  const set = useStore((s) => s.set)
  const toast = useStore((s) => s.toast)
  const [form, setForm] = useState({ name: '', baseUrl: '', model: '' })
  const usage = useUsage()
  const max = Math.max(...usage.days.map((d) => d.k))
  const anyLive = Object.values(statuses).some((x) => x.configured)

  useEffect(() => {
    refresh()
  }, [refresh])

  return (
    <div className="space-y-8">
      <SectionTitle title="API & Integrations" desc="Connect model providers. Keys stay on your server and are never stored in the browser." />

      <div
        className={cn(
          'flex items-start gap-3 rounded-card border p-4',
          backend === 'online' && anyLive ? 'border-emerald-500/30 bg-emerald-500/8' : 'border-amber-500/30 bg-amber-500/8',
        )}
      >
        {backend === 'checking' ? (
          <Loader2 className="mt-0.5 size-5 animate-spin text-muted" />
        ) : backend === 'online' ? (
          <Server className={cn('mt-0.5 size-5', anyLive ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400')} />
        ) : (
          <AlertTriangle className="mt-0.5 size-5 text-amber-600 dark:text-amber-400" />
        )}
        <div className="min-w-0 flex-1 text-[0.8125rem]">
          <div className="font-semibold text-fg">
            {backend === 'checking'
              ? 'Checking server…'
              : backend === 'online'
                ? anyLive
                  ? 'Live — chat uses your connected providers'
                  : 'Server connected — add a key to go live'
                : 'Demo mode — no server'}
          </div>
          <p className="mt-0.5 leading-relaxed text-muted">
            {backend === 'online' ? (
              canManageKeys ? (
                'Models whose provider has a key reply for real; the others stay in clearly labelled demo mode. Only a masked hint of each key is ever shown.'
              ) : adminTokenEnabled ? (
                'Enter the admin token to add or change keys from this page.'
              ) : (
                <>
                  Keys on this deployed site are managed with environment variables (<code className="rounded bg-hover px-1 font-mono text-[0.75rem]">ANTHROPIC_API_KEY</code>,{' '}
                  <code className="rounded bg-hover px-1 font-mono text-[0.75rem]">OPENAI_API_KEY</code>, <code className="rounded bg-hover px-1 font-mono text-[0.75rem]">GEMINI_API_KEY</code>). Set{' '}
                  <code className="rounded bg-hover px-1 font-mono text-[0.75rem]">ADMIN_TOKEN</code> to manage them here instead.
                </>
              )
            ) : (
              <>
                Replies are simulated and key fields are disabled. Run <code className="rounded bg-hover px-1 font-mono text-[0.75rem]">npm run build && npm start</code> (or{' '}
                <code className="rounded bg-hover px-1 font-mono text-[0.75rem]">npm run server</code> next to <code className="rounded bg-hover px-1 font-mono text-[0.75rem]">npm run dev</code>) to connect real models.
              </>
            )}
          </p>
          {backend === 'online' && !canManageKeys && adminTokenEnabled && <AdminTokenForm refresh={refresh} />}
        </div>
        <Button variant="outline" size="xs" onClick={refresh}>
          Retry
        </Button>
      </div>

      <div className="grid gap-3">
        <ProviderCard id="openai" name="OpenAI" color={PROVIDERS.openai.color} placeholder="sk-…" status={statuses.openai} backend={backend} canEdit={canEdit} refresh={refresh} />
        <ProviderCard id="anthropic" name="Anthropic" color={PROVIDERS.anthropic.color} placeholder="sk-ant-…" status={statuses.anthropic} backend={backend} canEdit={canEdit} refresh={refresh} />
        <ProviderCard id="google" name="Google Gemini" color={PROVIDERS.google.color} placeholder="AIza…" status={statuses.google} backend={backend} canEdit={canEdit} refresh={refresh} />
      </div>

      <div>
        <h3 className="mb-1 text-[0.875rem] font-semibold text-fg">Custom compatible endpoints</h3>
        <p className="mb-3 text-[0.7812rem] text-muted">Any OpenAI-compatible API (OpenRouter, Groq, Ollama, vLLM, LM Studio…). The first one with a saved key powers “Custom Model” in the model picker.</p>
        <div className="space-y-3">
          {statuses.custom?.configured && (
            <ProviderCard
              id="custom"
              name={`Server endpoint${statuses.custom.model ? ` · ${statuses.custom.model}` : ''}`}
              color={PROVIDERS.custom.color}
              placeholder=""
              status={statuses.custom}
              backend={backend}
              canEdit={canEdit}
              refresh={refresh}
            />
          )}
          {endpoints.map((e) => (
            <ProviderCard
              key={e.id}
              id={e.id}
              name={e.name}
              color={PROVIDERS.custom.color}
              placeholder="Key (optional for local servers)"
              status={statuses[e.id]}
              backend={backend}
              canEdit={canEdit}
              refresh={refresh}
              baseUrlField={e.baseUrl}
              modelField={e.model}
            />
          ))}
          <Card className="p-4">
            <form
              className="grid gap-2 sm:grid-cols-[1fr_1.4fr_1fr_auto]"
              onSubmit={(e) => {
                e.preventDefault()
                if (!form.name.trim() || !/^https?:\/\//.test(form.baseUrl) || !form.model.trim()) {
                  toast('Add a name, a valid http(s) base URL and a model id', 'error')
                  return
                }
                set({ customEndpoints: [...endpoints, { id: 'custom-' + uid().slice(0, 6), ...form }] })
                setForm({ name: '', baseUrl: '', model: '' })
                toast('Endpoint added', 'success')
              }}
            >
              <Input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Endpoint name" />
              <Input placeholder="https://host/v1" value={form.baseUrl} onChange={(e) => setForm({ ...form, baseUrl: e.target.value })} aria-label="Base URL" className="font-mono text-[0.7812rem]" />
              <Input placeholder="Model id" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} aria-label="Model id" className="font-mono text-[0.7812rem]" />
              <Button type="submit" variant="secondary" size="md">
                <Plus className="size-4" /> Add
              </Button>
            </form>
            {endpoints.length > 0 && (
              <ul className="mt-3 divide-y divide-line border-t border-line">
                {endpoints.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 py-2 text-[0.7812rem]">
                    <span className="font-medium text-fg">{e.name}</span>
                    <span className="truncate font-mono text-muted">{e.baseUrl}</span>
                    <span className="font-mono text-subtle">{e.model}</span>
                    <button className="ml-auto text-subtle hover:text-danger" aria-label={`Remove ${e.name}`} onClick={() => {
                        set({ customEndpoints: endpoints.filter((x) => x.id !== e.id) })
                        if (canEdit && statuses[e.id]?.configured) api.removeKey(e.id).then(refresh, () => {})
                      }}>
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-[0.875rem] font-semibold text-fg">Usage · last 14 days</h3>
          <Badge color="#d97706">SIMULATED DATA</Badge>
        </div>
        <Card className="p-4">
          <div className="flex flex-wrap gap-6">
            <div>
              <div className="text-[0.7188rem] text-muted">Tokens</div>
              <div className="text-[1.375rem] font-semibold tracking-tight text-fg tabular-nums">{usage.total}K</div>
            </div>
            <div>
              <div className="text-[0.7188rem] text-muted">Requests</div>
              <div className="text-[1.375rem] font-semibold tracking-tight text-fg tabular-nums">{Math.round(usage.total * 3.2)}</div>
            </div>
            <div>
              <div className="text-[0.7188rem] text-muted">Est. cost</div>
              <div className="text-[1.375rem] font-semibold tracking-tight text-fg tabular-nums">${(usage.total * 0.0042).toFixed(2)}</div>
            </div>
          </div>
          <div className="mt-5 flex h-28 items-end gap-1.5" role="img" aria-label="Daily token usage, simulated">
            {usage.days.map((d) => (
              <div key={d.label} className="group relative flex h-full flex-1 items-end">
                <div className="w-full rounded-t-[3px] bg-accent/75 transition-colors group-hover:bg-accent" style={{ height: `${(d.k / max) * 100}%` }} />
                <div className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 rounded bg-fg px-1.5 py-0.5 text-[0.6562rem] whitespace-nowrap text-bg group-hover:block">
                  {d.label}: {d.k}K
                </div>
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[0.6562rem] text-subtle">
            <span>{usage.days[0].label}</span>
            <span>Today</span>
          </div>
          <div className="mt-5 flex h-2 overflow-hidden rounded-full">
            {usage.byModel.map((m) => (
              <div key={m.name} style={{ width: `${m.share * 100}%`, background: m.color }} />
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
            {usage.byModel.map((m) => (
              <span key={m.name} className="flex items-center gap-1.5 text-[0.75rem] text-muted">
                <span className="size-2 rounded-full" style={{ background: m.color }} /> {m.name}
                <span className="text-fg tabular-nums">{Math.round(m.share * 100)}%</span>
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
