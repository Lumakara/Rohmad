/**
 * Admin auth untuk /admin — sesi demo lokal.
 *
 * Tanpa backend auth admin, sesi disimpan di sessionStorage. UI harus
 * menjelaskan bahwa ini bukan keamanan sungguhan.
 */
import { useEffect, useState } from 'react'

export type AdminRole = 'super_admin' | 'admin' | 'moderator' | 'viewer'

export interface AdminSession {
  email: string
  role: AdminRole
  /** 'demo' = simulasi lokal */
  mode: 'demo'
}

const DEMO_KEY = 'rohmad:admin-demo-session'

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

export const isAdminAuthReal = () => false

export async function getAdminSession(): Promise<AdminSession | null> {
  return readDemo()
}

export async function signInAdmin(
  email: string,
  password: string,
): Promise<{ session: AdminSession | null; error: string | null }> {
  void password
  const session: AdminSession = { email: email || 'admin.demo@rohmad.invalid', role: 'super_admin', mode: 'demo' }
  writeDemo(session)
  return { session, error: null }
}

export async function signOutAdmin(): Promise<void> {
  writeDemo(null)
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
    return () => {
      alive = false
    }
  }, [])

  return { session, loading, setSession }
}
