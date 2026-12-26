import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'

/**
 * Primitif interaksi ultra untuk halaman publik (Putaran 25).
 * Flat: hanya transform/border/opacity, tanpa gradient atau glow.
 */

/* ------------------------------- Tilt3DCard ------------------------------- */
/**
 * Kartu 3D interaktif: pointer menggerakkan rotateX/rotateY + sorotan tepi.
 * Hanya pointer halus (mouse); sentuh dan reduced-motion mendapat versi statis.
 */
export function Tilt3DCard({
  children,
  className = '',
  max = 8,
}: {
  children: ReactNode
  className?: string
  max?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(false)

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--t3-ry', `${(px * max * 2).toFixed(2)}deg`)
    el.style.setProperty('--t3-rx', `${(-py * max * 2).toFixed(2)}deg`)
    el.style.setProperty('--t3-x', `${((e.clientX - r.left) / r.width) * 100}%`)
    el.style.setProperty('--t3-y', `${((e.clientY - r.top) / r.height) * 100}%`)
  }

  const reset = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--t3-ry', '0deg')
    el.style.setProperty('--t3-rx', '0deg')
  }

  return (
    <div
      ref={ref}
      className={`tilt3d${active ? ' is-active' : ''} ${className}`}
      onPointerMove={onMove}
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => {
        setActive(false)
        reset()
      }}
    >
      {children}
    </div>
  )
}

/* ----------------------------- HoverMagnetText ---------------------------- */
/**
 * Teks interaktif: tiap kata sedikit naik & bergeser saat pointer mendekat,
 * kembali ke posisi semula saat keluar. Fragmen kata dipertahankan.
 */
export function HoverMagnetText({
  text,
  className = '',
  strength = 4,
}: {
  text: string
  className?: string
  strength?: number
}) {
  const words = text.split(' ')
  return (
    <span className={`hover-magnet-text ${className}`}>
      {words.map((word, i) => (
        <span
          key={`${word}-${i}`}
          className="hm-word"
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') return
            const el = e.currentTarget
            const r = el.getBoundingClientRect()
            el.style.setProperty('--hm-x', `${(((e.clientX - r.left) / r.width) - 0.5) * strength * 2}px`)
            el.style.setProperty('--hm-y', `${(((e.clientY - r.top) / r.height) - 0.5) * strength * 2}px`)
          }}
          onPointerLeave={(e) => {
            e.currentTarget.style.setProperty('--hm-x', '0px')
            e.currentTarget.style.setProperty('--hm-y', '0px')
          }}
        >
          {word}
          {i < words.length - 1 ? '\u00a0' : ''}
        </span>
      ))}
    </span>
  )
}
