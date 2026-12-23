/**
 * Data portal klien: baca baris milik akun yang sedang login dari Supabase
 * (RLS `* self read` di supabase/migrations/20261223_client_portal_rls.sql)
 * + realtime Postgres Changes. Tidak ada data seed/demo yang dicampur:
 * bila Supabase tidak terkonfigurasi, semua koleksi kosong dan `mode='local'`
 * dilaporkan apa adanya.
 *
 * Tulis tetap admin. Klien hanya membaca.
 */
import { useCallback, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'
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
  profile: ClientProfileRow | null
  matters: Matter[]
  invoices: ClientInvoice[]
  appointments: Appointment[]
  documents: ClientDocument[]
  notes: ClientNote[]
  messages: ClientMessage[]
}

type ClientProfileRow = ClientProfile

/* eslint-disable @typescript-eslint/no-explicit-any -- payload Supabase */
const mapMatter = (r: any): Matter => ({
  id: r.id,
  reference: r.reference,
  clientId: r.client_id ?? '',
  serviceSlug: r.service_slug,
  title: r.title,
  status: r.status,
  advocateId: r.advocate_id ?? null,
  openedAt: r.opened_at ?? '',
  lastUpdate: r.last_update ?? '',
  nextStep: r.next_step ?? '',
  clientVisibleSummary: r.client_visible_summary ?? '',
  registrationStatus: r.registration_status ?? 'baru',
  progressPercent: r.progress_percent ?? 0,
})

const mapInvoice = (r: any): ClientInvoice => ({
  id: r.id,
  reference: r.reference,
  clientName: r.client_name,
  matterRef: r.matter_ref ?? '',
  amount: Number(r.amount ?? 0),
  status: r.status === 'paid' ? 'paid' : r.status === 'expired' ? 'expired' : 'pending',
  issuedAt: (r.issued_at ?? '').slice(0, 10),
  invoiceUrl: r.invoice_url ?? null,
})

const mapAppointment = (r: any): Appointment => ({
  id: r.id,
  reference: r.reference,
  matterId: r.matter_id ?? '',
  clientId: r.client_id ?? '',
  title: r.title,
  mode: r.mode === 'kantor' ? 'kantor' : 'online',
  scheduledAt: (r.scheduled_at ?? '').slice(0, 16),
  durationMinutes: r.duration_minutes ?? 30,
  locationLabel: r.location_label ?? '',
  status: r.status,
  PIC: r.pic ?? '',
})

const mapDocument = (r: any): ClientDocument => ({
  id: r.id,
  matterId: r.matter_id ?? '',
  label: r.label,
  status: r.status,
  note: r.note ?? '',
  updatedAt: (r.updated_at ?? '').slice(0, 10),
})

const mapNote = (r: any): ClientNote => ({
  id: r.id,
  matterId: r.matter_id ?? '',
  title: r.title,
  body: r.body ?? '',
  authorLabel: r.author_label ?? 'Tim SapaHukum',
  createdAt: (r.created_at ?? '').slice(0, 10),
})

const mapMessage = (r: any): ClientMessage => ({
  id: r.id,
  matterId: r.matter_id ?? '',
  sender: r.sender === 'klien' ? 'klien' : 'sapahukum',
  channel: r.channel === 'whatsapp' ? 'whatsapp' : r.channel === 'email' ? 'email' : 'portal',
  subject: r.subject,
  body: r.body ?? '',
  sentAt: (r.sent_at ?? '').slice(0, 10),
})
/* eslint-enable @typescript-eslint/no-explicit-any */

const EMPTY: ClientPortalData = {
  profile: null,
  matters: [],
  invoices: [],
  appointments: [],
  documents: [],
  notes: [],
  messages: [],
}

const PORTAL_TABLES = [
  'clients',
  'matters',
  'invoices',
  'appointments',
  'documents',
  'client_progress_notes',
  'client_messages',
] as const

let channelSeq = 0

/**
 * Baca semua baris portal milik `user` (satu tarikan, lalu realtime).
 * `loading` tetap true selama belum ada hasil; `error` berisi pesan RLS/jaringan.
 */
export function useClientPortal(user: User | null, userId: string | null) {
  const email = user?.email ?? ''
  const [data, setData] = useState<ClientPortalData>(EMPTY)
  const [mode, setMode] = useState<DataMode>(supabase ? 'live' : 'mock')
  const [loading, setLoading] = useState(Boolean(supabase && userId))
  const [error, setError] = useState<string | null>(null)
  const [realtime, setRealtime] = useState(false)

  const refresh = useCallback(async () => {
    if (!supabase || !userId) {
      setData(EMPTY)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [clientRes, mattersRes, invoicesRes, apptsRes, docsRes, notesRes, msgsRes] =
        await Promise.all([
          supabase.from('clients').select('*').eq('user_id', userId).limit(1),
          supabase.from('matters').select('*').order('last_update', { ascending: false }),
          supabase.from('invoices').select('*').order('issued_at', { ascending: false }),
          supabase.from('appointments').select('*').order('scheduled_at', { ascending: true }),
          supabase.from('documents').select('*').order('updated_at', { ascending: false }),
          supabase
            .from('client_progress_notes')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase.from('client_messages').select('*').order('sent_at', { ascending: false }),
        ])

      const firstError =
        clientRes.error ?? mattersRes.error ?? invoicesRes.error ?? apptsRes.error ?? docsRes.error ?? notesRes.error ?? msgsRes.error
      if (firstError) throw new Error(firstError.message)

      const row = (clientRes.data ?? [])[0]
      const profile: ClientProfileRow | null = row
        ? {
            id: row.id,
            reference: row.reference,
            displayName: row.display_name,
            type: row.type === 'badan-usaha' ? 'badan-usaha' : 'individu',
            clientSince: row.client_since ?? '',
            accountEmailLabel: row.account_email_label ?? '',
            activeMatters: row.active_matters ?? 0,
            email: email || row.account_email_label || '',
          }
        : null

      setData({
        profile,
        matters: (mattersRes.data ?? []).map(mapMatter),
        invoices: (invoicesRes.data ?? []).map(mapInvoice),
        appointments: (apptsRes.data ?? []).map(mapAppointment),
        documents: (docsRes.data ?? []).map(mapDocument),
        notes: (notesRes.data ?? []).map(mapNote),
        messages: (msgsRes.data ?? []).map(mapMessage),
      })
      setMode('live')
      setError(null)
    } catch (err) {
      setData(EMPTY)
      setMode('local')
      setError(err instanceof Error ? err.message : 'Gagal membaca data portal')
    } finally {
      setLoading(false)
    }
  }, [userId, email])

  useEffect(() => {
    const id = window.setTimeout(() => void refresh(), 0)
    return () => window.clearTimeout(id)
  }, [refresh])

  /* Realtime: RLS berlaku juga untuk payload perubahan, jadi klien hanya
     menerima baris miliknya. Topik unik per instance agar dua tab tidak bentrok. */
  useEffect(() => {
    if (!supabase || !userId) return
    const client = supabase
    const channel = client.channel(`client-portal-${userId}-${++channelSeq}`)
    PORTAL_TABLES.forEach((table) => {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        void refresh()
      })
    })
    channel.subscribe((status) => setRealtime(status === 'SUBSCRIBED'))
    return () => {
      setRealtime(false)
      void client.removeChannel(channel)
    }
  }, [userId, refresh])

  return {
    ...data,
    mode,
    loading,
    error,
    realtime,
    state: supabase ? (realtime ? 'live' : 'polling') : 'demo',
    refresh,
  }
}
