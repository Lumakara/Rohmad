/**
 * Lapisan data monitoring (Putaran 17).
 *
 * Prinsip: jujur soal sumber data.
 * - `mode` selalu dilaporkan: 'live' (Supabase), 'local' (fallback lokal),
 *   'mock' (data contoh lokal saat Supabase tidak dikonfigurasi).
 * - Tiket: baca dari client_tickets bila ada; mutasi menulis ke Supabase dan
 *   di-rollback bila gagal (optimistic update).
 * - Health ping & chat log: di browser; tanpa secret apa pun.
 */
import { useCallback, useEffect, useState } from 'react'
import { demoTickets, type DemoTicket, type TicketStatus } from '../data/platform'
import { isSupabaseConfigured, supabase } from './supabase'

export type DataMode = 'live' | 'mock' | 'local'
/** Status koneksi realtime: live (postgres_changes), polling, atau demo lokal. */
export type RealtimeState = 'live' | 'polling' | 'demo'

export interface ApiHealthRow {
  id: string
  provider: 'gemini_chat' | 'chatgpt_3'
  httpStatus: number | null
  latencyMs: number | null
  isFallback: boolean
  errorMessage: string | null
  checkedAt: string
}

export interface ChatLogRow {
  id: string
  question: string
  provider: string | null
  isFallback: boolean
  latencyMs: number | null
  createdAt: string
}

export interface TicketPatch {
  status?: TicketStatus
  priority?: DemoTicket['priority']
  assignedTo?: string | null
  notes?: string
}

const HEALTH_KEY = 'sapahukum:api-health'
const CHAT_LOG_KEY = 'sapahukum:chat-logs'
const TOGGLES_KEY = 'sapahukum:provider-toggles'
const AUDIT_KEY = 'sapahukum:audit-log'

export const NEOXR_PRIMARY = 'https://api.neoxr.eu/run/R29vZ2xlIEdlbWluaSBDaGF0'
export const NEOXR_FALLBACK = 'https://api.neoxr.eu/run/Q2hhdCBHUFQtMw=='

const newRow = (provider: ApiHealthRow['provider']): ApiHealthRow => ({
  id: `ping-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  provider,
  httpStatus: null,
  latencyMs: null,
  isFallback: false,
  errorMessage: null,
  checkedAt: new Date().toISOString(),
})

function saveRows(rows: ApiHealthRow[]) {
  const next = [...rows, ...readHealthRows()].slice(0, 60)
  try {
    localStorage.setItem(HEALTH_KEY, JSON.stringify(next))
  } catch {
    /* diabaikan */
  }
}

export function readHealthRows(): ApiHealthRow[] {
  try {
    const raw = localStorage.getItem(HEALTH_KEY)
    return raw ? (JSON.parse(raw) as ApiHealthRow[]) : []
  } catch {
    return []
  }
}

/**
 * Pemeriksaan kesehatan API.
 * Jalur utama: Edge Function `chat-proxy` (satu-satunya tempat API key).
 * Tanpa proxy, browser mencoba endpoint langsung TANPA key dan hasilnya
 * dilaporkan apa adanya (biasanya gagal) alih-alih status palsu.
 */
export async function runHealthCheck(): Promise<ApiHealthRow[]> {
  const { functionsEndpoint } = await import('./supabase')
  const endpoint = functionsEndpoint()
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

  if (endpoint && anonKey) {
    const started = performance.now()
    try {
      const res = await fetch(`${endpoint}/chat-proxy`, {
        method: 'POST',
        signal: AbortSignal.timeout(30000),
        headers: {
          'Content-Type': 'application/json',
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Tes koneksi: balas singkat "ok".' }],
        }),
      })
      const elapsed = Math.round(performance.now() - started)
      const data = (await res.json().catch(() => null)) as
        | {
            provider?: ApiHealthRow['provider']
            fallback?: boolean
            latencyMs?: number
            error?: string
            attempts?: { provider: ApiHealthRow['provider']; status: number | null; error: string | null }[]
          }
        | null
      if (res.ok && data?.provider) {
        const row: ApiHealthRow = {
          ...newRow(data.provider),
          httpStatus: 200,
          latencyMs: data.latencyMs ?? elapsed,
          isFallback: Boolean(data.fallback),
        }
        saveRows([row])
        return [row]
      }
      const attempts = data?.attempts ?? []
      const rows = attempts.length
        ? attempts.map((a) => ({
            ...newRow(a.provider),
            httpStatus: a.status,
            errorMessage: a.error,
          }))
        : [{ ...newRow('gemini_chat'), httpStatus: res.status, errorMessage: data?.error ?? `Proxy HTTP ${res.status}` }]
      saveRows(rows)
      return rows
    } catch (err) {
      const row: ApiHealthRow = {
        ...newRow('gemini_chat'),
        latencyMs: Math.round(performance.now() - started),
        errorMessage:
          err instanceof Error && err.name === 'TimeoutError'
            ? 'Timeout menunggu proxy (30 dtk).'
            : 'Edge Function belum di-deploy atau tidak dapat dihubungi.',
      }
      saveRows([row])
      return [row]
    }
  }

  // Tanpa Supabase: coba langsung, tanpa API key. Hasil dicatat jujur.
  const rows = await Promise.all(
    (['gemini_chat', 'chatgpt_3'] as const).map(async (provider) => {
      const row = newRow(provider)
      const started = performance.now()
      try {
        const res = await fetch(
          `${provider === 'gemini_chat' ? NEOXR_PRIMARY : NEOXR_FALLBACK}?q=${encodeURIComponent('ping')}`,
          { signal: AbortSignal.timeout(15000) },
        )
        row.httpStatus = res.status
        row.latencyMs = Math.round(performance.now() - started)
        const type = res.headers.get('content-type') ?? ''
        if (!type.includes('application/json')) {
          row.errorMessage = 'API key hanya ada di server; browser tidak bisa memverifikasi provider.'
        }
      } catch {
        row.latencyMs = Math.round(performance.now() - started)
        row.errorMessage = 'Tidak dapat menghubungi provider dari browser.'
      }
      return row
    }),
  )
  saveRows(rows)
  return rows
}

/** Ringkasan uptime/fallback/latensi dari baris log terbaru. */
export function summarizeHealth(rows: ApiHealthRow[]) {
  const total = rows.length
  const ok = rows.filter((r) => r.httpStatus === 200 && !r.errorMessage).length
  const fallback = rows.filter((r) => r.isFallback).length
  const latencies = rows.map((r) => r.latencyMs).filter((n): n is number => typeof n === 'number')
  const avg = latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : null
  const sorted = [...latencies].sort((a, b) => a - b)
  const p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] : null
  return {
    total,
    uptime: total ? Math.round((ok / total) * 100) : null,
    fallbackRate: total ? Math.round((fallback / total) * 100) : null,
    errorRate: total ? Math.round(((total - ok) / total) * 100) : null,
    fallbackCount: fallback,
    avgLatency: avg,
    p95Latency: p95,
    lastError: rows.find((r) => r.errorMessage)?.errorMessage ?? null,
    lastChecked: rows[0]?.checkedAt ?? null,
  }
}

/** statistik per provider: latensi sparkline, p95, rata-rata, error rate, fallback. */
export function providerStats(rows: ApiHealthRow[], provider: ApiHealthRow['provider']) {
  const mine = rows.filter((r) => r.provider === provider)
  const lat = mine.map((r) => r.latencyMs).filter((n): n is number => typeof n === 'number')
  const sorted = [...lat].sort((a, b) => a - b)
  const errors = mine.filter((r) => r.httpStatus !== 200 || r.errorMessage).length
  return {
    checks: mine.length,
    spark: mine.slice(0, 20).map((r) => r.latencyMs ?? 0).reverse(),
    p95: sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] : null,
    avg: lat.length ? Math.round(lat.reduce((a, b) => a + b, 0) / lat.length) : null,
    errorRate: mine.length ? Math.round((errors / mine.length) * 100) : null,
    fallback: mine.filter((r) => r.isFallback).length,
    lastError: mine.find((r) => r.errorMessage)?.errorMessage ?? null,
  }
}

/* ------------------------------ Kill switch ------------------------------ */
export type ProviderToggles = { gemini_chat: boolean; chatgpt_3: boolean }

export function readToggles(): ProviderToggles {
  try {
    const raw = localStorage.getItem(TOGGLES_KEY)
    return raw ? (JSON.parse(raw) as ProviderToggles) : { gemini_chat: true, chatgpt_3: true }
  } catch {
    return { gemini_chat: true, chatgpt_3: true }
  }
}

export function writeToggles(next: ProviderToggles) {
  try {
    localStorage.setItem(TOGGLES_KEY, JSON.stringify(next))
  } catch {
    /* diabaikan */
  }
}

/* -------------------------------- Chat logs ------------------------------- */
export async function logChat(entry: Omit<ChatLogRow, 'id' | 'createdAt'>) {
  const row: ChatLogRow = { ...entry, id: `log-${Date.now()}`, createdAt: new Date().toISOString() }
  try {
    const prev = readChatLogs()
    localStorage.setItem(CHAT_LOG_KEY, JSON.stringify([row, ...prev].slice(0, 80)))
  } catch {
    /* diabaikan */
  }
}

export function readChatLogs(): ChatLogRow[] {
  try {
    const raw = localStorage.getItem(CHAT_LOG_KEY)
    return raw ? (JSON.parse(raw) as ChatLogRow[]) : []
  } catch {
    return []
  }
}

/** Masking privasi: email, telepon, dan kode referensi disamarkan. */
export function maskSensitive(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, (m) => `${m.slice(0, 2)}***@${m.split('@')[1]?.split('.')[0] ?? ''}***`)
    .replace(/(\+62|62|0)8\d{7,11}/g, (m) => `${m.slice(0, 4)}****${m.slice(-3)}`)
    .replace(/\bSH-\d{4,8}\b/g, (m) => `${m.slice(0, 3)}••${m.slice(-2)}`)
}

/* -------------------------------- Audit log ------------------------------- */
export interface AuditEntry {
  id: string
  actor: string
  action: string
  detail: string
  at: string
}

export function readAudit(): AuditEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_KEY)
    return raw ? (JSON.parse(raw) as AuditEntry[]) : []
  } catch {
    return []
  }
}

export function pushAudit(entry: Omit<AuditEntry, 'id' | 'at'>) {
  const row: AuditEntry = { ...entry, id: `audit-${Date.now()}`, at: new Date().toISOString() }
  try {
    localStorage.setItem(AUDIT_KEY, JSON.stringify([row, ...readAudit()].slice(0, 100)))
  } catch {
    /* diabaikan */
  }
}

/* ---------------------------------- Tiket --------------------------------- */
const mapRow = (r: Record<string, unknown>): DemoTicket =>
  ({
    id: r.id,
    customerCode: r.customer_code,
    clientName: r.client_name,
    category: r.category,
    status: r.status,
    priority: r.priority,
    assignedTo: r.assigned_to,
    notes: r.notes ?? '',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }) as DemoTicket

const toDbPatch = (p: TicketPatch) => ({
  ...(p.status !== undefined ? { status: p.status } : {}),
  ...(p.priority !== undefined ? { priority: p.priority } : {}),
  ...(p.assignedTo !== undefined ? { assigned_to: p.assignedTo } : {}),
  ...(p.notes !== undefined ? { notes: p.notes } : {}),
  updated_at: new Date().toISOString(),
})

/** Penomoran channel realtime (module-level): tiap hook instance butuh topik unik. */
let ticketChannelSeq = 0

export function useTickets() {
  const [rows, setRows] = useState<DemoTicket[]>(() => demoTickets)
  const [mode, setMode] = useState<DataMode>(isSupabaseConfigured ? 'live' : 'mock')
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [lastError, setLastError] = useState<string | null>(null)
  const [subscribed, setSubscribed] = useState(false)

  const refresh = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    const { data, error } = await supabase
      .from('client_tickets')
      .select('id, customer_code, client_name, category, status, priority, assigned_to, notes, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(200)
    if (!error && data) {
      setRows(data.map(mapRow))
      setMode('live')
      setLastError(null)
    } else {
      setMode('local')
      setLastError(error?.message ?? 'Tidak dapat membaca client_tickets')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    // Ditunda satu tick agar setState tidak berjalan sinkron di dalam effect.
    const id = window.setTimeout(() => void refresh(), 0)
    return () => window.clearTimeout(id)
  }, [refresh])

  /* Ultra-realtime: postgres_changes pada client_tickets → tarik ulang baris.
     Topik unik per instance: Supabase memakai ulang channel bertopik sama dan
     `.on()` setelah `subscribe()` melempar error (hook dipakai di banyak komponen). */
  useEffect(() => {
    if (!supabase) return
    const client = supabase
    const channel = client
      .channel(`admin-tickets-${++ticketChannelSeq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'client_tickets' }, () => void refresh())
      .subscribe((status) => setSubscribed(status === 'SUBSCRIBED'))
    return () => {
      setSubscribed(false)
      void client.removeChannel(channel)
    }
  }, [refresh])

  /* Polling adaptif saat realtime belum aktif; pause kalau tab tersembunyi. */
  useEffect(() => {
    if (!supabase || subscribed) return
    let id: number | undefined
    const tick = () => {
      if (document.visibilityState === 'visible') void refresh()
      id = window.setTimeout(tick, document.hidden ? 120_000 : 45_000)
    }
    id = window.setTimeout(tick, 45_000)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      if (id) window.clearTimeout(id)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [subscribed, refresh])

  /* Event manual dari drawer/aksi cepat. */
  useEffect(() => {
    const onRefresh = () => void refresh()
    window.addEventListener('sapahukum:refresh-tickets', onRefresh)
    return () => window.removeEventListener('sapahukum:refresh-tickets', onRefresh)
  }, [refresh])

  const realtimeState: RealtimeState = !isSupabaseConfigured ? 'demo' : subscribed ? 'live' : 'polling'

  /** Optimistic update + rollback bila Supabase menolak. */
  const updateTicket = useCallback(
    async (id: string, patch: TicketPatch, actor = 'admin') => {
      const before = rows
      setRows((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t)),
      )
      if (!supabase) {
        pushAudit({ actor, action: 'ubah tiket', detail: `${id}: ${JSON.stringify(patch)} (lokal)` })
        return { ok: true as const }
      }
      const { error } = await supabase.from('client_tickets').update(toDbPatch(patch)).eq('id', id)
      if (error) {
        setRows(before)
        setLastError(error.message)
        return { ok: false as const, error: error.message }
      }
      setLastError(null)
      pushAudit({ actor, action: 'ubah tiket', detail: `${id}: ${JSON.stringify(patch)}` })
      return { ok: true as const }
    },
    [rows],
  )

  const createTicket = useCallback(
    async (
      input: Omit<DemoTicket, 'id' | 'createdAt' | 'updatedAt' | 'notes'> & { notes?: string },
    ): Promise<{ ok: boolean; error?: string }> => {
      const now = new Date().toISOString()
      const local: DemoTicket = {
        id: `tkt-${Date.now()}`,
        notes: input.notes ?? '',
        createdAt: now,
        updatedAt: now,
        ...input,
      }
      if (!supabase) {
        setRows((prev) => [local, ...prev])
        pushAudit({ actor: 'admin', action: 'buat tiket', detail: `${input.customerCode} (lokal)` })
        return { ok: true }
      }
      const { data, error } = await supabase
        .from('client_tickets')
        .insert({
          customer_code: input.customerCode,
          client_name: input.clientName,
          category: input.category,
          status: input.status,
          priority: input.priority,
          assigned_to: input.assignedTo,
          notes: input.notes ?? '',
        })
        .select()
        .single()
      if (error) {
        setLastError(error.message)
        return { ok: false, error: error.message }
      }
      setRows((prev) => [mapRow(data), ...prev])
      pushAudit({ actor: 'admin', action: 'buat tiket', detail: input.customerCode })
      return { ok: true }
    },
    [],
  )

  return { rows, mode, loading, lastError, refresh, updateTicket, createTicket, realtimeState }
}

/* --------------------------- Hooks kecil lain ---------------------------- */
export function useAudit() {
  const [entries, setEntries] = useState<AuditEntry[]>(() => readAudit())
  const reload = useCallback(() => setEntries(readAudit()), [])
  useEffect(() => {
    const id = window.setTimeout(reload, 0)
    return () => window.clearTimeout(id)
  }, [reload])
  return { entries, reload }
}

export function useProviderToggles() {
  const [toggles, setToggles] = useState<ProviderToggles>(readToggles)
  const toggle = useCallback((key: keyof ProviderToggles) => {
    setToggles((prev) => {
      const next = { ...prev, [key]: !prev[key] }
      writeToggles(next)
      pushAudit({ actor: 'admin', action: 'kill-switch', detail: `${key} → ${next[key] ? 'aktif' : 'nonaktif'}` })
      return next
    })
  }, [])
  return { toggles, toggle }
}

/** id unik untuk auto-generate kode tiket berikutnya (SH-XXXX). */
export function nextTicketCode(rows: DemoTicket[]): string {
  const max = rows.reduce((m, t) => {
    const n = Number(t.customerCode.replace(/\D/g, ''))
    return Number.isFinite(n) ? Math.max(m, n) : m
  }, 1000)
  return `SH-${max + 1}`
}

/** SLA: tenggat default 72 jam sejak dibuat; status berdasarkan sisa waktu. */
export const SLA_HOURS = 72
export function slaOf(t: DemoTicket) {
  const deadline = new Date(t.createdAt).getTime() + SLA_HOURS * 36e5
  const remaining = deadline - Date.now()
  if (t.status === 'Selesai') return { state: 'Selesai', tone: 'done' as const, remaining }
  if (remaining < 0) return { state: 'Terlambat', tone: 'danger' as const, remaining }
  if (remaining < 12 * 36e5) return { state: 'Mendekati Batas', tone: 'wait' as const, remaining }
  return { state: 'Aman', tone: 'done' as const, remaining }
}
