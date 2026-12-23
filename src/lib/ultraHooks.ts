import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

/**
 * Hook interaksi ultra (Putaran 25). Dipisah dari komponen agar berkas
 * komponen hanya mengekspor komponen (aturan react-refresh).
 */

/* ------------------------------- useCountUp ------------------------------- */
/** Angka naik halus saat elemen masuk viewport (sekali). */
export function useCountUp(to: number, duration = 1.1) {
  const ref = useRef<HTMLSpanElement>(null)
  const [n, setN] = useState(0)
  const done = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el || done.current) return
    let raf = 0
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((x) => x.isIntersecting) || done.current) return
        done.current = true
        const start = performance.now()
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / (duration * 1000))
          setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
          if (p < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
        io.disconnect()
      },
      { rootMargin: '-20px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to, duration])

  return { ref, n }
}

/* --------------------------- useHorizontalSwipe -------------------------- */
/**
 * Status geser untuk deretan horizontal (tabs):
 * - `edge` = sudah di ujung kiri/kanan (untuk mematikan panah).
 * - `thumb` = porsi terlihat untuk scroll bar kustom.
 * - `dragProps` = geser dengan pointer di area kosong.
 */
export function useHorizontalSwipe<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [edge, setEdge] = useState({ atStart: true, atEnd: false })
  const [thumb, setThumb] = useState({ width: 100, left: 0 })

  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    const scrollable = el.scrollWidth - el.clientWidth
    setEdge({
      atStart: el.scrollLeft <= 2,
      atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
    })
    const width = el.scrollWidth ? Math.max(18, Math.min(100, (el.clientWidth / el.scrollWidth) * 100)) : 100
    const left = scrollable > 0 ? (el.scrollLeft / scrollable) * (100 - width) : 0
    setThumb({ width, left })
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', measure)
      ro.disconnect()
    }
  }, [measure])

  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)

  const onPointerDown = (e: ReactPointerEvent<T>) => {
    const el = ref.current
    if (!el || e.pointerType === 'touch') return
    drag.current = { x: e.clientX, left: el.scrollLeft, moved: false }
  }
  const onPointerMove = (e: ReactPointerEvent<T>) => {
    const el = ref.current
    if (!el || !drag.current) return
    const dx = e.clientX - drag.current.x
    if (Math.abs(dx) > 3) drag.current.moved = true
    if (drag.current.moved) el.scrollLeft = drag.current.left - dx
  }
  const endDrag = () => {
    drag.current = null
  }

  /** Panah: geser 80% lebar kontainer. */
  const nudge = (dir: 1 | -1) => {
    const el = ref.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return {
    ref,
    edge,
    thumb,
    nudge,
    dragProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerLeave: endDrag,
      onPointerCancel: endDrag,
    },
  }
}
