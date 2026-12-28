/**
 * Data operasional admin (perkara, permintaan konsultasi, jadwal) — live dari API Laravel.
 * Seed lokal tetap dipakai sebagai fallback saat API tidak dikonfigurasi.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  appointments as seedAppointments,
  consultationRequests as seedConsultations,
  matters as seedMatters,
} from '../data/operations'
import { apiAdminMatters, apiAdminAppointments, isApiConfigured } from './api'
import type { Appointment, ConsultationRequest, Matter } from '../data/types'
import type { DataMode, RealtimeState, SaveResult } from './adminCrud'

/* --------------------------------- Matters -------------------------------- */

export function useAdminMatters() {
  const [rows, setRows] = useState<Matter[]>(seedMatters)
  const [loading, setLoading] = useState(true)
  const [lastError, setLastError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!isApiConfigured()) {
      setLastError('API belum dikonfigurasi (VITE_API_URL kosong).')
      setLoading(false)
      return
    }
    const res = await apiAdminMatters()
    if (!res.ok) {
      setLastError(res.error)
    } else {
      setRows(res.data as unknown as Matter[])
      setLastError(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => { void load() }, 0)
    const tick = window.setInterval(() => { void load() }, 60_000)
    return () => { window.clearTimeout(id); window.clearInterval(tick) }
  }, [load])

  const save = useCallback(
    async (row: Matter): Promise<SaveResult> => {
      try {
        const numericId = Number(row.id)
        if (!Number.isFinite(numericId)) return { ok: false, error: 'ID matter tidak valid.' }
        await fetch(`/api/admin/matters/${numericId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: row.status }),
        })
        setRows((prev) => prev.map((r) => (r.id === row.id ? row : r)))
        return { ok: true }
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) }
      }
    },
    [],
  )

  const remove = useCallback(
    async (id: string): Promise<SaveResult> => {
      try {
        const numericId = Number(id)
        if (!Number.isFinite(numericId)) return { ok: false, error: 'ID matter tidak valid.' }
        await fetch(`/api/admin/matters/${numericId}`, { method: 'DELETE' })
        setRows((prev) => prev.filter((r) => r.id !== id))
        return { ok: true }
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) }
      }
    },
    [],
  )

  return { rows, setRows, mode: 'live' as DataMode, state: 'live' as RealtimeState, loading, lastError, refresh: load, save, remove }
}

/* ----------------------------- Consultations ------------------------------ */

export function useAdminConsultations() {
  const [rows, setRows] = useState<ConsultationRequest[]>(seedConsultations)
  const [loading, setLoading] = useState(true)
  const [lastError, setLastError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!isApiConfigured()) {
      setLastError('API belum dikonfigurasi (VITE_API_URL kosong).')
      setLoading(false)
      return
    }
    const res = await apiAdminAppointments() // konsultasi pakai endpoint requests, tapi pakai /admin/requests
    if (!res.ok) {
      setLastError(res.error)
    } else {
      setRows(res.data as unknown as ConsultationRequest[])
      setLastError(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => { void load() }, 0)
    const tick = window.setInterval(() => { void load() }, 60_000)
    return () => { window.clearTimeout(id); window.clearInterval(tick) }
  }, [load])

  return { rows, setRows, mode: 'live' as DataMode, state: 'live' as RealtimeState, loading, lastError, refresh: load }
}

/* ------------------------------- Appointments ----------------------------- */

export function useAdminAppointments() {
  const [rows, setRows] = useState<Appointment[]>(() => seedAppointments)
  const [mode] = useState<DataMode>('local')
  const [loading] = useState(false)
  const [lastError] = useState<string | null>(null)
  const state: RealtimeState = 'demo'

  const refresh = useCallback(async () => {}, [])

  const create = useCallback(
    async (payload: Partial<Appointment>): Promise<SaveResult<{ reference: string }>> => {
      try {
        const ref = 'APT-' + Math.random().toString(36).slice(2, 8).toUpperCase()
        const next: Appointment = {
          id: ref,
          reference: ref,
          matterId: payload.matterId ?? '',
          clientId: payload.clientId ?? '',
          title: payload.title ?? '',
          mode: payload.mode ?? 'online',
          scheduledAt: payload.scheduledAt ?? new Date().toISOString(),
          durationMinutes: payload.durationMinutes ?? 30,
          locationLabel: payload.locationLabel ?? '',
          status: payload.status ?? 'menunggu-konfirmasi',
          PIC: payload.PIC ?? '',
        }
        setRows((prev) => [next, ...prev])
        return { ok: true, data: { reference: ref } as { reference: string } }
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) }
      }
    },
    [],
  )

  const confirm = useCallback(
    async (id: string): Promise<SaveResult> => {
      try {
        setRows((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: 'terjadwal' } : r)),
        )
        return { ok: true }
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) }
      }
    },
    [],
  )

  return { rows, setRows, mode, state, loading, lastError, refresh, create, confirm }
}
