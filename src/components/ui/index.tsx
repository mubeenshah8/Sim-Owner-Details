import * as React from 'react'
import * as RD from '@radix-ui/react-dialog'
import * as DM from '@radix-ui/react-dropdown-menu'
import * as PO from '@radix-ui/react-popover'
import * as TT from '@radix-ui/react-tooltip'
import { Check, ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'

/* Portals must render inside the themed scope so CSS tokens apply. */
export const PortalContext = React.createContext<HTMLElement | null>(null)
const usePortal = () => React.useContext(PortalContext) ?? undefined

/* ------------------------------------------------------------ Button */
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger'
type BtnSize = 'xs' | 'sm' | 'md'

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize }
>(({ className, variant = 'secondary', size = 'sm', ...p }, ref) => (
  <button
    ref={ref}
    className={cn(
      'inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium select-none',
      'rounded-ui transition-[background,color,box-shadow,transform,opacity] duration-150 active:scale-[0.98]',
      'disabled:opacity-45 disabled:active:scale-100',
      size === 'xs' && 'h-7 px-2.5 text-xs',
      size === 'sm' && 'h-8 px-3 text-[0.8125rem]',
      size === 'md' && 'h-9 px-4 text-sm',
      variant === 'primary' && 'bg-accent text-accent-fg hover:brightness-110 shadow-soft',
      variant === 'secondary' && 'bg-hover text-fg hover:bg-active',
      variant === 'ghost' && 'text-muted hover:bg-hover hover:text-fg',
      variant === 'outline' && 'border border-line-strong text-fg hover:bg-hover',
      variant === 'danger' && 'bg-danger text-white hover:brightness-110',
      className,
    )}
    {...p}
  />
))
Button.displayName = 'Button'

/* -------------------------------------------------------- IconButton */
export const IconButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: 'sm' | 'md'; active?: boolean; tip?: boolean }
>(({ className, label, size = 'md', active, tip = true, children, ...p }, ref) => {
  const btn = (
    <button
      ref={ref}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-ui text-muted transition-colors duration-150',
        'hover:bg-hover hover:text-fg disabled:opacity-40',
        size === 'sm' ? 'size-7 [&_svg]:size-[15px]' : 'size-8 [&_svg]:size-[17px]',
        active && 'bg-active text-fg',
        className,
      )}
      {...p}
    >
      {children}
    </button>
  )
  return tip ? <Tooltip content={label}>{btn}</Tooltip> : btn
})
IconButton.displayName = 'IconButton'

/* ----------------------------------------------------------- Tooltip */
export function Tooltip({
  content,
  children,
  side = 'top',
}: {
  content: React.ReactNode
  children: React.ReactElement
  side?: 'top' | 'bottom' | 'left' | 'right'
}) {
  const container = usePortal()
  return (
    <TT.Root delayDuration={350}>
      <TT.Trigger asChild>{children}</TT.Trigger>
      <TT.Portal container={container}>
        <TT.Content
          side={side}
          sideOffset={6}
          className="anim-pop z-[80] rounded-md bg-fg px-2 py-1 text-[0.7188rem] font-medium text-bg shadow-pop"
        >
          {content}
        </TT.Content>
      </TT.Portal>
    </TT.Root>
  )
}
export const TooltipProvider = TT.Provider

/* ------------------------------------------------------------ Switch */
export function Switch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
  label?: string
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full transition-colors duration-200',
        checked ? 'bg-accent' : 'bg-line-strong',
        disabled && 'opacity-40',
      )}
    >
      <span
        className={cn(
          'absolute left-[3px] size-4 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-200',
          checked && 'translate-x-4',
        )}
      />
    </button>
  )
}

/* --------------------------------------------------------- Segmented */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = 'sm',
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: React.ReactNode; icon?: React.ReactNode }[]
  size?: 'xs' | 'sm'
  className?: string
}) {
  return (
    <div role="radiogroup" className={cn('inline-flex rounded-ui bg-hover p-0.5', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex flex-1 items-center justify-center gap-1.5 rounded-[calc(var(--r)-2px)] font-medium transition-all duration-150',
            size === 'xs' ? 'h-6 px-2 text-[0.7188rem]' : 'h-7 px-3 text-[0.7812rem]',
            value === o.value ? 'bg-panel text-fg shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--line)]' : 'text-muted hover:text-fg',
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------- Badge */
export function Badge({
  children,
  color,
  className,
}: {
  children: React.ReactNode
  color?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex h-[19px] items-center gap-1 rounded-full px-1.5 text-[0.6562rem] font-semibold tracking-wide whitespace-nowrap',
        !color && 'bg-hover text-muted',
        className,
      )}
      style={color ? { color, background: `color-mix(in oklab, ${color} 13%, transparent)` } : undefined}
    >
      {children}
    </span>
  )
}

/* ------------------------------------------------------- Inputs */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...p }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-ui border border-line-strong bg-panel px-3 text-sm text-fg placeholder:text-subtle',
        'outline-none transition-shadow focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-soft)]',
        className,
      )}
      {...p}
    />
  ),
)
Input.displayName = 'Input'

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...p }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'scroll-thin w-full resize-none rounded-ui border border-line-strong bg-panel px-3 py-2.5 text-sm leading-relaxed text-fg placeholder:text-subtle',
        'outline-none transition-shadow focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-soft)]',
        className,
      )}
      {...p}
    />
  ),
)
Textarea.displayName = 'Textarea'

export function Select<T extends string>({
  value,
  onChange,
  options,
  className,
  ariaLabel,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  className?: string
  ariaLabel?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-9 w-full appearance-none rounded-ui border border-line-strong bg-panel pr-8 pl-3 text-sm text-fg outline-none focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-soft)]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronRight className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 rotate-90 text-subtle" />
    </div>
  )
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-line-strong bg-panel px-1.5 font-mono text-[0.6562rem] font-medium text-muted shadow-[0_1px_0_var(--line-strong)]',
        className,
      )}
    >
      {children}
    </kbd>
  )
}

/* ------------------------------------------------------------ Avatar */
export function Avatar({
  name,
  src,
  color = '#6366f1',
  size = 28,
  className,
}: {
  name: string
  src?: string | null
  color?: string
  size?: number
  className?: string
}) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return src ? (
    <img src={src} alt={name} className={cn('shrink-0 rounded-full object-cover', className)} style={{ width: size, height: size }} />
  ) : (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white', className)}
      style={{ width: size, height: size, background: color, fontSize: size * 0.38 }}
    >
      {initials}
    </span>
  )
}

/* ------------------------------------------------------------- Modal */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  hideClose,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  title?: React.ReactNode
  description?: React.ReactNode
  children: React.ReactNode
  className?: string
  hideClose?: boolean
}) {
  const container = usePortal()
  return (
    <RD.Root open={open} onOpenChange={onOpenChange}>
      <RD.Portal container={container}>
        <RD.Overlay className="anim-fade-in fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px]" />
        <RD.Content
          aria-describedby={undefined}
          className={cn(
            'anim-pop fixed top-1/2 left-1/2 z-[61] max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2',
            'scroll-thin overflow-y-auto rounded-card border border-line bg-panel text-fg shadow-pop outline-none',
            className,
          )}
        >
          {title ? (
            <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-1">
              <div>
                <RD.Title className="font-display text-[1.0625rem] font-semibold tracking-tight">{title}</RD.Title>
                {description && <RD.Description className="mt-1 text-[0.8125rem] text-muted">{description}</RD.Description>}
              </div>
              {!hideClose && (
                <RD.Close asChild>
                  <IconButton label="Close" size="sm" tip={false} className="-mt-1 -mr-2">
                    <X />
                  </IconButton>
                </RD.Close>
              )}
            </div>
          ) : (
            <RD.Title className="sr-only">Dialog</RD.Title>
          )}
          {children}
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  )
}

/* -------------------------------------------------------------- Menu */
export const Menu = DM.Root
export const MenuTrigger = DM.Trigger
export function MenuContent({
  children,
  className,
  align = 'start',
  side = 'bottom',
}: {
  children: React.ReactNode
  className?: string
  align?: 'start' | 'end' | 'center'
  side?: 'top' | 'bottom' | 'left' | 'right'
}) {
  const container = usePortal()
  return (
    <DM.Portal container={container}>
      <DM.Content
        align={align}
        side={side}
        sideOffset={6}
        collisionPadding={8}
        className={cn(
          'anim-pop z-[70] min-w-[200px] rounded-card border border-line bg-elev p-1.5 text-fg shadow-pop outline-none',
          className,
        )}
      >
        {children}
      </DM.Content>
    </DM.Portal>
  )
}
export function MenuItem({
  children,
  icon,
  onSelect,
  danger,
  shortcut,
  checked,
}: {
  children: React.ReactNode
  icon?: React.ReactNode
  onSelect?: () => void
  danger?: boolean
  shortcut?: string
  checked?: boolean
}) {
  return (
    <DM.Item
      onSelect={onSelect}
      className={cn(
        'flex h-8 cursor-pointer items-center gap-2.5 rounded-[calc(var(--r)-2px)] px-2 text-[0.8125rem] outline-none select-none',
        'data-[highlighted]:bg-hover [&_svg]:size-4 [&_svg]:shrink-0',
        danger ? 'text-danger' : 'text-fg [&>svg]:text-muted',
      )}
    >
      {icon}
      <span className="flex-1 truncate">{children}</span>
      {shortcut && <span className="text-[0.6875rem] text-subtle">{shortcut}</span>}
      {checked && <Check className="text-accent" />}
    </DM.Item>
  )
}
export const MenuSeparator = () => <DM.Separator className="-mx-1.5 my-1.5 h-px bg-line" />
export const MenuLabel = ({ children }: { children: React.ReactNode }) => (
  <DM.Label className="px-2 pt-1.5 pb-1 text-[0.6875rem] font-medium text-subtle">{children}</DM.Label>
)
export function SubMenu({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  const container = usePortal()
  return (
    <DM.Sub>
      <DM.SubTrigger className="flex h-8 cursor-pointer items-center gap-2.5 rounded-[calc(var(--r)-2px)] px-2 text-[0.8125rem] outline-none select-none data-[highlighted]:bg-hover data-[state=open]:bg-hover [&_svg]:size-4 [&>svg]:text-muted">
        {icon}
        <span className="flex-1">{label}</span>
        <ChevronRight />
      </DM.SubTrigger>
      <DM.Portal container={container}>
        <DM.SubContent
          sideOffset={6}
          collisionPadding={8}
          className="anim-pop z-[71] min-w-[180px] rounded-card border border-line bg-elev p-1.5 text-fg shadow-pop"
        >
          {children}
        </DM.SubContent>
      </DM.Portal>
    </DM.Sub>
  )
}

/* ----------------------------------------------------------- Popover */
export const Popover = PO.Root
export const PopoverTrigger = PO.Trigger
export const PopoverAnchor = PO.Anchor
export function PopoverContent({
  children,
  className,
  align = 'start',
  side = 'bottom',
  sideOffset = 8,
}: {
  children: React.ReactNode
  className?: string
  align?: 'start' | 'end' | 'center'
  side?: 'top' | 'bottom'
  sideOffset?: number
}) {
  const container = usePortal()
  return (
    <PO.Portal container={container}>
      <PO.Content
        align={align}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={10}
        className={cn('anim-pop z-[70] rounded-card border border-line bg-elev text-fg shadow-pop outline-none', className)}
      >
        {children}
      </PO.Content>
    </PO.Portal>
  )
}

/* ------------------------------------------------------- Field helpers */
export function Row({
  title,
  desc,
  children,
  className,
}: {
  title: React.ReactNode
  desc?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8', className)}>
      <div className="min-w-0">
        <div className="text-[0.8438rem] font-medium text-fg">{title}</div>
        {desc && <div className="mt-0.5 text-[0.7812rem] leading-relaxed text-muted">{desc}</div>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  )
}

export function Slider({
  value,
  min,
  max,
  step,
  onChange,
  disabled,
  label,
}: {
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  disabled?: boolean
  label: string
}) {
  const p = ((value - min) / (max - min)) * 100
  return (
    <input
      type="range"
      aria-label={label}
      className="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      style={{ ['--p' as string]: `${p}%` }}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  )
}
