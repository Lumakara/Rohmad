import { useEffect, useRef } from 'react'

/**
 * Partikel titik flat (tanpa glow, tanpa gradient).
 *
 * - Desktop (pointer halus): ~64 titik bergerak pelan, bereaksi ke kursor
 *   (repulsi halus) dan klik (dorongan radial).
 * - Mobile 390x844 / pointer kasar: jumlah lebih sedikit, statis, tanpa rAF
 *   terus-menerus, dan interaksi pointer di-throttle.
 * - prefers-reduced-motion: canvas kosong (tidak ada partikel, tidak ada rAF).
 *
 * Satu loop rAF tunggal; tidak ada state React per frame.
 */
export function ParticleCanvas({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mqCoarse = window.matchMedia('(pointer: coarse)')

    let raf = 0
    let w = 0
    let h = 0
    let dots: { x: number; y: number; vx: number; vy: number; r: number }[] = []
    const mouse = { x: -9999, y: -9999 }
    let lastMove = 0

    const isSmall = () => window.innerWidth <= 430 && window.innerHeight <= 900
    const staticMode = () => mqCoarse.matches || isSmall()

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = mqReduce.matches ? 0 : staticMode() ? 16 : Math.min(56, Math.round((w * h) / 16000))
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: 1 + Math.random() * 1.6,
      }))
    }

    const color = () =>
      getComputedStyle(document.documentElement).getPropertyValue('--particle-ink').trim() ||
      'rgba(15, 61, 58, 0.35)'

    const draw = (ts: number) => {
      const ink = color()
      ctx.clearRect(0, 0, w, h)

      if (!mqReduce.matches) {
        const animate = !staticMode()
        ctx.fillStyle = ink
        for (const d of dots) {
          if (animate) {
            d.x += d.vx
            d.y += d.vy
            if (d.x < 0 || d.x > w) d.vx *= -1
            if (d.y < 0 || d.y > h) d.vy *= -1
            const dx = mouse.x - d.x
            const dy = mouse.y - d.y
            const dist = Math.hypot(dx, dy)
            if (dist < 110 && dist > 0.5 && ts - lastMove < 400) {
              const force = ((110 - dist) / 110) * 0.04
              d.vx -= (dx / dist) * force
              d.vy -= (dy / dist) * force
            }
            // redam kecepatan agar tidak liar
            d.vx *= 0.995
            d.vy *= 0.995
          }
          ctx.beginPath()
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
          ctx.fill()
        }
        if (animate) raf = requestAnimationFrame(draw)
      }
    }

    // Interaksi pointer di-throttle: maksimal satu update per 60ms.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const now = performance.now()
      if (now - lastMove < 60) return
      lastMove = now
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
    }

    const onClick = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const rect = canvas.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      for (const d of dots) {
        const dx = d.x - mx
        const dy = d.y - my
        const dist = Math.hypot(dx, dy)
        if (dist < 140 && dist > 0.5) {
          d.vx += (dx / dist) * 1.6
          d.vy += (dy / dist) * 1.6
        }
      }
    }

    resize()
    raf = requestAnimationFrame(draw)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onClick, { passive: true })
    /* Pause loop saat tab tersembunyi; lanjut saat terlihat lagi. */
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf)
      } else if (!mqReduce.matches && !staticMode()) {
        raf = requestAnimationFrame(draw)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    const rerun = () => {
      cancelAnimationFrame(raf)
      resize()
      raf = requestAnimationFrame(draw)
    }
    mqReduce.addEventListener('change', rerun)
    mqCoarse.addEventListener('change', rerun)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onClick)
      document.removeEventListener('visibilitychange', onVisibility)
      mqReduce.removeEventListener('change', rerun)
      mqCoarse.removeEventListener('change', rerun)
    }
  }, [])

  return <canvas ref={canvasRef} className={`particle-canvas${className ? ` ${className}` : ''}`} aria-hidden="true" />
}

/**
 * Latar dekorasi halaman: video hero + partikel dalam satu band ringkas.
 * Dipasang sekali di PublicLayout agar setiap rute halaman memilikinya.
 */
export function PageBackdropEffects() {
  return (
    <div className="page-effects" aria-hidden="true">
      <ParticleCanvas />
    </div>
  )
}
