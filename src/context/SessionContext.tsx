import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { RoleId, Matter } from '../data/types'
import type { User } from '@supabase/supabase-js'
import { matters as seedMatters, demoClientAccount } from '../data/operations'
import { invoicesByClient } from '../data/operations'
import type { InvoiceRecord } from '../data/types'
import { supabase } from '../lib/supabase'

/* ==========================================================================
   Session prototype.
   PENTING: ini BUKAN sistem keamanan. Role hanya mengubah tampilan.
   docs/08-ROLE-PERMISSIONS.md — implementasi produksi harus menegakkan izin
   di server. Tidak ada data disimpan di localStorage.
   ========================================================================== */

export interface Toast {
  id: number
  tone: 'success' | 'info' | 'warn' | 'danger'
  message: string
}

export interface SessionState {
  /* --- portal klien --- */
  clientSignedIn: boolean
  clientId: string
  userId: string | null
  user: User | null
  signInClient: () => void
  signOutClient: () => void

  /* --- admin --- */
  activeRole: RoleId
  setActiveRole: (role: RoleId) => void
  adminName: string

  /* --- perkara (state simulasi, in-memory) --- */
  matters: Matter[]
  assignAdvocate: (matterId: string, advocateId: string) => void
  advanceMatterStatus: (matterId: string) => void

  /* --- invoice klien (ringkasan ter-masking) --- */
  myInvoices: InvoiceRecord[]

  /* --- toast --- */
  toasts: Toast[]
  pushToast: (tone: Toast['tone'], message: string) => void
  dismissToast: (id: number) => void
}

const SessionContext = createContext<SessionState | null>(null)

const roleDisplayName: Record<RoleId, string> = {
  'super-admin': 'Super Admin Demo',
  'admin-layanan': 'Admin Pelayanan Demo',
  advokat: 'Advokat Demo',
  'staf-admin': 'Staf Administrasi Demo',
}

let toastSeq = 0

export function SessionProvider({ children }: { children: ReactNode }) {
  const [clientSignedIn, setClientSignedIn] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const userId = user?.id ?? null
  const [activeRole, setActiveRole] = useState<RoleId>('super-admin')
  const [matters, setMatters] = useState<Matter[]>(seedMatters)
  const [toasts, setToasts] = useState<Toast[]>([])

  const pushToast = useCallback((tone: Toast['tone'], message: string) => {
    const id = ++toastSeq
    setToasts((prev) => [...prev, { id, tone, message }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 5200)
  }, [])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getUser().then(({ data: { user: u }, error }) => {
      if (error || !u) return
      setUser(u)
      setClientSignedIn(true)
    })
    const sub = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null
      setUser(u)
      setClientSignedIn(Boolean(u && session))
    })
    return () => sub.data.subscription.unsubscribe()
  }, [])

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const assignAdvocate = useCallback(
    (matterId: string, advocateId: string) => {
      setMatters((prev) =>
        prev.map((m) =>
          m.id === matterId
            ? {
                ...m,
                advocateId,
                status: m.status === 'baru' ? 'menunggu-konfirmasi' : m.status,
                lastUpdate: '2026-12-16',
                nextStep: 'Penugasan tersimpan. Menunggu konfirmasi advokat.',
              }
            : m,
        ),
      )
    },
    [],
  )

  const advanceMatterStatus = useCallback((matterId: string) => {
    const order: Matter['status'][] = [
      'baru',
      'menunggu-konfirmasi',
      'terjadwal',
      'dalam-penanganan',
      'selesai',
    ]
    setMatters((prev) =>
      prev.map((m) => {
        if (m.id !== matterId) return m
        const idx = order.indexOf(m.status)
        const next = idx === -1 || idx === order.length - 1 ? m.status : order[idx + 1]
        const progressByStatus: Record<string, number> = {
          baru: 10,
          'menunggu-konfirmasi': 25,
          terjadwal: 40,
          'dalam-penanganan': 65,
          selesai: 100,
        }
        return {
          ...m,
          status: next,
          lastUpdate: '2026-12-16',
          progressPercent: progressByStatus[next] ?? m.progressPercent,
        }
      }),
    )
  }, [])

  const value = useMemo<SessionState>(
    () => ({
      clientSignedIn,
      /* clientId tetap id demo; di mode live, Profile memakai portal.profile.id */
      clientId: demoClientAccount.clientId,
      userId,
      user,
      signInClient: () => setClientSignedIn(true),
      signOutClient: () => {
        setClientSignedIn(false)
        setUser(null)
        if (supabase) void supabase.auth.signOut()
      },
      activeRole,
      setActiveRole,
      adminName: roleDisplayName[activeRole],
      matters,
      assignAdvocate,
      advanceMatterStatus,
      myInvoices: invoicesByClient(demoClientAccount.clientId),
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      clientSignedIn,
      userId,
      user,
      activeRole,
      matters,
      assignAdvocate,
      advanceMatterStatus,
      toasts,
      pushToast,
      dismissToast,
    ],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- hook dipakai di seluruh app
export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used inside SessionProvider')
  return ctx
}

/* Fast-refresh: konstanta bukan komponen di file komponen memicu warning;
   useSession adalah hook dan tetap diekspor di sini karena dipakai luas. */

