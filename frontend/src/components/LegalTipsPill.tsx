import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BookOpen, Lightbulb, Scale, Sparkles, Wand2, X } from 'lucide-react'
import { legalTips } from '../data/legal-tips'
import { play } from '../lib/sound'

const kindIcon = {
  Tips: Lightbulb,
  Istilah: Scale,
  Trik: Wand2,
  Nasihat: BookOpen,
} as const

/** Tampil 5 detik, lalu jeda 11 detik sebelum tips berikutnya. */
const SHOW_MS = 5000
const GAP_MS = 11000

/**
 * Pill tips hukum mengambang di bawah tengah layar.
 * Siklus: tampil 5 detik → jeda 11 detik → tips berikutnya (urutan acak).
 */
export default function LegalTipsPill() {
  const reduce = useReducedMotion()
  const [tip, setTip] = useState<(typeof legalTips)[number] | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const queue = useRef<number[]>([])

  const nextTip = useCallback(() => {
    if (queue.current.length === 0) {
      queue.current = legalTips.map((_, i) => i).sort(() => Math.random() - 0.5)
    }
    const index = queue.current.pop() ?? 0
    setTip(legalTips[index])
    play('toast')
  }, [])

  useEffect(() => {
    if (dismissed) return
    let hideTimer = 0
    let nextTimer = 0

    const show = () => {
      nextTip()
      hideTimer = window.setTimeout(() => {
        setTip(null)
        nextTimer = window.setTimeout(show, GAP_MS)
      }, SHOW_MS)
    }

    const first = window.setTimeout(show, SHOW_MS)
    return () => {
      window.clearTimeout(first)
      window.clearTimeout(hideTimer)
      window.clearTimeout(nextTimer)
    }
  }, [dismissed, nextTip])

  const close = () => {
    setTip(null)
    setDismissed(true)
  }

  const Icon = tip ? kindIcon[tip.kind] : Lightbulb

  return (
    <div className="tips-dock" aria-live="polite">
      <AnimatePresence>
        {tip && !dismissed ? (
          <motion.div
            className="tips-pill"
            role="status"
            key={tip.id}
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          >
            <motion.span
              className="tips-icon"
              aria-hidden="true"
              animate={reduce ? undefined : { rotate: [0, -8, 8, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 4, ease: 'easeInOut' }}
            >
              <Icon size={16} />
            </motion.span>
            <span className="tips-body">
              <span className="tips-kind">
                <Sparkles size={11} aria-hidden="true" /> {tip.kind} hukum
              </span>
              <span className="tips-text">{tip.text}</span>
            </span>
            <button type="button" className="tips-close" aria-label="Tutup tips" onClick={close}>
              <X size={14} aria-hidden="true" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
