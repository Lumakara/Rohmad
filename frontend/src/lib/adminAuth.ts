/**
 * Admin auth untuk /admin — sesi melalui API Laravel (cookie Sanctum).
 */
import { useEffect, useState } from 'react'
import { apiLogin, apiLogout, apiMe, isApiConfigured } from '../lib/api'

export type AdminRole = 'super_admin' | 'admin' | 'moderator' | 'viewer'

export interface AdminSession {
  email: string
  role: AdminRole
  /** 'demo' = simulasi lokal, 'real' = sesi server via cookie */
  mode: 'demo' | 'real'
}

export const isAdminAuthReal = () => isApiConfigured()

export async function getAdminSession(): Promise<AdminSession | null> {
  if (!isApiConfigured()) return null
  const res = await apiMe()
  if (res.ok && res.data) {
    return {
      email: res.data.email,
      role: (res.data.role as AdminRole) ?? 'viewer',
      mode: 'real',
    }
  }
  return null
}

export async function signInAdmin(
  email: string,
  password: string,
): Promise<{ session: AdminSession | null; error: string | null }> {
  if (!isApiConfigured()) {
    return { session: null, error: 'Backend API tidak dikonfigurasi (VITE_API_URL).' }
  }
  const res = await apiLogin(email, password)
  if (!res.ok || !res.data) {
    return { session: null, error: !res.ok ? res.error : 'Login gagal.' }
  }
  return {
    session: {
      email: res.data.email,
      role: (res.data.role as AdminRole) ?? 'viewer',
      mode: 'real',
    },
    error: null,
  }
}

export async function signOutAdmin(): Promise<void> {
  if (isApiConfigured()) await apiLogout()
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
