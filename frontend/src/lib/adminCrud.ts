/**
 * Data admin yang bisa diubah (Putaran 20B).
 *
 * - Dengan Supabase: baca/tulis tabel `clients`, `advocates`, `articles`,
 *   `invoices`; realtime Postgres Changes bila publikasi aktif.
 * - Tanpa Supabase (atau saat query gagal): fallback ke seed lokal agar
 *   prototype tetap berjalan. `mode` selalu dilaporkan jujur.
 * - Row-level security: hanya admin (tabel admin_users) yang bisa menulis.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabase'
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

const LOCAL_KEY = 'sapahukum:admin-crud'
type RealtimeTable = 'clients' | 'advocates' | 'articles' | 'invoices' | 'services'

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

/* ------------------------------- Mappers --------------------------------- */

/* eslint-disable @typescript-eslint/no-explicit-any -- payload Supabase */
const mapClient = (r: any): AdminClientRow => ({
  id: r.id,
  reference: r.reference,
  displayName: r.display_name,
  type: r.type === 'badan-usaha' ? 'badan-usaha' : 'individu',
  clientSince: r.client_since ?? '',
  accountEmailLabel: r.account_email_label ?? '',
  activeMatters: r.active_matters ?? 0,
})

const mapAdvocate = (r: any): AdminAdvocateRow => ({
  id: r.id,
  displayName: r.display_name,
  initials: r.initials ?? '',
  specialization: r.specialization ?? '',
  capacity: r.capacity ?? 6,
  isActive: r.is_active !== false,
  avatarUrl: r.avatar_url ?? '',
})

const mapArticle = (r: any): AdminArticleRow => ({
  slug: r.slug,
  title: r.title,
  category: r.category,
  excerpt: r.excerpt ?? '',
  body: Array.isArray(r.body) ? (r.body as Article['body']) : [],
  authorName: r.author_name ?? '',
  status: r.status === 'publish' ? 'publish' : 'draft',
  coverUrl: r.cover_url ?? '',
  keywords: r.keywords ?? [],
  readingMinutes: r.reading_minutes ?? 3,
  publishedAt: r.published_at ?? null,
})

const mapInvoice = (r: any): InvoiceRow => ({
  id: r.id,
  reference: r.reference,
  clientId: r.client_id ?? null,
  clientName: r.client_name,
  matterRef: r.matter_ref ?? '',
  amount: Number(r.amount ?? 0),
  status: r.status === 'paid' ? 'paid' : r.status === 'expired' ? 'expired' : 'pending',
  qrUrl: r.qr_url ?? '',
  invoiceUrl: r.invoice_url ?? '',
  items: Array.isArray(r.items) ? r.items : [],
  issuedAt: r.issued_at ?? new Date().toISOString(),
  paidAt: r.paid_at ?? null,
})
/* eslint-enable @typescript-eslint/no-explicit-any */

/* --------------------------- Realtime + polling --------------------------- */

/**
 * Status koneksi data admin.
 * - `live`: langganan postgres_changes aktif (Supabase Realtime).
 * - `polling`: tanpa realtime, data ditarik berkala; berhenti saat tab tersembunyi.
 * - `demo`: Supabase tidak dikonfigurasi; memakai seed lokal.
 */

/** id hasil Supabase berupa uuid; id seed lokal berprefix (cli-001, adv-01, …). */
const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id)

/** Penomoran channel realtime: setiap hook instance butuh topik unik. */
let channelSeq = 0

interface UseCrudOptions {
  /** aktifkan langganan realtime (default true) */
  realtime?: boolean
  /** interval polling adaptif saat realtime tidak tersedia (ms) */
  pollMs?: number
}

/**
 * Hook generik: state tabel admin + realtime + polling adaptif.
 * `fetchAll` mengembalikan data dari Supabase (atau throw).
 */
function useCrudTable<T>(
  table: RealtimeTable,
  fetchAll: () => Promise<T[]>,
  fallback: T[],
  { realtime = true, pollMs = 30_000 }: UseCrudOptions = {},
) {
  const [rows, setRows] = useState<T[]>(() => (isSupabaseConfigured ? [] : fallback))
  const [mode, setMode] = useState<DataMode>(isSupabaseConfigured ? 'live' : 'mock')
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [subscribed, setSubscribed] = useState(false)
  const [lastError, setLastError] = useState<string | null>(null)
  const fallbackRef = useRef(fallback)

  const refresh = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    try {
      const data = await fetchAll()
      setRows(data)
      setMode('live')
      setLastError(null)
    } catch (err) {
      setRows(fallbackRef.current)
      setMode('local')
      setLastError(err instanceof Error ? err.message : 'Gagal membaca data')
    } finally {
      setLoading(false)
    }
  }, [fetchAll])

  /* Muat awal. */
  useEffect(() => {
    if (!supabase) return
    const id = window.setTimeout(() => void refresh(), 0)
    return () => window.clearTimeout(id)
  }, [refresh])

  /* Realtime: satu channel per tabel, refetch saat ada perubahan.
     Nama channel harus unik per hook instance: Supabase memakai ulang channel
     bertopik sama, dan `.on()` setelah `subscribe()` melempar error. */
  useEffect(() => {
    if (!supabase || !realtime) return
    const client = supabase
    const channel = client
      .channel(`admin-${table}-${++channelSeq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => void refresh())
      .subscribe((status) => setSubscribed(status === 'SUBSCRIBED'))
    return () => {
      setSubscribed(false)
      void client.removeChannel(channel)
    }
  }, [table, realtime, refresh])

  /* Polling adaptif: hanya saat tab terlihat dan realtime belum aktif. */
  useEffect(() => {
    if (!supabase || realtime || subscribed) return
    let id: number | undefined
    const tick = () => {
      if (document.visibilityState === 'visible') void refresh()
      id = window.setTimeout(tick, document.hidden ? 120_000 : pollMs)
    }
    id = window.setTimeout(tick, pollMs)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      if (id) window.clearTimeout(id)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [realtime, subscribed, refresh, pollMs])

  const state: RealtimeState = !isSupabaseConfigured ? 'demo' : subscribed ? 'live' : 'polling'

  return { rows, setRows, mode, state, loading, lastError, refresh }
}

/* ------------------------------- Clients ---------------------------------- */

const fetchClients = async (): Promise<AdminClientRow[]> => {
  const { data, error } = await supabase!
    .from('clients')
    .select('id, reference, display_name, type, client_since, account_email_label, active_matters')
    .order('created_at', { ascending: false })
    .limit(300)
  if (error) throw new Error(error.message)
  return (data ?? []).map(mapClient)
}

/** CRUD klien. Hapus diblokir bila masih ada tiket aktif terkait (SH-XXXX). */
export function useAdminClients(options?: UseCrudOptions) {
  const cache = useMemo(() => readLocal(), [])
  const table = useCrudTable('clients', fetchClients, cache.clients, options)

  const save = useCallback(
    async (row: AdminClientRow) => {
      if (!supabase) {
        table.setRows((prev) => {
          const exists = prev.some((r) => r.id === row.id)
          const next = exists ? prev.map((r) => (r.id === row.id ? row : r)) : [row, ...prev]
          writeLocal({ ...readLocal(), clients: next })
          return next
        })
        return { ok: true as const }
      }
      const payload = {
        reference: row.reference,
        display_name: row.displayName,
        type: row.type,
        client_since: row.clientSince || new Date().toISOString().slice(0, 10),
        account_email_label: row.accountEmailLabel,
        active_matters: row.activeMatters,
        updated_at: new Date().toISOString(),
      }
      const { error } = isUuid(row.id)
        ? await supabase.from('clients').update(payload).eq('id', row.id)
        : await supabase.from('clients').insert(payload)
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
    },
    [table],
  )

  const remove = useCallback(
    async (id: string) => {
      if (!supabase) {
        table.setRows((prev) => {
          const next = prev.filter((r) => r.id !== id)
          writeLocal({ ...readLocal(), clients: next })
          return next
        })
        return { ok: true as const }
      }
      const { error } = await supabase.from('clients').delete().eq('id', id)
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
    },
    [table],
  )

  return { ...table, save, remove }
}

/* ------------------------------- Advocates -------------------------------- */

const fetchAdvocates = async (): Promise<AdminAdvocateRow[]> => {
  const { data, error } = await supabase!
    .from('advocates')
    .select('id, display_name, initials, specialization, capacity, is_active, avatar_url')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw new Error(error.message)
  return (data ?? []).map(mapAdvocate)
}

export function useAdminAdvocates(options?: UseCrudOptions) {
  const cache = useMemo(() => readLocal(), [])
  const table = useCrudTable('advocates', fetchAdvocates, cache.advocates, options)

  const save = useCallback(
    async (row: AdminAdvocateRow) => {
      if (!supabase) {
        table.setRows((prev) => {
          const exists = prev.some((r) => r.id === row.id)
          const next = exists ? prev.map((r) => (r.id === row.id ? row : r)) : [row, ...prev]
          writeLocal({ ...readLocal(), advocates: next })
          return next
        })
        return { ok: true as const }
      }
      const payload = {
        display_name: row.displayName,
        initials: row.initials,
        specialization: row.specialization,
        capacity: row.capacity,
        is_active: row.isActive,
        avatar_url: row.avatarUrl,
        updated_at: new Date().toISOString(),
      }
      const { error } = isUuid(row.id)
        ? await supabase.from('advocates').update(payload).eq('id', row.id)
        : await supabase.from('advocates').insert(payload)
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
    },
    [table],
  )

  const remove = useCallback(
    async (id: string) => {
      if (!supabase) {
        table.setRows((prev) => {
          const next = prev.filter((r) => r.id !== id)
          writeLocal({ ...readLocal(), advocates: next })
          return next
        })
        return { ok: true as const }
      }
      const { error } = await supabase.from('advocates').delete().eq('id', id)
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
    },
    [table],
  )

  return { ...table, save, remove }
}

/* -------------------------------- Articles -------------------------------- */

const fetchArticles = async (): Promise<AdminArticleRow[]> => {
  const { data, error } = await supabase!
    .from('articles')
    .select('slug, title, category, excerpt, body, author_name, status, cover_url, keywords, reading_minutes, published_at')
    .order('updated_at', { ascending: false })
    .limit(200)
  if (error) throw new Error(error.message)
  return (data ?? []).map(mapArticle)
}

export function useAdminArticles(options?: UseCrudOptions) {
  const cache = useMemo(() => readLocal(), [])
  const table = useCrudTable('articles', fetchArticles, cache.articles, options)

  const save = useCallback(
    async (row: AdminArticleRow) => {
      if (!supabase) {
        table.setRows((prev) => {
          const exists = prev.some((r) => r.slug === row.slug)
          const next = exists ? prev.map((r) => (r.slug === row.slug ? row : r)) : [row, ...prev]
          writeLocal({ ...readLocal(), articles: next })
          return next
        })
        return { ok: true as const }
      }
      const payload = {
        slug: row.slug,
        title: row.title,
        category: row.category,
        excerpt: row.excerpt,
        body: row.body,
        author_name: row.authorName,
        status: row.status,
        cover_url: row.coverUrl,
        keywords: row.keywords,
        reading_minutes: row.readingMinutes,
        published_at: row.status === 'publish' ? (row.publishedAt ?? new Date().toISOString()) : null,
        updated_at: new Date().toISOString(),
      }
      const { error } = await supabase.from('articles').upsert(payload, { onConflict: 'slug' })
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
    },
    [table],
  )

  const remove = useCallback(
    async (slug: string) => {
      if (!supabase) {
        table.setRows((prev) => {
          const next = prev.filter((r) => r.slug !== slug)
          writeLocal({ ...readLocal(), articles: next })
          return next
        })
        return { ok: true as const }
      }
      const { error } = await supabase.from('articles').delete().eq('slug', slug)
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
    },
    [table],
  )

  return { ...table, save, remove }
}

/* -------------------------------- Invoices -------------------------------- */

const fetchInvoices = async (): Promise<InvoiceRow[]> => {
  const { data, error } = await supabase!
    .from('invoices')
    .select('id, reference, client_id, client_name, matter_ref, amount, status, qr_url, invoice_url, items, issued_at, paid_at')
    .order('issued_at', { ascending: false })
    .limit(300)
  if (error) throw new Error(error.message)
  return (data ?? []).map(mapInvoice)
}

export function useAdminInvoices(options?: UseCrudOptions) {
  const cache = useMemo(() => readLocal(), [])
  const table = useCrudTable('invoices', fetchInvoices, cache.invoices, options)

  const save = useCallback(
    async (row: InvoiceRow) => {
      if (!supabase) {
        table.setRows((prev) => {
          const exists = prev.some((r) => r.id === row.id)
          const next = exists ? prev.map((r) => (r.id === row.id ? row : r)) : [row, ...prev]
          writeLocal({ ...readLocal(), invoices: next })
          return next
        })
        return { ok: true as const }
      }
      const payload = {
        reference: row.reference,
        client_id: row.clientId,
        client_name: row.clientName,
        matter_ref: row.matterRef,
        amount: row.amount,
        status: row.status,
        qr_url: row.qrUrl,
        invoice_url: row.invoiceUrl,
        items: row.items,
        issued_at: row.issuedAt,
        paid_at: row.paidAt,
        updated_at: new Date().toISOString(),
      }
      const { error } = isUuid(row.id)
        ? await supabase.from('invoices').update(payload).eq('id', row.id)
        : await supabase.from('invoices').insert(payload)
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
    },
    [table],
  )

  const remove = useCallback(
    async (id: string) => {
      if (!supabase) {
        table.setRows((prev) => {
          const next = prev.filter((r) => r.id !== id)
          writeLocal({ ...readLocal(), invoices: next })
          return next
        })
        return { ok: true as const }
      }
      const { error } = await supabase.from('invoices').delete().eq('id', id)
      if (error) return { ok: false as const, error: error.message }
      await table.refresh()
      return { ok: true as const }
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
  if (supabase) {
    const { data, error } = await supabase.rpc('get_invoice_status', { p_ref: ref })
    if (error) return { ok: false as const, error: error.message }
    const row = (data ?? [])[0]
    if (!row) return { ok: false as const, error: 'Invoice tidak ditemukan.' }
    return {
      ok: true as const,
      invoice: {
        reference: row.reference as string,
        status: row.status as InvoiceStatus,
        amount: Number(row.amount),
        maskedClient: row.masked_client as string,
        updatedAt: row.updated_at as string,
      },
    }
  }
  const local = readLocal().invoices.find((i) => i.reference.toUpperCase() === ref)
  if (!local) return { ok: false as const, error: 'Invoice tidak ditemukan (mode demo lokal).' }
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
      (t.clientName.toLowerCase().includes(name) || name.includes(t.clientName.toLowerCase()) || t.customerCode.toLowerCase() === ref),
  )
}

export const invoiceStatusLabel: Record<InvoiceStatus, string> = {
  pending: 'Pending',
  paid: 'Lunas',
  expired: 'Kedaluwarsa',
}
