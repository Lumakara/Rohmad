import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronRight, Info, SearchX, TriangleAlert, X } from 'lucide-react'
import type { BadgeTone } from '../lib/status'

/* ------------------------------ Badge ------------------------------------ */
export function Badge({
  tone = 'off',
  children,
  plain,
}: {
  tone?: BadgeTone
  children: ReactNode
  plain?: boolean
}) {
  return (
    <span className={`badge badge-${tone}${plain ? ' badge-plain' : ''}`}>
      {children}
    </span>
  )
}

/* ------------------------------ Alert ------------------------------------ */
type AlertTone = 'info' | 'warn' | 'success' | 'danger' | 'neutral'

const alertIcon: Record<AlertTone, typeof Info> = {
  info: Info,
  warn: TriangleAlert,
  success: Check,
  danger: TriangleAlert,
  neutral: Info,
}

export function Alert({
  tone = 'neutral',
  title,
  children,
}: {
  tone?: AlertTone
  title?: string
  children: ReactNode
}) {
  return (
    <div
      className={tone === 'neutral' ? 'alert' : `alert alert-${tone}`}
      role={tone === 'danger' ? 'alert' : 'note'}
    >
      {(() => {
        const Icon = alertIcon[tone]
        return (
          <span className="alert-mark" aria-hidden="true">
            <Icon size={16} />
          </span>
        )
      })()}
      <div>
        {title ? <strong>{title}</strong> : null}
        {children}
      </div>
    </div>
  )
}

/* --------------------------- Section head -------------------------------- */
export function SectionHead({
  eyebrow,
  title,
  children,
  id,
}: {
  eyebrow?: string
  title: string
  children?: ReactNode
  id?: string
}) {
  return (
    <div className="section-head">
      {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
      <h2 className="section-title" id={id} style={{ marginTop: '0.75rem' }}>
        {title}
      </h2>
      {children}
    </div>
  )
}

/* --------------------------- Field --------------------------------------- */
export function Field({
  id,
  label,
  hint,
  error,
  required,
  optional,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  required?: boolean
  optional?: boolean
  children: ReactNode
}) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
        {required ? (
          <span className="req" aria-hidden="true">
            *
          </span>
        ) : null}
        {optional ? (
          <span className="visually-hidden"> (opsional)</span>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <span className="field-hint" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span className="field-error" id={`${id}-error`} role="alert">
          <TriangleAlert size={13} aria-hidden="true" />
          {error}
        </span>
      ) : null}
    </div>
  )
}

/* --------------------------- Empty state -------------------------------- */
export function EmptyState({
  title = 'Belum ada hasil',
  body = 'Coba kata kunci lain atau ubah filter yang dipilih.',
  action,
}: {
  title?: string
  body?: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <div className="empty-mark" aria-hidden="true">
        <SearchX size={22} />
      </div>
      <h3>{title}</h3>
      <p>{body}</p>
      {action ? <div style={{ marginTop: 'var(--s-5)' }}>{action}</div> : null}
    </div>
  )
}

/* --------------------------- Skeleton ----------------------------------- */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="skeleton" aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <span key={i} className="skeleton-line" style={{ width: `${92 - i * 14}%` }} />
      ))}
    </div>
  )
}

/* --------------------------- Breadcrumb --------------------------------- */
export function Breadcrumb({
  items,
}: {
  items: { label: string; to?: string }[]
}) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumb">
      <ol>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`}>
            {item.to ? <Link to={item.to}>{item.label}</Link> : <span>{item.label}</span>}
            {i < items.length - 1 ? (
              <ChevronRight className="crumb-sep" size={13} aria-hidden="true" />
            ) : null}
          </li>
        ))}
      </ol>
    </nav>
  )
}

/* --------------------------- Card header -------------------------------- */
export function CardHead({
  title,
  desc,
  action,
}: {
  title: string
  desc?: string
  action?: ReactNode
}) {
  return (
    <div className="card-head">
      <div>
        <h3>{title}</h3>
        {desc ? <p>{desc}</p> : null}
      </div>
      {action}
    </div>
  )
}

/* ------------------------------- Modal ---------------------------------- */
export function Modal({
  open,
  onClose,
  title,
  desc,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  desc?: string
  children: ReactNode
  footer?: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const panel = panelRef.current
    panel?.querySelector<HTMLElement>('button, [href], input, select, textarea')?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== 'Tab' || !panel) return
      const items = panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
      )
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-root">
      <div className="modal-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        ref={panelRef}
      >
        <div className="modal-head">
          <div>
            <h2 id="modal-title">{title}</h2>
            {desc ? <p>{desc}</p> : null}
          </div>
          <button type="button" className="btn-icon" aria-label="Tutup dialog" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  )
}

/* ------------------------------- Tabs ----------------------------------- */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: { id: T; label: string; count?: number }[]
  value: T
  onChange: (id: T) => void
  label: string
}) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          id={`tab-${item.id}`}
          aria-selected={value === item.id}
          aria-controls={`panel-${item.id}`}
          className="tab"
          onClick={() => onChange(item.id)}
        >
          {item.label}
          {typeof item.count === 'number' ? <span className="tab-count">{item.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

/* --------------------------- Detail list -------------------------------- */
export function DetailList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="detail-list">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
