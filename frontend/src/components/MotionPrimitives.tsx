import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useReducedMotion, useScroll, useSpring } from 'framer-motion'
import type { Variants } from 'framer-motion'

const EASE = [0.2, 0.6, 0.25, 1] as const

/* ------------------------- PillTabs (shared) ---------------------------- */
/**
 * Tab pill dengan indikator `layoutId` bersama.
 * `layoutGroup` memisahkan animasi antar instance (mis. katalog vs detail).
 */
export function PillTabs<T extends string | null>({
  items,
  value,
  onChange,
  label,
  layoutGroup = 'pill',
  size = 'md',
  withPanels = false,
}: {
  items: { id: T; label: ReactNode; count?: number }[]
  value: T
  onChange: (id: T) => void
  label: string
  layoutGroup?: string
  size?: 'md' | 'sm'
  /** Sambungkan tombol ke panel via `id`/`aria-controls` (tab detail layanan). */
  withPanels?: boolean
}) {
  const reduce = useReducedMotion()
  return (
    <div
      className={`pill-tabs${size === 'sm' ? ' pill-tabs-sm' : ''}`}
      role="tablist"
      aria-label={label}
    >
      {items.map((item) => {
        const active = value === item.id
        return (
          <button
            key={item.id ?? 'all'}
            type="button"
            role="tab"
            {...(withPanels
              ? { id: `tab-${item.id}`, 'aria-controls': `panel-${item.id}` }
              : {})}
            aria-selected={active}
            className="pill-tab"
            onClick={() => onChange(item.id)}
          >
            {active && !reduce ? (
              <motion.span
                layoutId={`${layoutGroup}-pill`}
                className="pill-tab-bg"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            ) : null}
            <span className="pill-tab-label">
              {item.label}
              {typeof item.count === 'number' ? (
                <span className="pill-tab-count">{item.count}</span>
              ) : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}


/* ------------------------- PageTransition ------------------------- */
export function PageTransition({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion()
  if (reduce) return <>{children}</>
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

/* --------------------------- RouteTransition ----------------------------- */
/**
 * Transisi antar-rute: instan tanpa animasi pembungkus.
 * Sebelumnya micro-fade 120ms; dibuang karena keyed motion wrapper memaksa
 * subtree rute di-mount ulang dan menambah kerja di setiap klik.
 */
export function RouteTransition({ children }: { children: ReactNode }) {
  return <>{children}</>
}

/* --------------------------- RevealSection ------------------------------- */
export function RevealSection({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.45, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  )
}

/* ----------------------------- StaggerGrid ------------------------------- */
const gridVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
}

export function StaggerGrid({
  children,
  className,
  amount = 0.2,
}: {
  children: ReactNode
  className?: string
  /** porsi elemen yang harus terlihat sebelum animasi mulai */
  amount?: number
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      variants={gridVariants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 16 },
        show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  )
}

/* ---------------------------- InteractiveCard ---------------------------- */
export function InteractiveCard({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.995 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
    >
      {children}
    </motion.div>
  )
}

/* ------------------------------ TabPill ---------------------------------- */
/** Indikator pill bersama antar-tab; pakai `layoutId` unik per grup tab. */
export function TabPill({ layoutId }: { layoutId: string }) {
  const reduce = useReducedMotion()
  if (reduce) return <span className="pill-tab-bg" aria-hidden="true" />
  return (
    <motion.span
      layoutId={layoutId}
      className="pill-tab-bg"
      aria-hidden="true"
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
    />
  )
}

/* ---------------------------- MaskReveal -------------------------------- */
/**
 * Reveal "tirai": teks/elemen masuk dari balik mask (clip-path) alih-alih fade.
 * Dipakai untuk judul & kartu editorial supaya masuk terasa tajam, bukan pudar.
 */
export function MaskReveal({
  children,
  className,
  delay = 0,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  delay?: number
  as?: 'div' | 'li'
}) {
  const reduce = useReducedMotion()
  const Comp = as === 'li' ? motion.li : motion.div
  if (reduce) {
    return as === 'li' ? <li className={className}>{children}</li> : <div className={className}>{children}</div>
  }
  return (
    <Comp
      className={className}
      initial={{ clipPath: 'inset(0 0 102% 0)', y: 14, opacity: 0 }}
      whileInView={{ clipPath: 'inset(0 0 -2% 0)', y: 0, opacity: 1 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.62, ease: EASE, delay }}
    >
      {children}
    </Comp>
  )
}

/* ------------------------------ TiltCard --------------------------------- */
/** Kartu 3D tilt halus mengikuti kursor. Tanpa glow; hanya bayangan tipis. */
export function TiltCard({
  children,
  className = '',
  max = 6,
  disabled,
}: {
  children: ReactNode
  className?: string
  /** derajat kemiringan maksimum */
  max?: number
  disabled?: boolean
}) {
  const reduce = useReducedMotion()
  const [t, setT] = useState({ rx: 0, ry: 0 })
  const [hover, setHover] = useState(false)

  if (reduce || disabled) return <div className={className}>{children}</div>

  return (
    <div
      className={`tilt${hover ? ' is-hover' : ''} ${className}`}
      style={{
        transform: `perspective(1000px) rotateX(${t.rx}deg) rotateY(${t.ry}deg)`,
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const rect = e.currentTarget.getBoundingClientRect()
        const px = (e.clientX - rect.left) / rect.width
        const py = (e.clientY - rect.top) / rect.height
        setT({ rx: (0.5 - py) * max * 2, ry: (px - 0.5) * max * 2 })
      }}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => {
        setHover(false)
        setT({ rx: 0, ry: 0 })
      }}
    >
      {children}
    </div>
  )
}

/* ---------------------------- MagneticButton ------------------------------ */
/**
 * CTA magnetik: elemen bergeser sedikit ke arah kursor lalu kembali.
 * Hanya untuk pointer halus (mouse) — sentuh diabaikan.
 */
export function Magnetic({
  children,
  className = '',
  strength = 8,
}: {
  children: ReactNode
  className?: string
  strength?: number
}) {
  const reduce = useReducedMotion()
  const [pos, setPos] = useState({ x: 0, y: 0 })

  if (reduce) return <div className={`magnetic ${className}`}>{children}</div>

  return (
    <div
      className={`magnetic ${className}`}
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const rect = e.currentTarget.getBoundingClientRect()
        setPos({
          x: ((e.clientX - rect.left) / rect.width - 0.5) * strength * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * strength * 2,
        })
      }}
      onPointerLeave={() => setPos({ x: 0, y: 0 })}
    >
      {children}
    </div>
  )
}

/* --------------------------- ProgressBar --------------------------------- */
/** Bar progres scroll solid, menempel di atas/bawah navbar. */
export function ScrollProgress() {
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const width = useSpring(scrollYProgress, { stiffness: 260, damping: 40, mass: 0.3 })
  return (
    <motion.div
      className="scroll-progress"
      aria-hidden="true"
      style={{ scaleX: reduce ? 0 : width }}
    />
  )
}

/* ---------------------------- AnimatedCounter ---------------------------- */
export function AnimatedCounter({
  value,
  suffix = '',
  prefix = '',
  className,
  duration = 1.1,
}: {
  value: number
  suffix?: string
  prefix?: string
  className?: string
  duration?: number
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const [shown, setShown] = useState(reduce ? value : 0)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (reduce || !inView || done) return
    const controls = animate(0, value, {
      duration,
      ease: EASE,
      onUpdate: (v) => setShown(Math.round(v)),
      onComplete: () => setDone(true),
    })
    return () => controls.stop()
  }, [inView, reduce, value, duration, done])

  /* Fallback: bila elemen terlewat (scroll cepat) animasi tak pernah jalan,
     jadi tampilkan nilai final agar angka tidak tertinggal di 0. */
  useEffect(() => {
    if (reduce || inView || done) return
    const timer = window.setTimeout(() => setShown(value), 1800)
    return () => window.clearTimeout(timer)
  }, [reduce, inView, done, value])

  return (
    <span ref={ref} className={className}>
      {prefix}
      {shown.toLocaleString('id-ID')}
      {suffix}
    </span>
  )
}
