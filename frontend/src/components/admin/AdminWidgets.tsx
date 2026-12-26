/**
 * Komponen bersama Putaran 17: Sparkline, BarChart flat, KPI strip, Drawer.
 * Semua SVG murni, tanpa library chart, tanpa gradient.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'

/* ------------------------------- Sparkline -------------------------------- */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const points = useMemo(() => {
    if (!values.length) return ''
    const max = Math.max(1, ...values)
    const w = 100
    const h = 32
    return values
      .map((v, i) => {
        const x = values.length === 1 ? w / 2 : (i / (values.length - 1)) * w
        const y = h - (v / max) * (h - 4) - 2
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
  }, [values])
  return (
    <svg className="sparkline" viewBox="0 0 100 32" preserveAspectRatio="none" role="img" aria-label={label}>
      {points ? <polyline points={points} /> : null}
    </svg>
  )
}

/* ------------------------------- Bar chart -------------------------------- */
export interface BarDatum {
  label: string
  value: number
}

/**
 * Bar chart SVG flat dengan hover tooltip presisi (mengikuti posisi bar).
 * `alt` mewarnai seri kedua (bordo) untuk data fallback/error.
 */
export function BarChart({
  data,
  alt = [],
  label,
  height = 140,
  unit = '',
}: {
  data: BarDatum[]
  alt?: BarDatum[]
  label: string
  height?: number
  unit?: string
}) {
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const max = Math.max(1, ...data.map((d) => d.value), ...alt.map((d) => d.value))
  const W = 320
  const H = height
  const padB = 18
  const padT = 8
  const n = Math.max(1, data.length)
  const slot = W / n
  const barW = Math.max(3, Math.min(22, slot * 0.5))

  const y = (v: number) => padT + (1 - v / max) * (H - padT - padB)

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <svg
        className="chart-svg"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={label}
        onMouseLeave={() => setHover(null)}
      >
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} className="grid" x1={0} x2={W} y1={y(max * g)} y2={y(max * g)} />
        ))}
        {data.map((d, i) => {
          const x = i * slot + slot / 2
          const altV = alt[i]?.value ?? 0
          return (
            <g key={d.label}>
              <rect
                className="bar"
                x={x - barW / 2}
                y={y(d.value)}
                width={barW}
                height={Math.max(0, H - padB - y(d.value))}
                onMouseEnter={() => setHover({ i, x, y: y(d.value) })}
                onFocus={() => setHover({ i, x, y: y(d.value) })}
                tabIndex={0}
                aria-label={`${d.label}: ${d.value}${unit}`}
              />
              {altV ? (
                <rect
                  className="bar-alt"
                  x={x - barW / 2}
                  y={y(altV)}
                  width={Math.max(2, barW * 0.35)}
                  height={Math.max(0, H - padB - y(altV))}
                  onMouseEnter={() => setHover({ i, x, y: y(altV) })}
                  aria-hidden="true"
                />
              ) : null}
              {i % Math.ceil(n / 7) === 0 ? (
                <text x={x} y={H - 4} textAnchor="middle">
                  {d.label}
                </text>
              ) : null}
            </g>
          )
        })}
      </svg>
      {hover && data[hover.i] ? (
        <span
          className="chart-tooltip"
          style={{
            left: `${(hover.x / W) * 100}%`,
            top: `${(hover.y / H) * 100}%`,
          }}
        >
          {data[hover.i].label}: {data[hover.i].value}
          {unit}
          {alt[hover.i] ? ` · alt ${alt[hover.i].value}${unit}` : ''}
        </span>
      ) : null}
    </div>
  )
}

/* -------------------------------- KPI strip ------------------------------- */
export function KpiStrip({
  cells,
  collapsed,
}: {
  cells: { label: string; value: string; hint?: string }[]
  collapsed: boolean
}) {
  return (
    <div className={`kpi-strip${collapsed ? ' is-collapsed' : ''}`}>
      {cells.map((c) => (
        <div className="kpi-cell" key={c.label}>
          <span className="kpi-cell-label">{c.label}</span>
          <div className="kpi-cell-value">{c.value}</div>
          {c.hint ? <div className="kpi-cell-hint">{c.hint}</div> : null}
        </div>
      ))}
    </div>
  )
}

/* -------------------------------- Collapse -------------------------------- */
export function Collapsible({
  title,
  children,
  defaultOpen = true,
  action,
}: {
  title: string
  children: ReactNode
  defaultOpen?: boolean
  action?: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="chart-block">
      <header>
        <h3>{title}</h3>
        <div className="cluster">
          {action}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Ringkas' : 'Buka'}
          </button>
        </div>
      </header>
      {open ? children : null}
    </section>
  )
}

/* --------------------------------- Drawer --------------------------------- */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  /* Ref agar effect fokus tidak bergantung pada identitas onClose (arrow inline
     dari pemanggil → effect ulang tiap render → fokus direbut balik ke tombol
     tutup sehingga input tidak bisa diketik). */
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('input, select, textarea, button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus()
    }
  }, [open])

  if (!open) return null
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="drawer-head">
          <h3>{title}</h3>
          <button type="button" className="btn-icon" aria-label="Tutup panel" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
        {footer ? <div className="drawer-foot">{footer}</div> : null}
      </aside>
    </>
  )
}
