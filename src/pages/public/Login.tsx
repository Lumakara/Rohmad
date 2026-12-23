import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useSession } from '../../context/SessionContext'
import { supabase } from '../../lib/supabase'
import { DotGrid } from '../../components/Bits'
import { play } from '../../lib/sound'
import { isBlank } from '../../lib/validation'
import type { Errors } from '../../lib/validation'

/** Input dengan floating label: label naik saat fokus/terisi, tanpa gradient. */
function FloatField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
  trailing,
}: {
  id: string
  label: string
  type?: string
  value: string
  onChange: (v: string) => void
  error?: string
  autoComplete?: string
  placeholder?: string
  trailing?: React.ReactNode
}) {
  const [focused, setFocused] = useState(false)
  const float = focused || value.length > 0

  return (
    <div className={`float-field${float ? ' is-float' : ''}${error ? ' has-error' : ''}`}>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        autoComplete={autoComplete}
        placeholder={float ? placeholder : undefined}
      />
      <label htmlFor={id}>{label}</label>
      {trailing}
      <AnimatePresence>
        {error ? (
          <motion.span
            id={`${id}-error`}
            className="float-error"
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {error}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

const points = [
  'Catatan progres yang telah disetujui untuk klien',
  'Jadwal dan riwayat komunikasi dalam satu tampilan',
  'Tanpa unggah dokumen — hanya status',
  'Catatan internal tim tidak pernah tampil di sini',
]

export default function Login() {
  const { signInClient, pushToast } = useSession()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const [mode, setMode] = useState<'masuk' | 'daftar'>('masuk')
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', name: '', agree: false })

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!prev[key as string]) return prev
      const next = { ...prev }
      delete next[key as string]
      return next
    })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (isBlank(form.email)) next.email = 'Email wajib diisi.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Format email tidak valid.'
    if (isBlank(form.password)) next.password = 'Kata sandi wajib diisi.'
    else if (form.password.length < 6) next.password = 'Minimal 6 karakter.'
    if (mode === 'daftar') {
      if (isBlank(form.name)) next.name = 'Nama panggilan wajib diisi.'
      if (!form.agree) next.agree = 'Centang persetujuan untuk melanjutkan.'
    }

    setErrors(next)
    if (Object.keys(next).length > 0) {
      pushToast('danger', 'Periksa kembali kolom yang ditandai.')
      return
    }

    setLoading(true)
    try {
      if (supabase) {
        const { error } =
          mode === 'daftar'
            ? await supabase.auth.signUp({
                email: form.email,
                password: form.password,
                options: { data: { display_name: form.name } },
              })
            : await supabase.auth.signInWithPassword({ email: form.email, password: form.password })
        if (error) {
          pushToast('danger', error.message)
          return
        }
      }
      signInClient()
      pushToast(
        'success',
        mode === 'daftar'
          ? 'Akun dibuat. Portal klien Anda siap digunakan.'
          : 'Masuk berhasil. Portal klien Anda siap digunakan.',
      )
      navigate('/profil', { replace: true })
    } finally {
      setLoading(false)
    }
  }

  const signInGoogle = async () => {
    if (!supabase) return
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/profil` },
    })
    if (error) {
      setLoading(false)
      pushToast('danger', error.message)
    }
  }

  return (
    <div className="auth-screen">
      <DotGrid className="auth-dotgrid" />
      {/* Video latar + scrim dalam satu container; kartu mengambang di atasnya. */}
      <div className="auth-backdrop" aria-hidden="true">
        {reduce ? (
          <img
            src="https://images.pexels.com/videos/17154494/aerial-aerial-footage-africa-city-skyline-17154494.jpeg?auto=compress&cs=tinysrgb&w=1600"
            alt=""
            loading="lazy"
            decoding="async"
          />
        ) : (
          <video
            className="auth-video"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster="https://images.pexels.com/videos/17154494/aerial-aerial-footage-africa-city-skyline-17154494.jpeg?auto=compress&cs=tinysrgb&w=1600"
            tabIndex={-1}
          >
            <source
              src="https://videos.pexels.com/video-files/4812214/4812214-hd_1920_1080_25fps.mp4"
              type="video/mp4"
            />
          </video>
        )}
        <span className="auth-backdrop-scrim" />
      </div>

      <motion.div
        className="auth-visual"
        initial={reduce ? false : { opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.2, 0.6, 0.25, 1] }}
      >
        <div className="auth-visual-copy">
          <span className="hero-eyebrow">Portal klien</span>
          <h1>Pantau layanan Anda tanpa bertanya berulang.</h1>
          <p>
            Status pendaftaran, perkara, jadwal, riwayat komunikasi, status dokumen, dan pembayaran
            manual — dalam satu tampilan.
          </p>
          <ul className="auth-points-list">
            {points.map((p) => (
              <li key={p}>
                <ShieldCheck size={14} aria-hidden="true" /> {p}
              </li>
            ))}
          </ul>
        </div>
      </motion.div>

      <motion.div
        className="auth-card"
        initial={reduce ? false : { opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.2, 0.6, 0.25, 1], delay: 0.1 }}
      >
        <Link className="auth-back" to="/">
          <ArrowLeft size={15} aria-hidden="true" /> Kembali ke beranda
        </Link>

        <div className="auth-mode" role="tablist" aria-label="Pilih mode akses">
          {(['masuk', 'daftar'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m)
                setErrors({})
                play('tab')
              }}
            >
              {mode === m && !reduce ? (
                <motion.span
                  layoutId="auth-mode-pill"
                  className="auth-mode-pill"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              ) : null}
              <span>{m === 'masuk' ? 'Masuk' : 'Daftar'}</span>
            </button>
          ))}
        </div>

        <h2>{mode === 'masuk' ? 'Masuk ke portal' : 'Buat akun portal'}</h2>
        <p className="auth-card-sub">
          {mode === 'masuk'
            ? 'Gunakan kredensial yang dikirim admin kepada Anda.'
            : 'Pendaftaran membuat akses untuk memantau layanan Anda.'}
        </p>

        <form onSubmit={submit} noValidate>
          {mode === 'daftar' ? (
            <FloatField
              id="l-name"
              label="Nama panggilan"
              value={form.name}
              onChange={(v) => set('name', v)}
              error={errors.name}
              autoComplete="nickname"
            />
          ) : null}

          <FloatField
            id="l-email"
            label="Email"
            type="email"
            value={form.email}
            onChange={(v) => set('email', v)}
            error={errors.email}
            autoComplete={mode === 'daftar' ? 'email' : 'username'}
            placeholder="nama@email.com"
          />

          <FloatField
            id="l-password"
            label="Kata sandi"
            type={showPassword ? 'text' : 'password'}
            value={form.password}
            onChange={(v) => set('password', v)}
            error={errors.password}
            autoComplete={mode === 'daftar' ? 'new-password' : 'current-password'}
            placeholder="Minimal 6 karakter"
            trailing={
              <button
                type="button"
                className="float-eye"
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            }
          />

          {mode === 'daftar' ? (
            <label className={`auth-agree${errors.agree ? ' has-error' : ''}`}>
              <input
                type="checkbox"
                checked={form.agree}
                onChange={(e) => set('agree', e.target.checked)}
                aria-invalid={Boolean(errors.agree)}
              />
              <span>
                Saya menyetujui ketentuan penggunaan dan pemrosesan data untuk keperluan layanan.
              </span>
            </label>
          ) : null}

          <button type="submit" className="btn btn-cta btn-block btn-lg auth-submit" disabled={loading}>
            {loading ? (
              <span className="auth-loading">
                <span className="auth-spinner" aria-hidden="true" /> Memproses…
              </span>
            ) : (
              <>
                {mode === 'masuk' ? 'Masuk' : 'Buat akun'}
                <ArrowRight size={17} aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <div className="auth-providers">
          <button
            type="button"
            className="btn btn-secondary btn-block auth-google"
            onClick={signInGoogle}
            disabled={loading || !supabase}
          >
            <span className="auth-google-mark" aria-hidden="true">G</span>
            Lanjutkan dengan Google
          </button>
          {!supabase ? (
            <p className="inline-note">Masuk akun aktif setelah Supabase dikonfigurasi admin.</p>
          ) : null}
        </div>
      </motion.div>
    </div>
  )
}
