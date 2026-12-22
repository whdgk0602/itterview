import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'dangerOutline'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-pine text-paper font-bold enabled:hover:bg-pine-hover enabled:active:bg-pine-press disabled:bg-disabled disabled:text-sub',
  secondary: 'border-[1.5px] border-pine bg-paper text-pine font-semibold enabled:hover:bg-pale enabled:active:bg-mint disabled:border-line disabled:text-sub',
  danger: 'bg-caution text-paper font-bold hover:bg-caution-hover active:bg-caution-press',
  dangerOutline: 'border-[1.5px] border-caution bg-paper text-caution font-semibold hover:bg-caution-bg',
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`h-13 rounded-sheet px-4 text-base whitespace-nowrap transition-colors duration-[120ms] ease-linear ${VARIANT[variant]} ${className}`}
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

const stroke = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export const SettingsIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" strokeWidth="1.8" {...stroke}>
    <path d="M3 7h8M17 7h2M3 15h2M11 15h8" />
    <circle cx="14" cy="7" r="2.6" />
    <circle cx="8" cy="15" r="2.6" />
  </svg>
)
export const CloseIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" strokeWidth="2" {...stroke}>
    <path d="M5 5l12 12M17 5L5 17" />
  </svg>
)
export const CheckIcon = ({ className = '' }) => (
  <svg width="18" height="18" viewBox="0 0 18 18" strokeWidth="2.4" className={`shrink-0 ${className}`} {...stroke}>
    <path d="M3.5 9.5l3.7 3.7L14.5 5" />
  </svg>
)
const ChevronIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" strokeWidth="2" className="transition-transform duration-200 ease-out group-open:rotate-180" {...stroke}>
    <path d="M4 7l5 5 5-5" />
  </svg>
)
const WarnIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" strokeWidth="2" className="shrink-0 text-caution" {...stroke}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 7v6M12 16.8v.2" />
  </svg>
)

/** 불러오는 중과 채점 중에 쓰는 물결선. 색은 className의 text-* 로 정합니다. */
export const PenLine = ({ className = 'text-pen' }) => (
  <svg width="150" height="14" viewBox="0 0 150 14" stroke="currentColor" strokeWidth="3" className={className} aria-hidden>
    <path pathLength={1} className="pen-stroke animate-pen" d="M3 8C14 2 20 12 31 7S50 3 60 8S80 12 91 6S112 3 122 8S138 11 147 6" />
  </svg>
)

export function Notice({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`flex gap-3 rounded-sheet bg-caution-bg p-4 text-[15px] leading-6 ${className}`}>
      <WarnIcon />
      <div className="flex min-w-0 flex-col gap-1">
        {title && <strong className="text-base leading-6 font-bold">{title}</strong>}
        {children}
      </div>
    </div>
  )
}

export function Fold({ title, open, children, className = '' }: { title: string; open?: boolean; children: ReactNode; className?: string }) {
  return (
    <details open={open} className={`group border-t border-line ${className}`}>
      <summary className="flex min-h-13 cursor-pointer items-center justify-between text-label font-bold text-pine">
        {title}
        <ChevronIcon />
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
  columns?: 2 | 3
}) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2.5 text-[17px] leading-[26px] font-bold">{props.legend}</legend>
      <div className={`grid grid-cols-2 gap-2 ${props.columns === 3 ? 'lg:grid-cols-3' : ''}`}>
        {props.options.map((o) => (
          <label
            key={o}
            className="relative flex min-h-13 cursor-pointer items-center justify-between gap-1.5 rounded-sheet border-[1.5px] border-pine bg-paper px-3 text-base leading-5 font-semibold hover:bg-pale has-checked:bg-pine has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
          >
            <input type="radio" name={name} value={o} checked={props.value === o} onChange={() => props.onChange(o)} className="peer sr-only" />
            {o}
            {props.suffix?.(o)}
            <CheckIcon className="invisible peer-checked:visible" />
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
    <dialog ref={ref} aria-label={label} onClose={onClose} className={`text-ink backdrop:bg-ink/60 ${className}`}>
      {open && children}
    </dialog>
  )
}
