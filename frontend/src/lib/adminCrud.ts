/**
 * Data admin yang bisa diubah (Putaran 20B).
 *
 * Sumber data: seed lokal + localStorage. Tidak ada klien database di browser;
 * otorisasi dan persistensi canonical tetap di backend Laravel.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiAdminClients, apiAdminClientsUpdate, apiAdminClientsDelete, apiAdminRequests, apiAdminArticles, isApiConfigured } from './api'
import type { AdminClient as ApiAdminClient } from './api'
import { clients as seedClients } from '../data/operations'
import { advocates as seedAdvocates } from '../data/team'
import { articles as seedArticles } from '../data/articles'
import { services as seedServices } from '../data/services'
import type { Article, Client, Service } from '../data/types'

export type DataMode = 'live' | 'mock' | 'local'
export type RealtimeState = 'live' | 'polling' | 'demo'

/* ------------------------------- Tipe baris ------------------------------- */

export interface AdminClientRow {
  id: string
  reference: string
  displayName: string
  type: Client['type']
  clientSince: string
  accountEmailLabel: string
  activeMatters: number
}

export interface AdminAdvocateRow {
  id: string
  displayName: string
  initials: string
  specialization: string
  capacity: number
  isActive: boolean
  avatarUrl: string
}

export interface AdminRequestRow {
  id: string
  kind: 'konsultasi' | 'tiket'
  reference: string
  subject: string
  clientName: string
  contactChannel: string
  status: string
  priority: string | null
  assignedTo: number | null
  notes: string | null
  createdAt: string | null
}

export type InvoiceStatus = 'pending' | 'paid' | 'expired'

export interface InvoiceRow {
  id: string
  reference: string
  clientId: string | null
  clientName: string
  matterRef: string
  amount: number
  status: InvoiceStatus
  qrUrl: string
  invoiceUrl: string
  items: { label: string; qty: number; price: number }[]
  issuedAt: string
  paidAt: string | null
}

export interface AdminArticleRow {
  slug: string
  title: string
  category: string
  excerpt: string
  body: Article['body']
  authorName: string
  status: 'draft' | 'publish'
  coverUrl: string
  keywords: string[]
  readingMinutes: number
  publishedAt: string | null
}

export interface AdminServiceRow {
  slug: string
  title: string
  categoryId: string
  tagline: string
  summary: string
  commonSituations: string[]
  scope: string[]
  steps: Service['steps']
  preparation: string[]
  priceFrom: number | null
  keywords: string[]
  popular: boolean
  status: 'draft' | 'publish'
}

/* --------------------------------- Seed ---------------------------------- */

const seedClientRows: AdminClientRow[] = seedClients.map((c) => ({
  id: c.id,
  reference: c.reference,
  displayName: c.displayName,
  type: c.type,
  clientSince: c.clientSince,
  accountEmailLabel: c.accountEmailLabel,
  activeMatters: c.activeMatters,
}))

const seedAdvocateRows: AdminAdvocateRow[] = seedAdvocates.map((a) => ({
  id: a.id,
  displayName: a.displayName,
  initials: a.initials,
  specialization: a.focus,
  capacity: 6,
  isActive: a.availability !== 'tidak-bertugas',
  avatarUrl: '',
}))

const seedArticleRows: AdminArticleRow[] = seedArticles.map((a) => ({
  slug: a.slug,
  title: a.title,
  category: a.category,
  excerpt: a.excerpt,
  body: a.body,
  authorName: a.authorName,
  status: 'publish',
  coverUrl: '',
  keywords: a.keywords,
  readingMinutes: a.readingMinutes,
  publishedAt: a.publishedAt,
}))

const seedServiceRows: AdminServiceRow[] = seedServices.map((s) => ({
  slug: s.slug,
  title: s.title,
  categoryId: s.categoryId,
  tagline: s.tagline,
  summary: s.summary,
  commonSituations: s.commonSituations,
  scope: s.scope,
  steps: s.steps,
  preparation: s.preparation,
  priceFrom: s.priceFrom,
  keywords: s.keywords,
  popular: s.popular ?? false,
  status: 'publish',
}))

const seedInvoiceRows: InvoiceRow[] = []

/* ------------------------------- Storage key ------------------------------ */

const LOCAL_KEY = 'rohmad:admin-crud'

interface LocalCache {
  clients: AdminClientRow[]
  advocates: AdminAdvocateRow[]
  articles: AdminArticleRow[]
  invoices: InvoiceRow[]
  services: AdminServiceRow[]
}

function readLocal(): LocalCache {
  const base: LocalCache = {
    clients: seedClientRows,
    advocates: seedAdvocateRows,
    articles: seedArticleRows,
    invoices: seedInvoiceRows,
    services: seedServiceRows,
  }
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw) as Partial<LocalCache>
    return {
      clients: parsed.clients ?? base.clients,
      advocates: parsed.advocates ?? base.advocates,
      articles: parsed.articles ?? base.articles,
      invoices: parsed.invoices ?? base.invoices,
      services: parsed.services ?? base.services,
    }
  } catch {
    return base
  }
}

function writeLocal(data: LocalCache) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data))
  } catch {
    /* mode privat */
  }
}

/* ------------------------------ Hook generik ------------------------------ */

export type SaveResult<T = unknown> = { ok: true; data?: T } | { ok: false; error: string }

/** State tabel admin: seed lokal + localStorage. Mode selalu 'local'. */
function useCrudTable<T>(fallback: T[]) {
  const [rows, setRows] = useState<T[]>(() => fallback)
  const [mode] = useState<DataMode>('local')
  const [loading] = useState(false)
  const [lastError] = useState<string | null>(null)
  const refresh = useCallback(async () => {}, [])
  const state: RealtimeState = 'demo'
  return { rows, setRows, mode, state, loading, lastError, refresh }
}

/** id seed lokal berprefix (cli-001, adv-01, …) — dipakai untuk bedakan baru/lama. */
const isSeedId = (id: string) => /^[a-z]+-\d/i.test(id)

/* ------------------------------- Clients ---------------------------------- */

/**
 * Daftar klien dari backend Laravel (/admin/clients) — sumber tunggal.
 * Tidak ada lagi seed lokal: klien lahir hanya dari login user.
 * `save` tidak lagi memakai POST /admin/clients (backend 403); create tidak
 * tersedia lewat UI. Edit pakai PUT, hapus pakai DELETE.
 */
export function useAdminClients() {
  const [rows, setRows] = useState<AdminClientRow[]>([])
  const [loading, setLoading] = useState(true)
  const [lastError, setLastError] = useState<string | null>(null)
  const [mode] = useState<DataMode>('live')
  const state: RealtimeState = 'live'

  const load = useCallback(async () => {
    if (!isApiConfigured()) {
      setLastError('API belum dikonfigurasi (VITE_API_URL kosong).')
      setLoading(false)
      return
    }
    const res = await apiAdminClients()
    if (!res.ok) {
      setLastError(res.error)
    } else {
      setRows(res.data.map((c: ApiAdminClient) => ({
        id: String(c.id),
        reference: c.reference,
        displayName: c.displayName || c.name,
        type: c.type,
        clientSince: c.clientSince ?? '',
        accountEmailLabel: c.accountEmailLabel ?? '',
        activeMatters: c.activeMatters ?? 0,
      })))
      setLastError(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => { void load() }, 0)
    const tick = window.setInterval(() => { void load() }, 60_000)
    return () => {
      window.clearTimeout(id)
      window.clearInterval(tick)
    }
  }, [load])

  /** Edit klien lewat PUT /admin/clients/{id}. */
  const save = useCallback(
    async (row: AdminClientRow): Promise<SaveResult> => {
      if (!isApiConfigured()) return { ok: false, error: 'Backend API belum dikonfigurasi.' }
      const numericId = Number(row.id)
      if (!Number.isFinite(numericId)) return { ok: false, error: 'ID klien tidak valid.' }
      const res = await apiAdminClientsUpdate(numericId, {
        display_name: row.displayName,
        type: row.type,
        account_email_label: row.accountEmailLabel,
      })
      if (!res.ok) return { ok: false, error: res.error }
      setRows((prev) =>
        prev.map((r) => (r.id === row.id ? { ...row, displayName: res.data?.displayName ?? row.displayName } : r)),
      )
      return { ok: true }
    },
    [],
  )

  /** Hapus klien lewat DELETE /admin/clients/{id} (tetap diizinkan semua role). */
  const remove = useCallback(
    async (id: string): Promise<SaveResult> => {
      if (!isApiConfigured()) return { ok: false, error: 'Backend API belum dikonfigurasi.' }
      const res = await apiAdminClientsDelete(Number(id))
      if (!res.ok) return { ok: false, error: res.error }
      setRows((prev) => prev.filter((r) => r.id !== id))
      return { ok: true }
    },
    [],
  )

  return { rows, setRows, mode, state, loading, lastError, refresh: load, save, remove }
}

/* -------------------------------- Requests --------------------------------- */

/**
 * Permintaan gabungan (konsultasi + tiket) dari GET /admin/requests.
 * Sumber tunggal untuk section "Permintaan" dashboard admin.
 */
export function useAdminRequests() {
  const [rows, setRows] = useState<AdminRequestRow[]>([])
  const [loading, setLoading] = useState(true)
  const [lastError, setLastError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!isApiConfigured()) {
      setLastError('API belum dikonfigurasi (VITE_API_URL kosong).')
      setLoading(false)
      return
    }
    const res = await apiAdminRequests()
    if (!res.ok) {
      setLastError(res.error)
    } else {
      setRows(res.data.map((r) => ({
        id: String(r.id),
        kind: r.kind,
        reference: r.reference,
        subject: r.subject,
        clientName: r.clientName,
        contactChannel: r.contactChannel,
        status: r.status,
        priority: r.priority,
        assignedTo: r.assignedTo,
        notes: r.notes,
        createdAt: r.createdAt,
      })))
      setLastError(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => { void load() }, 0)
    const tick = window.setInterval(() => { void load() }, 60_000)
    return () => {
      window.clearTimeout(id)
      window.clearInterval(tick)
    }
  }, [load])

  return { rows, setRows, loading, lastError, refresh: load }
}

/* ------------------------------- Advocates -------------------------------- */

export function useAdminAdvocates() {
  const cache = useMemo(() => readLocal(), [])
  const table = useCrudTable<AdminAdvocateRow>(cache.advocates)

  const save = useCallback(
    async (row: AdminAdvocateRow): Promise<SaveResult> => {
      table.setRows((prev) => {
        const exists = prev.some((r) => r.id === row.id)
        const next = exists ? prev.map((r) => (r.id === row.id ? row : r)) : [row, ...prev]
        writeLocal({ ...readLocal(), advocates: next })
        return next
      })
      return { ok: true }
    },
    [table],
  )

  const remove = useCallback(
    async (id: string): Promise<SaveResult> => {
      table.setRows((prev) => {
        const next = prev.filter((r) => r.id !== id)
        writeLocal({ ...readLocal(), advocates: next })
        return next
      })
      return { ok: true }
    },
    [table],
  )

  return { ...table, save, remove }
}

/* -------------------------------- Articles -------------------------------- */

export function useAdminArticles() {
  const [rows, setRows] = useState<AdminArticleRow[]>([])
  const [loading, setLoading] = useState(true)
  const [lastError, setLastError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!isApiConfigured()) {
      setLastError('API belum dikonfigurasi (VITE_API_URL kosong).')
      setLoading(false)
      return
    }
    const res = await apiAdminArticles()
    if (!res.ok) {
      setLastError(res.error)
    } else {
      setRows(res.data.map((r) => ({
        slug: r.slug,
        title: r.title,
        category: r.category,
        excerpt: r.excerpt ?? '',
        body: (r.body ?? []) as AdminArticleRow['body'],
        authorName: r.authorName,
        status: r.status,
        coverUrl: r.coverUrl ?? '',
        keywords: r.keywords ?? [],
        readingMinutes: r.readingMinutes,
        publishedAt: r.publishedAt,
      })))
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
    async (row: AdminArticleRow): Promise<SaveResult> => {
      setRows((prev) => {
        const exists = prev.some((r) => r.slug === row.slug)
        return exists ? prev.map((r) => (r.slug === row.slug ? row : r)) : [row, ...prev]
      })
      return { ok: true }
    },
    [],
  )

  const remove = useCallback(
    async (slug: string): Promise<SaveResult> => {
      setRows((prev) => prev.filter((r) => r.slug !== slug))
      return { ok: true }
    },
    [],
  )

  return { rows, setRows, mode: 'live' as DataMode, state: 'live' as RealtimeState, loading, lastError, refresh: load, save, remove }
}

/* -------------------------------- Invoices -------------------------------- */

export function useAdminInvoices() {
  const cache = useMemo(() => readLocal(), [])
  const table = useCrudTable<InvoiceRow>(cache.invoices)

  const save = useCallback(
    async (row: InvoiceRow): Promise<SaveResult> => {
      table.setRows((prev) => {
        const exists = prev.some((r) => r.id === row.id)
        const next = exists ? prev.map((r) => (r.id === row.id ? row : r)) : [row, ...prev]
        writeLocal({ ...readLocal(), invoices: next })
        return next
      })
      return { ok: true }
    },
    [table],
  )

  const remove = useCallback(
    async (id: string): Promise<SaveResult> => {
      table.setRows((prev) => {
        const next = prev.filter((r) => r.id !== id)
        writeLocal({ ...readLocal(), invoices: next })
        return next
      })
      return { ok: true }
    },
    [table],
  )

  return { ...table, save, remove }
}

/* ------------------------- Masked invoice lookup -------------------------- */

/** Cek status invoice tanpa membuka data klien: hanya awalan nama + ***. */
export async function lookupMaskedInvoice(reference: string) {
  const ref = reference.trim().toUpperCase()
  if (!ref) return { ok: false as const, error: 'Masukkan nomor invoice.' }
  const local = readLocal().invoices.find((i) => i.reference.toUpperCase() === ref)
  if (!local) return { ok: false as const, error: 'Invoice tidak ditemukan.' }
  return {
    ok: true as const,
    invoice: {
      reference: local.reference,
      status: local.status,
      amount: local.amount,
      maskedClient: `${local.clientName.slice(0, 2)}***`,
      updatedAt: local.paidAt ?? local.issuedAt,
    },
  }
}

/** Daftar tiket aktif yang terhubung dengan klien (untuk cegah hapus). */
export function linkedTickets(
  client: AdminClientRow,
  tickets: { customerCode: string; clientName: string; status: string }[],
) {
  const name = client.displayName.toLowerCase()
  const ref = client.reference.toLowerCase()
  return tickets.filter(
    (t) =>
      t.status !== 'Selesai' &&
      (t.clientName.toLowerCase().includes(name) ||
        name.includes(t.clientName.toLowerCase()) ||
        t.customerCode.toLowerCase() === ref),
  )
}

export const invoiceStatusLabel: Record<InvoiceStatus, string> = {
  pending: 'Pending',
  paid: 'Lunas',
  expired: 'Kedaluwarsa',
}

export { isSeedId }
