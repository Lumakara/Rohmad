/**
 * Lapisan data monitoring (Putaran 17).
 *
 * Prinsip: jujur soal sumber data.
 * - `mode` selalu dilaporkan: 'local' (fallback lokal) atau 'mock' (data contoh).
 * - Tiket: baca/mutasi state lokal. Tidak ada klien database di browser.
 * - Health ping & chat log: di browser; tanpa secret apa pun.
 */
import { useCallback, useEffect, useState } from 'react'
import { demoTickets, type DemoTicket, type TicketStatus } from '../data/platform'

export type DataMode = 'live' | 'mock' | 'local'
/** Status koneksi realtime: polling, atau demo lokal. */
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

const HEALTH_KEY = 'rohmad:api-health'
const CHAT_LOG_KEY = 'rohmad:chat-logs'
const TOGGLES_KEY = 'rohmad:provider-toggles'
const AUDIT_KEY = 'rohmad:audit-log'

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
 * Pemeriksaan kesehatan API lewat proxy backend (`GET /api/neoxr/ping`).
 * API key Neoxr tetap di server; browser hanya menerima status.
 */
export async function runHealthCheck(): Promise<ApiHealthRow[]> {
  const started = performance.now()
  const res = await fetch('/api/neoxr/ping', {
    credentials: 'include',
    signal: AbortSignal.timeout(20_000),
    headers: { accept: 'application/json' },
  })
  const latencyMs = Math.round(performance.now() - started)
  const body = (await res.json().catch(() => ({}))) as {
    ok?: boolean
    provider?: 'gemini_chat' | 'chatgpt_3'
    error?: string
  }
  const provider = body.provider ?? 'gemini_chat'
  const row = newRow(provider)
  row.httpStatus = res.status
  row.latencyMs = latencyMs
  row.isFallback = provider === 'chatgpt_3'
  if (!res.ok || body.ok === false) {
    row.errorMessage = body.error ?? `Proxy AI gagal (${res.status})`
  }
  saveRows([row])
  return [row]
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
/* ---------------------------------- Audit --------------------------------- */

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

export function useTickets() {
  const [rows, setRows] = useState<DemoTicket[]>(() => demoTickets)
  const [mode] = useState<DataMode>('local')
  const [loading] = useState(false)
  const [lastError] = useState<string | null>(null)

  const refresh = useCallback(async () => {}, [])

  useEffect(() => {
    const onRefresh = () => void refresh()
    window.addEventListener('rohmad:refresh-tickets', onRefresh)
    return () => window.removeEventListener('rohmad:refresh-tickets', onRefresh)
  }, [refresh])

  const realtimeState: RealtimeState = 'demo'

  /** Optimistic update; state sudah lokal, jadi langsung commit. */
  const updateTicket = useCallback(
    async (id: string, patch: TicketPatch, actor = 'admin') => {
      setRows((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t)),
      )
      pushAudit({ actor, action: 'ubah tiket', detail: `${id}: ${JSON.stringify(patch)} (lokal)` })
      return { ok: true as const }
    },
    [],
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
      setRows((prev) => [local, ...prev])
      pushAudit({ actor: 'admin', action: 'buat tiket', detail: `${input.customerCode} (lokal)` })
      return { ok: true }
    },
    [],
  )

  return { rows, mode, loading, lastError, refresh, updateTicket, createTicket, realtimeState }
}
