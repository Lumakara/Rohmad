/**
 * Data portal klien dari backend Laravel (GET /api/portal/data).
 *
 * Satu tarikan; tidak ada realtime (polling manual lewat `refresh`).
 * Tanpa VITE_API_URL atau tanpa login, koleksi kosong dan `mode='mock'`.
 *
 * ponytail: realtime Supabase dibuang — portal cukup refresh saat tab dibuka.
 * Tambah SSE/polling interval kalau butuh update langsung.
 */
import { useCallback, useEffect, useState } from 'react'
import { apiFetch, isApiConfigured } from './api'
import type { Appointment, Client, Matter } from '../data/types'
import type { DataMode } from './adminCrud'

export interface ClientProfile extends Client {
  /** Email akun dari auth.users — bukan kolom yang bisa ditebak. */
  email: string
}

export interface ClientInvoice {
  id: string
  reference: string
  clientName: string
  matterRef: string
  amount: number
  status: 'pending' | 'paid' | 'expired'
  issuedAt: string
  invoiceUrl: string | null
}

export interface ClientDocument {
  id: string
  matterId: string
  label: string
  status: 'belum-diunggah' | 'menunggu-verifikasi' | 'terverifikasi' | 'perlu-perbaikan'
  note: string
  updatedAt: string
}

export interface ClientNote {
  id: string
  matterId: string
  title: string
  body: string
  authorLabel: string
  createdAt: string
}

export interface ClientMessage {
  id: string
  matterId: string
  sender: 'klien' | 'sapahukum'
  channel: 'portal' | 'whatsapp' | 'email'
  subject: string
  body: string
  sentAt: string
}

export interface ClientPortalData {
  profile: ClientProfile | null
  matters: Matter[]
  invoices: ClientInvoice[]
  appointments: Appointment[]
  documents: ClientDocument[]
  notes: ClientNote[]
  messages: ClientMessage[]
}

const EMPTY: ClientPortalData = {
  profile: null,
  matters: [],
  invoices: [],
  appointments: [],
  documents: [],
  notes: [],
  messages: [],
}

/**
 * Baca semua baris portal milik akun yang login.
 * `loading` tetap true selama belum ada hasil; `error` berisi pesan API.
 */
export function useClientPortal(_user: { email?: string | null } | null, userId: number | string | null) {
  const [data, setData] = useState<ClientPortalData>(EMPTY)
  const [mode, setMode] = useState<DataMode>(isApiConfigured() ? 'live' : 'mock')
  const [loading, setLoading] = useState(Boolean(isApiConfigured() && userId))
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isApiConfigured() || !userId) {
      setData(EMPTY)
      setLoading(false)
      return
    }
    setLoading(true)
    const res = await apiFetch<ClientPortalData>('/portal/data')
    if (res.ok) {
      setData(res.data ?? EMPTY)
      setMode('live')
      setError(null)
    } else {
      setData(EMPTY)
      setMode('local')
      setError(res.error)
    }
    setLoading(false)
  }, [userId])

  useEffect(() => {
    const id = window.setTimeout(() => void refresh(), 0)
    return () => window.clearTimeout(id)
  }, [refresh])

  return {
    ...data,
    mode,
    loading,
    error,
    refresh,
  }
}
