import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

const HOLD_MS = 1500

/**
 * Intro layar penuh saat halaman pertama dimuat.
 * Tanpa tombol: hilang sendiri setelah 5 detik dengan tirai sinematik
 * (curtain wipe + mask reveal). Video dekoratif dari stok internet.
 */
export default function IntroGate() {
  const reduce = useReducedMotion()
  const [open, setOpen] = useState(true)
  const [leaving, setLeaving] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  /* Auto-hilang setelah 5 detik — tanpa interaksi apa pun. */
  useEffect(() => {
    if (!open) return
    const leaveAt = window.setTimeout(() => setLeaving(true), HOLD_MS)
    return () => window.clearTimeout(leaveAt)
  }, [open])

  useEffect(() => {
    if (!leaving) return
    const done = window.setTimeout(
      () => {
        document.body.style.overflow = ''
        setOpen(false)
      },
      reduce ? 0 : 320,
    )
    return () => window.clearTimeout(done)
  }, [leaving, reduce])

  return (
    <AnimatePresence>
      {open ? (
        <div className="intro-gate" role="dialog" aria-modal="true" aria-labelledby="intro-title">
          <div className="intro-media" aria-hidden="true">
            <video
              className={`intro-video${ready ? ' is-ready' : ''}`}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              poster="/media/galeri-lobi-kantor.jpg"
              onLoadedData={() => setReady(true)}
              onError={() => setReady(true)}
            >
              <source src="/media/bg-hero.webm" type="video/webm; codecs=vp9" />
              Track pengenalan Rohmad tidak dapat diputar di browser ini.
            </video>
            <span className="intro-scrim" />
          </div>

          <motion.div
            className="intro-content"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={leaving ? { opacity: 0, y: -12 } : { opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.28, ease: [0.2, 0.6, 0.25, 1] }}
          >
            <span className="intro-mark" aria-hidden="true">
              <img src="/brand/logo-icon.svg" alt="" width="64" height="64" />
            </span>
            <h1 id="intro-title">Rohmad</h1>
            <p>Kantor hukum yang menjelaskan, bukan menggurui.</p>
          </motion.div>

          {/* Tirai: dua panel solid menutup layar, lalu seluruh gate dilepas. */}
          <motion.span
            className="intro-curtain intro-curtain-left"
            aria-hidden="true"
            initial={{ x: '-102%' }}
            animate={leaving ? { x: 0 } : { x: '-102%' }}
            transition={{ duration: reduce ? 0 : 0.28, ease: [0.76, 0, 0.24, 1] }}
          />
          <motion.span
            className="intro-curtain intro-curtain-right"
            aria-hidden="true"
            initial={{ x: '102%' }}
            animate={leaving ? { x: 0 } : { x: '102%' }}
            transition={{ duration: reduce ? 0 : 0.28, ease: [0.76, 0, 0.24, 1], delay: reduce ? 0 : 0.04 }}
          />
        </div>
      ) : null}
    </AnimatePresence>
  )
}
