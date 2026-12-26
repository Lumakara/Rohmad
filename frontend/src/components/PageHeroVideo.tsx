import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'

const HERO_VIDEO = '/media/intro-sapahukum.webm'
const HERO_POSTER = '/media/galeri-lobi-kantor.jpg'

/* Allowlist aset media lokal yang nyata (public/media). Jalur di luar daftar
   ini tidak pernah dikirim ke <video>: build lama sempat menunjuk .mp4 yang
   tidak ada, dan <video> diam-diam gagal tanpa pesan. */
const LOCAL_MEDIA = new Set(['/media/intro-sapahukum.webm'])
const localMedia = (src: string): string | undefined => (LOCAL_MEDIA.has(src) ? src : undefined)

/**
 * Band hero video terpusat untuk SEMUA halaman.
 *
 * - Satu elemen <video> dipakai ulang di setiap rute: browser memakai cache
 *   media, jadi tidak ada unduhan ulang yang berat saat pindah halaman.
 * - autoPlay, muted, loop, playsInline; poster tampil sebelum video siap.
 * - Stacking: video & scrim di lapisan bawah (z-index 1/2), konten teks di
 *   lapisan atas (z-index 3) sehingga judul & CTA selalu bisa diklik.
 * - prefers-reduced-motion: video tidak dipasang sama sekali, poster tetap.
 */
export function PageHeroVideo({ className, children }: { className?: string; children?: ReactNode }) {
  const reduce = useReducedMotion()
  const videoRef = useRef<HTMLVideoElement>(null)

  // Autoplay bisa ditolak browser; poster tetap terlihat, tidak ada error.
  useEffect(() => {
    if (reduce) {
      videoRef.current?.pause()
      return
    }
    void videoRef.current?.play().catch(() => {})
  }, [reduce])

  return (
    <div className={`page-hero-video${className ? ` ${className}` : ''}`}>
      <img className="page-hero-video-poster" src={HERO_POSTER} alt="" decoding="async" />
      {reduce ? null : (
        <video
          ref={videoRef}
          className="page-hero-video-media"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={HERO_POSTER}
          disablePictureInPicture
          tabIndex={-1}
          aria-hidden="true"
        >
          <source src={localMedia(HERO_VIDEO) ?? HERO_VIDEO} type="video/webm; codecs=vp9" />
        </video>
      )}
      <span className="page-hero-video-scrim" aria-hidden="true" />
      {children ? <div className="page-hero-video-content">{children}</div> : null}
    </div>
  )
}
