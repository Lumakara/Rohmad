import { motion, useReducedMotion } from 'framer-motion'

/**
 * Strip ticker "Welcome" di atas navbar.
 * Loop murni CSS (dua salinan track, animasi -50%) sehingga mulus tanpa jank;
 * dijeda saat hover / fokus dan dimatikan untuk prefers-reduced-motion.
 */
const messages = [
  'Welcome — selamat datang di SapaHukum',
  'Info layanan & jadwal baru setiap minggu',
  'Konsultasi awal tanpa akun',
  'Progres perkara terpantau di Portal Klien',
  'Semua data di situs ini adalah data contoh',
]

export default function WelcomeTicker() {
  const reduce = useReducedMotion()
  const track = [...messages, ...messages]

  return (
    <div className="welcome-ticker" role="region" aria-label="Pengumuman singkat" tabIndex={-1}>
      <div className={`ticker-track${reduce ? ' is-static' : ''}`} aria-hidden={reduce ? undefined : true}>
        {track.map((msg, i) => (
          <span className="ticker-item" key={`${msg}-${i}`}>
            <motion.span className="ticker-dot" aria-hidden="true" />
            {msg}
          </span>
        ))}
      </div>
      <span className="visually-hidden">{messages.join('. ')}</span>
    </div>
  )
}
