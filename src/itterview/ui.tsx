import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'text' | 'danger' | 'dangerSoft'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-brand text-white enabled:hover:bg-brand-hover enabled:active:bg-brand-press disabled:bg-fill-strong disabled:text-sub',
  secondary: 'bg-fill text-body hover:bg-fill-strong',
  text: 'text-sub hover:bg-fill',
  danger: 'bg-warm text-white hover:bg-warm-hover',
  dangerSoft: 'bg-white text-warm hover:bg-warm-mark',
}

export function Button({ variant = 'primary', className = 'h-13.5 rounded-button px-5.5 text-[17px]', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`shrink-0 font-semibold whitespace-nowrap transition duration-[120ms] enabled:active:scale-98 ${VARIANT[variant]} ${className}`}
      {...props}
    />
  )
}

/** 백업 파일을 고르는 버튼. 같은 파일을 다시 골라도 동작합니다. */
export function useFilePicker(onPick: (file: File) => void) {
  const ref = useRef<HTMLInputElement>(null)
  const input = (
    <input
      ref={ref}
      type="file"
      accept="application/json,.json"
      hidden
      onChange={(e) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (file) onPick(file)
      }}
    />
  )
  return { input, open: () => ref.current?.click() }
}

function Icon({ children, className = 'size-5', width = 1.8 }: { children: ReactNode; className?: string; width?: number }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${className}`}>
      {children}
    </svg>
  )
}
export const SettingsIcon = () => (
  <Icon className="size-6" width={1.6}>
    <path d="M3.5 6.5h7M15 6.5h1.5M3.5 13.5H5M9.5 13.5h7" />
    <circle cx="12.7" cy="6.5" r="2.2" />
    <circle cx="7.3" cy="13.5" r="2.2" />
  </Icon>
)
export const CloseIcon = () => <Icon className="size-5.5" width={2}><path d="M5 5l10 10M15 5L5 15" /></Icon>
export const CheckIcon = () => <Icon className="size-4.5" width={2.5}><path d="M4.5 10.5l3.7 3.7L15.5 6.5" /></Icon>
export const TriangleIcon = () => <Icon className="size-4.5" width={2.2}><path d="M10 4.5l6 10.5H4z" /></Icon>

export function Notice({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div role="alert" className={`rounded-[18px] bg-warm-soft px-4 py-3.5 text-note ${className}`}>
      <strong className="font-bold text-warm">{title}</strong>
      <p>{children}</p>
    </div>
  )
}

export function Fold({ title, open, large = false, children }: { title: string; open?: boolean; large?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-[20px] bg-fill px-5">
      <summary className={`flex cursor-pointer items-center justify-between rounded-[20px] ${large ? 'min-h-15 text-base font-bold' : 'min-h-13 text-note font-semibold text-body'}`}>
        {title}
        <Icon className="size-5 text-sub transition-transform duration-200 group-open:rotate-180"><path d="M5 8l5 5 5-5" /></Icon>
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  )
}

export function OptionGroup<T extends string>(props: {
  legend: string
  options: readonly T[]
  value: T | undefined
  onChange: (v: T) => void
  suffix?: (v: T) => string
}) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-[17px] leading-6.5 font-bold">{props.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {props.options.map((o) => (
          <label
            key={o}
            className="relative flex h-12 cursor-pointer items-center rounded-full bg-fill px-4.5 text-base font-semibold text-body transition-colors duration-[120ms] hover:bg-fill-strong has-checked:bg-brand has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
          >
            <input type="radio" name={name} value={o} checked={props.value === o} onChange={() => props.onChange(o)} className="sr-only" />
            {o}
            {props.suffix?.(o)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** 기본 <dialog>를 써서 포커스 가두기, Esc 닫기, 포커스 되돌리기를 브라우저에 맡깁니다. */
export function Modal({ open, onClose, label, className = '', children }: { open: boolean; onClose: () => void; label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className={`bg-white text-ink backdrop:bg-ink/50 ${className}`}
    >
      {open && children}
    </dialog>
  )
}
