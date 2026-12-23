import { useState } from 'react'
import { LoaderCircle, LockKeyhole } from 'lucide-react'
import { isAdminAuthReal, signInAdmin, signOutAdmin, useAdminSession } from '../lib/adminAuth'
import { AdminLayout } from './AdminLayout'

/**
 * Gerbang /admin.
 * - Dengan Supabase: sesi berasal dari Supabase Auth (diverifikasi server).
 * - Tanpa Supabase (URL belum tersedia): mode demo lokal, ditandai jelas
 *   sebagai simulasi tampilan, bukan keamanan.
 */
export default function AdminGate() {
  const { session, loading, setSession } = useAdminSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const real = isAdminAuthReal()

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
      setBusy(true)
      setError(null)
      const result = await signInAdmin(email, password)
      setBusy(false)
      if (result.error) {
        setError(result.error)
        return
      }
      setSession(result.session)
    }

    return (
      <div className="admin-auth-page">
        <form className="admin-auth-card" onSubmit={submit}>
          <span className="admin-auth-mark" aria-hidden="true">
            <LockKeyhole size={20} />
          </span>
          <h1>Masuk Dashboard Internal</h1>
          <p>
            {real
              ? 'Gunakan akun admin Supabase. Akses ditentukan oleh tabel admin_users dan RLS.'
              : 'Supabase belum dikonfigurasi. Mode demo lokal aktif — siapa pun di browser ini bisa masuk, jadi ini BUKAN keamanan.'}
          </p>
          <label className="admin-auth-field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              autoComplete="username"
              placeholder="admin@sapahukum.id"
              onChange={(e) => setEmail(e.target.value)}
              required={real}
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
            />
          </label>
          {error ? (
            <p className="admin-auth-error" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="btn btn-cta btn-block" disabled={busy}>
            {busy ? 'Memeriksa…' : real ? 'Masuk' : 'Masuk mode demo'}
          </button>
          {!real ? (
            <p className="admin-auth-note">
              Kirim Project URL Supabase untuk mengaktifkan login sungguhan.
            </p>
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
