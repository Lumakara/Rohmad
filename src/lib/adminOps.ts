/**
 * Data operasional admin (perkara, permintaan konsultasi, jadwal) dari Supabase.
 *
 * - Dengan Supabase: baca/tulis tabel `matters`, `consultation_requests`,
 *   `appointments`; realtime Postgres Changes bila publikasi aktif.
 * - Tanpa Supabase (atau query gagal): fallback ke seed lokal agar prototype
 *   tetap berjalan. `mode` selalu dilaporkan jujur.
 * - RLS: hanya admin (tabel admin_users) yang bisa membaca/menulis.
 */
import { useCallback, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'
import {
  appointments as seedAppointments,
  consultationRequests as seedConsultations,
  matters as seedMatters,
} from '../data/operations'
import type { Appointment, ConsultationRequest, Matter } from '../data/types'
import type { DataMode, RealtimeState } from './adminCrud'

type OpsTable = 'matters' | 'consultation_requests' | 'appointments'

/**
 * Hook generik tabel operasional: baca Supabase + realtime + fallback lokal.
 * `fetchAll` mengembalikan data dari Supabase (atau throw).
 */
function useOpsTable<T>(table: OpsTable, fetchAll: () => Promise<T[]>, fallback: T[]) {
  const [rows, setRows] = useState<T[]>(() => (isSupabaseConfigured ? [] : fallback))
  const [mode, setMode] = useState<DataMode>(isSupabaseConfigured ? 'live' : 'mock')
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [subscribed, setSubscribed] = useState(false)
  const [lastError, setLastError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    try {
      setRows(await fetchAll())
      setMode('live')
      setLastError(null)
    } catch (err) {
      setRows(fallback)
      setMode('local')
      setLastError(err instanceof Error ? err.message : 'Gagal membaca data')
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchAll])

  useEffect(() => {
    if (!supabase) return
    const id = window.setTimeout(() => void refresh(), 0)
    return () => window.clearTimeout(id)
  }, [refresh])

  /* Realtime: topik unik per instance (lihat catatan di adminCrud.ts). */
  useEffect(() => {
    if (!supabase) return
    const client = supabase
    const channel = client
      .channel(`admin-${table}-${++opsChannelSeq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => void refresh())
      .subscribe((status) => setSubscribed(status === 'SUBSCRIBED'))
    return () => {
      setSubscribed(false)
      void client.removeChannel(channel)
    }
  }, [table, refresh])

  const state: RealtimeState = !isSupabaseConfigured ? 'demo' : subscribed ? 'live' : 'polling'
  return { rows, setRows, mode, state, loading, lastError, refresh }
}

let opsChannelSeq = 0

/* --------------------------------- Mappers -------------------------------- */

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

const mapConsultation = (r: any): ConsultationRequest => ({
  id: r.id,
  reference: r.reference,
  contactLabel: r.contact_label,
  contactChannel: r.contact_channel ?? 'formulir',
  categoryId: r.category_id ?? 'hukum',
  situation: r.situation ?? '',
  status: r.status,
  submittedAt: r.submitted_at ?? '',
  assignedTo: r.assigned_to ?? null,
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
/* eslint-enable @typescript-eslint/no-explicit-any */

/* --------------------------------- Matters -------------------------------- */

const fetchMatters = async (): Promise<Matter[]> => {
  const { data, error } = await supabase!
    .from('matters')
    .select('id, reference, client_id, service_slug, title, status, advocate_id, opened_at, last_update, next_step, client_visible_summary, registration_status, progress_percent')
    .order('last_update', { ascending: false })
    .limit(300)
  if (error) throw new Error(error.message)
  return (data ?? []).map(mapMatter)
}

export function useAdminMatters() {
  const table = useOpsTable('matters', fetchMatters, seedMatters)

  const save = useCallback(
    async (row: Matter) => {
      if (!supabase) {
        table.setRows((prev) => prev.map((r) => (r.id === row.id ? row : r)))
        return { ok: true as const }
      }
      const { error } = await supabase
        .from('matters')
        .update({
          status: row.status,
          advocate_id: row.advocateId || null,
          next_step: row.nextStep,
          progress_percent: row.progressPercent,
          last_update: new Date().toISOString().slice(0, 10),
          updated_at: new Date().toISOString(),
        })
        .eq('id', row.id)
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
    },
    [table],
  )

  return { ...table, save }
}

/* ----------------------------- Consultations ------------------------------ */

const fetchConsultations = async (): Promise<ConsultationRequest[]> => {
  const { data, error } = await supabase!
    .from('consultation_requests')
    .select('id, reference, contact_label, contact_channel, category_id, situation, status, submitted_at, assigned_to')
    .order('submitted_at', { ascending: false })
    .limit(300)
  if (error) throw new Error(error.message)
  return (data ?? []).map(mapConsultation)
}

export function useAdminConsultations() {
  const table = useOpsTable('consultation_requests', fetchConsultations, seedConsultations)

  const save = useCallback(
    async (id: string, status: ConsultationRequest['status']) => {
      if (!supabase) {
        table.setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
        return { ok: true as const }
      }
      const { error } = await supabase
        .from('consultation_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
    },
    [table],
  )

  return { ...table, save }
}

/* ------------------------------- Appointments ----------------------------- */

const fetchAppointments = async (): Promise<Appointment[]> => {
  const { data, error } = await supabase!
    .from('appointments')
    .select('id, reference, matter_id, client_id, title, mode, scheduled_at, duration_minutes, location_label, status, pic')
    .order('scheduled_at', { ascending: true })
    .limit(300)
  if (error) throw new Error(error.message)
  return (data ?? []).map(mapAppointment)
}

let apptSeq = 0

export function useAdminAppointments() {
  const table = useOpsTable('appointments', fetchAppointments, seedAppointments)

  const create = useCallback(
    async (input: Omit<Appointment, 'id' | 'reference'>) => {
      if (!supabase) {
        const row: Appointment = { ...input, id: `apt-new-${++apptSeq}`, reference: `DEMO-JDW-${300 + apptSeq}` }
        table.setRows((prev) => [...prev, row])
        return { ok: true as const, row }
      }
      const reference = `JDW-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`
      const { data, error } = await supabase
        .from('appointments')
        .insert({
          reference,
          matter_id: input.matterId || null,
          client_id: input.clientId || null,
          title: input.title,
          mode: input.mode,
          scheduled_at: new Date(input.scheduledAt).toISOString(),
          duration_minutes: input.durationMinutes,
          location_label: input.locationLabel,
          status: input.status,
          pic: input.PIC,
        })
        .select()
        .single()
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const, row: mapAppointment(data) }
    },
    [table],
  )

  const confirm = useCallback(
    async (id: string) => {
      if (!supabase) {
        table.setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'terjadwal' } : r)))
        return { ok: true as const }
      }
      const { error } = await supabase
        .from('appointments')
        .update({ status: 'terjadwal', updated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
    },
    [table],
  )

  return { ...table, create, confirm }
}
