import { useEffect, useMemo, useState } from 'react'
import { LoaderCircle, LockKeyhole, ShieldAlert } from 'lucide-react'
import { isAdminAuthReal, signInAdmin, signOutAdmin, useAdminSession } from '../lib/adminAuth'
import { AdminLayout } from './AdminLayout'

/**
 * Gerbang dashboard internal.
 * - Dengan Supabase: sesi berasal dari Supabase Auth (diverifikasi server).
 * - Tanpa Supabase: mode demo lokal, ditandai jelas sebagai simulasi tampilan.
 *
 * Lapisan anti-bruteforce di sini adalah penahan sisi klien (UX + perlambat
 * script naif). Penegakan sesungguhnya WAJIB di server: rate limit per IP/akun,
 * lockout di DB, CAPTCHA, dan 2FA pada Supabase Auth / reverse proxy.
 */
const KEY = 'sh:adminGate:fail'
const MAX_FREE = 3 // percobaan sebelum CAPTCHA
const LOCK_AFTER = 5 // percobaan sebelum jeda paksa

type GateState = { fails: number; until: number }

function readState(): GateState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { fails: 0, until: 0 }
    const v = JSON.parse(raw) as GateState
    if (typeof v.fails !== 'number' || typeof v.until !== 'number') return { fails: 0, until: 0 }
    return v
  } catch {
    return { fails: 0, until: 0 }
  }
}

function writeState(s: GateState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* storage diblokir: penahan tetap jalan per sesi tab */
  }
}

/** Jeda bertingkat: makin banyak gagal, makin lama respons dibuat menunggu. */
const penaltyMs = (fails: number) => Math.min(15_000, 400 * 2 ** Math.max(0, fails))

export default function AdminGate() {
  const { session, loading, setSession } = useAdminSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [gate, setGate] = useState<GateState>(() => readState())
  const [challengeAnswer, setChallengeAnswer] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const real = isAdminAuthReal()

  /* Soal CAPTCHA diganti setiap kali jumlah gagal berubah — bukan konstanta
     yang bisa di-hardcode oleh script. */
  const challenge = useMemo(() => {
    const a = 3 + ((gate.fails * 7 + 11) % 17)
    const b = 2 + ((gate.fails * 5 + 3) % 13)
    return { a, b, sum: a + b }
  }, [gate.fails])

  const lockedFor = Math.max(0, gate.until - now)

  useEffect(() => {
    if (lockedFor <= 0) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [lockedFor])

  if (loading) {
    return (
      <div className="admin-gate-loading" role="status" aria-live="polite">
        <LoaderCircle size={20} className="spin" aria-hidden="true" /> Memeriksa sesi admin…
      </div>
    )
  }

  if (!session) {
    const submit = async (e: React.FormEvent) => {
      e.preventDefault()
      if (lockedFor > 0 || busy) return

      /* Perlambat setiap percobaan; besaran naik mengikuti jumlah gagal. */
      setBusy(true)
      setError(null)
      await new Promise((r) => setTimeout(r, penaltyMs(gate.fails)))

      if (gate.fails >= MAX_FREE && Number(challengeAnswer) !== challenge.sum) {
        setBusy(false)
        setError('Jawaban verifikasi salah. Coba lagi.')
        setChallengeAnswer('')
        return
      }

      const result = await signInAdmin(email, password)
      setBusy(false)
      if (result.error) {
        const fails = gate.fails + 1
        const until =
          fails >= LOCK_AFTER ? Date.now() + Math.min(15 * 60_000, 60_000 * 2 ** (fails - LOCK_AFTER)) : 0
        const next = { fails, until }
        writeState(next)
        setGate(next)
        setNow(Date.now())
        setChallengeAnswer('')
        setError(
          until
            ? `Terlalu banyak percobaan. Tunggu ${Math.ceil((until - Date.now()) / 1000)} detik.`
            : result.error,
        )
        return
      }

      writeState({ fails: 0, until: 0 })
      setGate({ fails: 0, until: 0 })
      setPassword('')
      setChallengeAnswer('')
      setSession(result.session)
    }

    const locked = lockedFor > 0

    return (
      <div className="admin-auth-page">
        <form className="admin-auth-card" onSubmit={submit}>
          <span className="admin-auth-mark" aria-hidden="true">
            <LockKeyhole size={20} />
          </span>
          <h1>Masuk Dashboard Internal</h1>
          <p>
            {real
              ? 'Gunakan akun admin terdaftar. Akses ditentukan oleh tabel admin_users dan RLS.'
              : 'Supabase belum dikonfigurasi. Mode demo lokal aktif — siapa pun di browser ini bisa masuk, jadi ini BUKAN keamanan.'}
          </p>

          {locked ? (
            <p className="admin-auth-error" role="alert">
              <ShieldAlert size={14} aria-hidden="true" /> Akses ditahan sementara. Coba lagi dalam{' '}
              {Math.ceil(lockedFor / 1000)} detik.
            </p>
          ) : null}

          <label className="admin-auth-field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              autoComplete="username"
              placeholder="admin@sapahukum.id"
              onChange={(e) => setEmail(e.target.value)}
              required={real}
              disabled={locked}
            />
          </label>
          <label className="admin-auth-field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              autoComplete="current-password"
              placeholder="••••••••"
              onChange={(e) => setPassword(e.target.value)}
              required={real}
              disabled={locked}
            />
          </label>

          {gate.fails >= MAX_FREE && !locked ? (
            <label className="admin-auth-field">
              <span>
                Verifikasi: berapa {challenge.a} + {challenge.b}?
              </span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={challengeAnswer}
                onChange={(e) => setChallengeAnswer(e.target.value)}
                placeholder="Jawaban"
                required
              />
            </label>
          ) : null}

          {error ? (
            <p className="admin-auth-error" role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" className="btn btn-cta btn-block" disabled={busy || locked}>
            {busy ? 'Memeriksa…' : locked ? `Tertahan ${Math.ceil(lockedFor / 1000)}s` : real ? 'Masuk' : 'Masuk mode demo'}
          </button>

          {gate.fails > 0 ? (
            <p className="admin-auth-note">
              Percobaan gagal: {gate.fails}. Setelah {LOCK_AFTER} percobaan, akses ditahan sementara.
            </p>
          ) : null}
          {!real ? (
            <p className="admin-auth-note">Kirim Project URL Supabase untuk mengaktifkan login sungguhan.</p>
          ) : null}
        </form>
      </div>
    )
  }

  return (
    <AdminLayout
      session={session}
      onSignOut={() => {
        void signOutAdmin()
        setSession(null)
      }}
    />
  )
}
