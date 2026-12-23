import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'

/**
 * Kumpulan primitif animasi bergaya React Bits (reactbits.dev), ditulis ulang
 * lokal agar ringan dan tanpa dependensi tambahan. Semua hormati
 * `prefers-reduced-motion` dan disederhanakan pada layar sentuh.
 */

const EASE = [0.2, 0.6, 0.25, 1] as const

const coarsePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

/* ------------------------------- SplitText ------------------------------- */
/** Judul masuk kata demi kata (stagger), bukan fade seluruh blok. */
export function SplitText({
  text,
  className,
  delay = 0,
  as = 'span',
}: {
  text: string
  className?: string
  delay?: number
  as?: 'span' | 'h1' | 'h2' | 'h3'
}) {
  const reduce = useReducedMotion()
  const Comp = as
  const words = useMemo(() => text.split(' '), [text])
  if (reduce) return <Comp className={className}>{text}</Comp>
  return (
    <Comp className={className} aria-label={text}>
      {words.map((word, i) => (
        <span className="split-word" aria-hidden="true" key={`${word}-${i}`}>
          <motion.span
            initial={{ y: '110%', opacity: 0 }}
            whileInView={{ y: '0%', opacity: 1 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.55, ease: EASE, delay: delay + i * 0.045 }}
          >
            {word}
          </motion.span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </Comp>
  )
}

/* -------------------------------- BlurText ------------------------------- */
/** Teks masuk kata demi kata saat masuk viewport (nama lama dipertahankan). */
export function BlurText({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const words = useMemo(() => text.split(' '), [text])
  if (reduce) return <span className={className}>{text}</span>
  return (
    <motion.span
      ref={ref}
      className={className}
      aria-label={text}
      initial="hidden"
      animate={inView ? 'show' : 'hidden'}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.045 } } }}
    >
      {words.map((word, i) => (
        <span className="split-word" aria-hidden="true" key={`${word}-${i}`}>
          <motion.span
            variants={{
              hidden: { y: '110%', opacity: 0 },
              show: { y: '0%', opacity: 1, transition: { duration: 0.55, ease: EASE } },
            }}
          >
            {word}
          </motion.span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </motion.span>
  )
}

/* ----------------------------- DecryptedText ----------------------------- */
/** Teks "mendekripsi" dari karakter acak menjadi teks final. */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@$0123456789'

export function DecryptedText({
  text,
  className,
  speed = 32,
}: {
  text: string
  className?: string
  speed?: number
}) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState('')

  useEffect(() => {
    if (reduce) return
    let frame = 0
    const id = window.setInterval(() => {
      frame += 1
      const revealed = Math.min(text.length, Math.floor(frame / 2))
      const scrambled = text
        .split('')
        .map((ch, i) => {
          if (i < revealed || ch === ' ') return ch
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
        })
        .join('')
      setShown(scrambled)
      if (revealed >= text.length) window.clearInterval(id)
    }, speed)
    return () => window.clearInterval(id)
  }, [text, speed, reduce])

  return (
    <span className={className} aria-label={text}>
      {reduce ? text : shown || '\u00a0'}
    </span>
  )
}

/* -------------------------------- CountUp -------------------------------- */
export function CountUp({
  to,
  suffix = '',
  prefix = '',
  className,
  duration = 1.2,
}: {
  to: number
  suffix?: string
  prefix?: string
  className?: string
  duration?: number
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const [n, setN] = useState(reduce ? to : 0)

  useEffect(() => {
    if (reduce || !inView) return
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / (duration * 1000))
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, reduce, to, duration])

  return (
    <span ref={ref} className={className}>
      {prefix}
      {n.toLocaleString('id-ID')}
      {suffix}
    </span>
  )
}

/* ------------------------------- ClickSpark ------------------------------ */
/** Percikan garis pendek saat klik — versi flat, tanpa glow. */
export function ClickSpark({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  const [sparks, setSparks] = useState<{ id: number; x: number; y: number }[]>([])
  const seq = useRef(0)

  if (reduce) return <div className={className}>{children}</div>

  return (
    <div
      className={className}
      style={{ position: 'relative' }}
      onPointerDown={(e) => {
        if (e.pointerType !== 'mouse') return
        const rect = e.currentTarget.getBoundingClientRect()
        const id = ++seq.current
        setSparks((prev) => [...prev.slice(-3), { id, x: e.clientX - rect.left, y: e.clientY - rect.top }])
        window.setTimeout(() => setSparks((prev) => prev.filter((s) => s.id !== id)), 480)
      }}
    >
      {children}
      {sparks.map((s) => (
        <span key={s.id} className="click-spark" style={{ left: s.x, top: s.y }} aria-hidden="true">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <span
              key={deg}
              className="click-spark-line"
              style={{ '--spark-rot': `${deg}deg` } as CSSProperties}
            />
          ))}
        </span>
      ))}
    </div>
  )
}

/* ------------------------------ SpotlightCard ---------------------------- */
/**
 * Kartu dengan sorotan tipis mengikuti kursor (border/tint bergeser).
 * Flat: hanya satu lapis warna sangat tipis, tanpa glow neon.
 */
export function SpotlightCard({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()
  const [pos, setPos] = useState({ x: 50, y: 50, on: false })

  return (
    <div
      className={`spotlight-card ${className}${pos.on ? ' is-lit' : ''}`}
      style={{ '--spot-x': `${pos.x}%`, '--spot-y': `${pos.y}%` } as CSSProperties}
      onPointerMove={(e) => {
        if (reduce || coarsePointer()) return
        const rect = e.currentTarget.getBoundingClientRect()
        setPos({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
          on: true,
        })
      }}
      onPointerLeave={() => setPos((p) => ({ ...p, on: false }))}
    >
      {children}
    </div>
  )
}

/* -------------------------------- DotGrid -------------------------------- */
/** Latar titik halus; digeser ringan oleh animasi CSS (flat, tanpa glow). */
export function DotGrid({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion()
  return (
    <div
      className={`dot-grid ${className}`}
      aria-hidden="true"
      style={reduce ? undefined : { animationDuration: '40s' }}
    />
  )
}

/* -------------------------------- Marquee -------------------------------- */
/**
 * Strip bergerak kanan → kiri, ukuran kecil. Dua salinan track agar loop mulus;
 * berhenti saat hover/fokus, statis saat reduced-motion.
 */
export function Marquee({
  items,
  className = '',
  speed = 30,
  reverse = false,
  pauseOnHover = true,
}: {
  items: ReactNode[]
  className?: string
  speed?: number
  reverse?: boolean
  pauseOnHover?: boolean
}) {
  const reduce = useReducedMotion()
  const track = [...items, ...items]
  return (
    <div
      className={`marquee-strip ${className}${pauseOnHover ? ' pause-on-hover' : ''}`}
      role="region"
      aria-label="Pengumuman bergulir"
    >
      <div
        className={`marquee-track${reduce ? ' is-static' : ''}${reverse ? ' is-reverse' : ''}`}
        style={{ animationDuration: `${speed}s` }}
        aria-hidden={reduce ? undefined : true}
      >
        {track.map((item, i) => (
          <span className="marquee-item" key={i}>
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

/* =========================================================================
   Ultra Motion Pack — variasi animasi teks (Putaran 12)
   Semua throttled otomatis di pointer: coarse / reduced-motion.
   ========================================================================= */

/** Typewriter: karakter muncul satu per satu. */
export function Typewriter({ text, className, speed = 24 }: { text: string; className?: string; speed?: number }) {
  const reduce = useReducedMotion()
  const staticMode = reduce || coarsePointer()
  const [shown, setShown] = useState(staticMode ? text.length : 0)
  useEffect(() => {
    if (staticMode) return
    let frame = 0
    const id = window.setInterval(() => {
      frame += 1
      setShown(Math.min(text.length, Math.floor(frame / speed)))
      if (shown >= text.length) window.clearInterval(id)
    }, 16)
    return () => window.clearInterval(id)
  }, [text, speed, staticMode, shown])
  return (
    <span className={className} aria-label={text}>
      {staticMode ? text : text.slice(0, shown) || '\u00a0'}
    </span>
  )
}

/** Tracking: spasi huruf melebar lalu menyusut. */
export function Tracking({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotion()
  if (reduce || coarsePointer()) return <span className={className} aria-label={text}>{text}</span>
  return (
    <span className={className} style={{ letterSpacing: '0.2em' }} aria-label={text}>
      {text.split('').join(' ')}
    </span>
  )
}

/** Letter wave: huruf naik-turun bertahap. */
export function LetterWave({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotion()
  if (reduce || coarsePointer()) return <span className={className} aria-label={text}>{text}</span>
  return (
    <span className={className} aria-label={text}>
      {text.split('').map((ch, i) => (
        <motion.span
          key={i}
          className="letter-wave-char"
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.06 }}
        >
          {ch === ' ' ? '\u00a0' : ch}
        </motion.span>
      ))}
    </span>
  )
}

/** Mask reveal: teks muncul di balik tirai vertikal. */
export function MaskRevealText({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotion()
  const staticMode = reduce || coarsePointer()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  if (staticMode) return <span ref={ref} className={className}>{text}</span>
  return (
    <motion.span
      ref={ref}
      className={className}
      initial={{ clipPath: 'inset(0 0 100% 0)' }}
      animate={inView ? { clipPath: 'inset(0 0 0 0)' } : { clipPath: 'inset(0 0 100% 0)' }}
      transition={{ duration: 0.6, ease: EASE }}
      viewport={{ once: true }}
    >
      {text}
    </motion.span>
  )
}

/** Blur in: teks kabur menjadi tajam saat masuk viewport. */
export function BlurIn({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotion()
  const staticMode = reduce || coarsePointer()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  if (staticMode) return <span ref={ref} className={className}>{text}</span>
  return (
    <motion.span
      ref={ref}
      className={className}
      initial={{ filter: 'blur(12px)', opacity: 0 }}
      animate={inView ? { filter: 'blur(0px)', opacity: 1 } : { filter: 'blur(12px)', opacity: 0 }}
      transition={{ duration: 0.7, ease: EASE }}
      viewport={{ once: true }}
    >
      {text}
    </motion.span>
  )
}

/** Counting: angka naik saat masuk viewport (alias CountUp ringan). */
export function Counting({ to, suffix = '', prefix = '', className }: { to: number; suffix?: string; prefix?: string; className?: string }) {
  const reduce = useReducedMotion()
  const staticMode = reduce || coarsePointer()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const [n, setN] = useState(staticMode ? to : 0)
  useEffect(() => {
    if (staticMode || !inView) return
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 900)
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, staticMode, to])
  return (
    <span ref={ref} className={className}>
      {prefix}{n.toLocaleString('id-ID')}{suffix}
    </span>
  )
}

/** Spring pop: elemen melempar ke skala normal saat muncul. */
export function SpringPop({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  const staticMode = reduce || coarsePointer()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  if (staticMode) return <span ref={ref} className={className}>{children}</span>
  return (
    <motion.span
      ref={ref}
      className={className}
      initial={{ scale: 0.6, opacity: 0 }}
      animate={inView ? { scale: 1, opacity: 1 } : { scale: 0.6, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 26 }}
      viewport={{ once: true }}
    >
      {children}
    </motion.span>
  )
}

/** Text morph: teks berganti melalui karakter acak. */
export function MorphText({ phrases, className, speed = 40 }: { phrases: string[]; className?: string; speed?: number }) {
  const reduce = useReducedMotion()
  const staticMode = reduce || coarsePointer()
  const [idx, setIdx] = useState(0)
  const [shown, setShown] = useState('')
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@$0123456789'
  useEffect(() => {
    if (staticMode || phrases.length === 0) return
    let frame = 0
    const id = window.setInterval(() => {
      frame += 1
      const current = phrases[idx]
      const revealed = Math.min(current.length, Math.floor(frame / speed))
      const next = phrases[(idx + 1) % phrases.length]
      const mixed = current
        .split('')
        .map((ch, i) => (i < revealed ? ch : next[i] ?? GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
        .join('')
      setShown(mixed)
      if (revealed >= current.length) {
        window.clearInterval(id)
        setIdx((i) => (i + 1) % phrases.length)
      }
    }, 16)
    return () => window.clearInterval(id)
  }, [phrases, idx, speed, staticMode])
  return (
    <span className={className} aria-label={phrases[0] ?? ''}>
      {staticMode ? phrases[0] ?? '' : shown || '\u00a0'}
    </span>
  )
}

/** Scramble: teks diacak lalu menyatir menjadi final. */
export function Scramble({ text, className, speed = 32 }: { text: string; className?: string; speed?: number }) {
  const reduce = useReducedMotion()
  const staticMode = reduce || coarsePointer()
  const [shown, setShown] = useState('')
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@$0123456789'
  useEffect(() => {
    if (staticMode) return
    let frame = 0
    const id = window.setInterval(() => {
      frame += 1
      const revealed = Math.min(text.length, Math.floor(frame / speed))
      const mixed = text
        .split('')
        .map((ch, i) => (i < revealed || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
        .join('')
      setShown(mixed)
      if (revealed >= text.length) window.clearInterval(id)
    }, speed)
    return () => window.clearInterval(id)
  }, [text, speed, staticMode])
  return (
    <span className={className} aria-label={text}>
      {staticMode ? text : shown || '\u00a0'}
    </span>
  )
}

/* ----------------------------- PageBackdrop ------------------------------ */
/**
 * Latar belakang flat per rute utama (adaptasi konsep reactbits.dev).
 * Semua bentuk solid, tanpa gradasi dan tanpa glow. Hormati
 * `prefers-reduced-motion` dan jangan menyebabkan overflow horizontal.
 * Varianta:
 *  - aurora:   elips solid yang melayang pelan (Beranda)
 *  - grid:     persegi panjang solid berjajar (Layanan)
 *  - dot:      titik-titik solid (Artikel)
 *  - waves:    garis horizontal solid (Kontak)
 *  - particles: titik kecil terpola (Status)
 */
export function PageBackdrop({
  variant = 'grid',
  className = '',
}: {
  variant?: 'aurora' | 'grid' | 'dot' | 'waves' | 'particles'
  className?: string
}) {
  const reduce = useReducedMotion()
  const staticMode = reduce || coarsePointer()
  return (
    <div
      className={`page-backdrop page-backdrop--${variant} ${className}`}
      aria-hidden="true"
      style={staticMode ? { animationPlayState: 'paused' } : undefined}
    >
      {variant === 'aurora' && (
        <>
          <span className="pb-shape pb-aurora-a" />
          <span className="pb-shape pb-aurora-b" />
          <span className="pb-shape pb-aurora-c" />
        </>
      )}
      {variant === 'grid' && (
        <>
          <span className="pb-shape pb-grid-a" />
          <span className="pb-shape pb-grid-b" />
          <span className="pb-shape pb-grid-c" />
        </>
      )}
      {variant === 'dot' && (
        <>
          <span className="pb-shape pb-dot-a" />
          <span className="pb-shape pb-dot-b" />
          <span className="pb-shape pb-dot-c" />
        </>
      )}
      {variant === 'waves' && (
        <>
          <span className="pb-shape pb-wave-a" />
          <span className="pb-shape pb-wave-b" />
          <span className="pb-shape pb-wave-c" />
        </>
      )}
      {variant === 'particles' && (
        <>
          <span className="pb-shape pb-particle-a" />
          <span className="pb-shape pb-particle-b" />
          <span className="pb-shape pb-particle-c" />
        </>
      )}
    </div>
  )
}
