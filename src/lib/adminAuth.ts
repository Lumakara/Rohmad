/**
 * Admin auth (Supabase Auth) untuk /admin.
 *
 * Tanpa VITE_SUPABASE_URL, aplikasi berjalan dalam mode demo lokal: sesi
 * disimpan di sessionStorage dan UI menjelaskan bahwa ini bukan keamanan.
 * Dengan Supabase, login memakai email+password Supabase dan role dibaca dari
 * tabel `admin_users`.
 */
import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'

export type AdminRole = 'super_admin' | 'admin' | 'moderator' | 'viewer'

export interface AdminSession {
  email: string
  role: AdminRole
  /** 'supabase' = diverifikasi server, 'demo' = simulasi lokal */
  mode: 'supabase' | 'demo'
}

const DEMO_KEY = 'sapahukum:admin-demo-session'

const readDemo = (): AdminSession | null => {
  try {
    const raw = sessionStorage.getItem(DEMO_KEY)
    return raw ? (JSON.parse(raw) as AdminSession) : null
  } catch {
    return null
  }
}

const writeDemo = (session: AdminSession | null) => {
  try {
    if (session) sessionStorage.setItem(DEMO_KEY, JSON.stringify(session))
    else sessionStorage.removeItem(DEMO_KEY)
  } catch {
    /* diabaikan */
  }
}

export const isAdminAuthReal = () => isSupabaseConfigured

export async function getAdminSession(): Promise<AdminSession | null> {
  if (!supabase) return readDemo()
  const { data } = await supabase.auth.getSession()
  const user = data.session?.user
  if (!user) return null
  const { data: profile } = await supabase
    .from('admin_users')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle()
  return {
    email: user.email ?? 'admin',
    role: ((profile?.role as AdminRole) ?? 'viewer') as AdminRole,
    mode: 'supabase',
  }
}

export async function signInAdmin(
  email: string,
  password: string,
): Promise<{ session: AdminSession | null; error: string | null }> {
  if (!supabase) {
    const session: AdminSession = { email: email || 'admin.demo@sapahukum.invalid', role: 'super_admin', mode: 'demo' }
    writeDemo(session)
    return { session, error: null }
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { session: null, error: error.message }
  return { session: await getAdminSession(), error: null }
}

export async function signOutAdmin(): Promise<void> {
  writeDemo(null)
  if (supabase) await supabase.auth.signOut()
}

/** Hook kecil: sesi admin saat ini + status loading. */
export function useAdminSession() {
  const [session, setSession] = useState<AdminSession | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    void getAdminSession().then((s) => {
      if (!alive) return
      setSession(s)
      setLoading(false)
    })
    const sub = supabase?.auth.onAuthStateChange(() => {
      void getAdminSession().then((s) => {
        if (alive) setSession(s)
      })
    })
    return () => {
      alive = false
      sub?.data.subscription.unsubscribe()
    }
  }, [])

  return { session, loading, setSession }
}
