import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'

/* ==========================================================================
   Komponen React Bits yang diadaptasi untuk SapaHukum (flat, tanpa glow).
   Sumber konsep: reactbits.dev (profile-card, reflective-card, drift-wall,
   accordion-gallery). Kode ditulis ulang menyesuaikan token warna proyek.
   ========================================================================== */

/* ------------------------------ DriftWall -------------------------------- */
export interface DriftWallItem {
  image: string
  title?: string
}

/**
 * Dinding gambar yang bergeser pelan vertikal dengan kemiringan 3D ringan.
 * Ringan: transform CSS per kolom, tanpa WebGL; hormati reduced-motion.
 */
export function DriftWall({
  items,
  columns = 4,
  speed = 28,
  className = '',
  dim = 0.4,
}: {
  items: DriftWallItem[]
  columns?: number
  /** detik per putaran penuh satu kolom */
  speed?: number
  className?: string
  /** 0..1 opasitas tirai warna agar teks tetap terbaca */
  dim?: number
}) {
  const reduce = useReducedMotion()
  const cols = useMemo(() => {
    const out: DriftWallItem[][] = Array.from({ length: columns }, () => [])
    items.forEach((item, i) => out[i % columns].push(item))
    return out.map((col) => (col.length ? col : items))
  }, [items, columns])

  return (
    <div
      className={`drift-wall${className ? ` ${className}` : ''}`}
      aria-hidden="true"
      style={{ '--dw-speed': `${speed}s`, '--dw-dim': dim } as CSSProperties}
    >
      {cols.map((col, c) => (
        <div className="drift-wall__col" key={c}>
          <div
            className={`drift-wall__track${reduce ? ' is-static' : ''}`}
            style={{
              animationDuration: `${speed * (0.85 + ((c * 0.37) % 0.6))}s`,
              animationDirection: c % 2 ? 'reverse' : 'normal',
            }}
          >
            {[...col, ...col].map((item, i) => (
              <span className="drift-wall__tile" key={`${item.image}-${i}`}>
                <img src={item.image} alt="" loading="lazy" decoding="async" />
              </span>
            ))}
          </div>
        </div>
      ))}
      <span className="drift-wall__veil" />
    </div>
  )
}

/* ----------------------------- ProfileCard ------------------------------- */
/**
 * Kartu tim gabungan profile-card + reflective-card: foto, identitas, status,
 * dan kilap tipis mengikuti kursor (flat: hanya tint satu lapis, tanpa neon).
 */
export function ProfileCard({
  name,
  title,
  initials,
  photo,
  status,
  statusTone = 'ok',
  meta,
  children,
  className = '',
}: {
  name: string
  title: string
  initials: string
  photo?: string
  status: string
  statusTone?: 'ok' | 'warn' | 'off'
  meta?: string
  children?: React.ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const [imgFailed, setImgFailed] = useState(false)
  const [pos, setPos] = useState({ x: 50, y: 30, on: false })

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType === 'touch') return
    const rect = e.currentTarget.getBoundingClientRect()
    setPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      on: true,
    })
  }

  return (
    <div
      ref={ref}
      className={`profile-card${pos.on ? ' is-active' : ''} ${className}`}
      style={{ '--pc-x': `${pos.x}%`, '--pc-y': `${pos.y}%` } as CSSProperties}
      onPointerMove={move}
      onPointerLeave={() => setPos((p) => ({ ...p, on: false }))}
    >
      <div className="profile-card__tile">
        {photo && !imgFailed ? (
          <img
            className="profile-card__photo"
            src={photo}
            alt={`Foto ${name}`}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="profile-card__initials" aria-label={`Avatar ${name}`}>
            {initials}
          </span>
        )}
        <span className="profile-card__sheen" />
        <span className={`profile-card__status is-${statusTone}`}>{status}</span>
      </div>
      <div className="profile-card__body">
        <h4>{name}</h4>
        <span className="profile-card__role">{title}</span>
        {meta ? <span className="profile-card__meta">{meta}</span> : null}
        {children}
      </div>
    </div>
  )
}

/* -------------------------------- PillNav -------------------------------- */
export interface PillNavItem {
  label: string
  to: string
  end?: boolean
  icon?: ReactNode
  onPrefetch?: () => void
}

/**
 * Adaptasi reactbits.dev pill-nav: satu pil penanda yang meluncur ke item
 * hover/aktif. Flat tanpa glow; di layar sempit item di-scroll horizontal,
 * bukan melipat jadi menu, sehingga tetap satu baris.
 */
export function PillNav({
  items,
  ariaLabel = 'Navigasi utama',
  className = '',
}: {
  items: PillNavItem[]
  ariaLabel?: string
  className?: string
}) {
  const reduce = useReducedMotion()
  const { pathname } = useLocation()
  const listRef = useRef<HTMLUListElement>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null)

  const active = useMemo(
    () =>
      items.find((item) =>
        item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`),
      )?.to ?? null,
    [items, pathname],
  )
  const target = hovered ?? active

  useEffect(() => {
    const list = listRef.current
    if (!list || !target) {
      setIndicator(null)
      return
    }
    const el = list.querySelector<HTMLElement>(`[data-pill="${CSS.escape(target)}"]`)
    if (!el) return
    setIndicator({ left: el.offsetLeft, width: el.offsetWidth })
  }, [target, items])

  return (
    <nav className={`pill-nav ${className}`.trim()} aria-label={ariaLabel}>
      <ul
        ref={listRef}
        className="pill-nav-list"
        onPointerLeave={() => setHovered(null)}
      >
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              data-pill={item.to}
              className={`pill-nav-link${target === item.to ? ' is-target' : ''}`}
              onMouseEnter={() => {
                setHovered(item.to)
                item.onPrefetch?.()
              }}
              onFocus={() => setHovered(item.to)}
              onBlur={() => setHovered(null)}
              onPointerDown={() => setHovered(null)}
            >
              {() => (
                <>
                  {item.icon ? <span className="pill-nav-icon">{item.icon}</span> : null}
                  <span className="pill-nav-label">{item.label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
        {indicator ? (
          <span
            className={`pill-nav-indicator${reduce ? ' is-static' : ''}`}
            aria-hidden="true"
            style={
              {
                '--pill-x': `${indicator.left}px`,
                '--pill-w': `${indicator.width}px`,
              } as CSSProperties
            }
          />
        ) : null}
      </ul>
    </nav>
  )
}

/* --------------------------- AccordionGallery ---------------------------- */
export interface GalleryItem {
  image: string
  label: string
  caption?: string
}

/**
 * Galeri akordeon horizontal: panel melebar saat hover/fokus/klik.
 * Di layar sempit otomatis menjadi daftar vertikal (tanpa overflow).
 */
export function AccordionGallery({
  items,
  defaultIndex = 1,
  className = '',
}: {
  items: GalleryItem[]
  defaultIndex?: number
  className?: string
}) {
  const reduce = useReducedMotion()
  const [active, setActive] = useState(defaultIndex)

  return (
    <div
      className={`accordion-gallery${className ? ` ${className}` : ''}`}
      role="list"
      onPointerLeave={reduce ? undefined : () => setActive(defaultIndex)}
    >
      {items.map((item, i) => {
        const isActive = i === active
        return (
          <button
            key={item.label}
            type="button"
            role="listitem"
            className={`ag-panel${isActive ? ' is-active' : ''}`}
            aria-expanded={isActive}
            onClick={() => setActive(i)}
            onPointerEnter={() => !reduce && setActive(i)}
            onFocus={() => setActive(i)}
          >
            <img src={item.image} alt={item.label} loading="lazy" decoding="async" />
            <span className="ag-panel__scrim" aria-hidden="true" />
            <span className="ag-panel__label">
              <strong>{item.label}</strong>
              {item.caption ? <em>{item.caption}</em> : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}
