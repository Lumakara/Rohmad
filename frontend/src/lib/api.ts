/**
 * Klien API Laravel (backend/).
 *
 * Semua endpoint memakai cookie Sanctum (stateful). `apiFetch` menyertakan
 * `credentials: 'include'` dan menangkap error JSON agar komponen menerima
 * { ok, data|error } seragam.
 *
 * Admin CRUD memakai path `/api/admin/...` yang sama dengan `adminCrud.ts`.
 */
const apiBase = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

export const isApiConfigured = () => Boolean(apiBase)

type Ok<T> = { ok: true; data: T }
type Err = { ok: false; error: string }
export type ApiResult<T> = Ok<T> | Err

const errorMessage = (payload: unknown): string => {
  if (!payload || typeof payload !== 'object') return 'Permintaan API gagal.'
  const p = payload as Record<string, unknown>
  if (typeof p.message === 'string') return p.message
  if (p.errors && typeof p.errors === 'object') {
    const first = Object.values(p.errors as Record<string, unknown>)[0]
    if (Array.isArray(first) && typeof first[0] === 'string') return first[0]
  }
  return 'Permintaan API gagal.'
}

export async function apiFetch<T = unknown>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<ApiResult<T>> {
  if (!apiBase) return { ok: false, error: 'Backend API belum dikonfigurasi (VITE_API_URL kosong).' }
  const { json, headers, ...rest } = init
  // Ambil XSRF-TOKEN dari cookie (decode %3D → = karena token base64 punya padding)
  const rawXsrf = (typeof document !== 'undefined' && document.cookie
    .split('; ')
    .find(c => c.startsWith('XSRF-TOKEN=')))
  const xsrfToken = rawXsrf ? decodeURIComponent(rawXsrf.split('=').slice(1).join('=')) : undefined
  try {
    const res = await fetch(`${apiBase}/api${path}`, {
      ...rest,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
        ...(xsrfToken ? { 'X-XSRF-TOKEN': xsrfToken } : {}),
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    })
    if (res.status === 204) return { ok: true, data: null as T }
    const text = await res.text()
    const payload = text ? (JSON.parse(text) as unknown) : null
    if (!res.ok) return { ok: false, error: errorMessage(payload) }
    return { ok: true, data: payload as T }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Gagal menghubungi backend.' }
  }
}

/* ---------- Sanctum SPA cookie: ambil XSRF sebelum request mutasi ---------- */
export async function ensureCsrfCookie(): Promise<boolean> {
  if (!apiBase) return false
  try {
    await fetch(`${apiBase}/sanctum/csrf-cookie`, { credentials: 'include' })
    return true
  } catch {
    return false
  }
}

/* ------------------------------ Endpoint auth ------------------------------ */
export type ApiUser = { id: number; name: string; email: string; role: string }

/* Backend membungkus payload: { user: {...} }. */
type UserEnvelope = { user: ApiUser }

export async function apiMe() {
  const res = await apiFetch<UserEnvelope>('/me')
  if (!res.ok) return res
  if (!res.data?.user) return { ok: false as const, error: 'Sesi tidak ditemukan.' }
  return { ok: true as const, data: res.data.user }
}

export async function apiLogin(email: string, password: string) {
  await ensureCsrfCookie()
  const res = await apiFetch<UserEnvelope>('/login', { method: 'POST', json: { email, password } })
  if (!res.ok) return res
  return { ok: true as const, data: res.data.user }
}

export async function apiRegister(name: string, email: string, password: string) {
  await ensureCsrfCookie()
  const res = await apiFetch<UserEnvelope>('/register', {
    method: 'POST',
    json: { name, email, password, password_confirmation: password },
  })
  if (!res.ok) return res
  return { ok: true as const, data: res.data.user }
}

export async function apiLogout() {
  return apiFetch<null>('/logout', { method: 'POST' })
}

/* ---------------------------- Katalog layanan ----------------------------- */
export type ApiService = {
  id: number
  slug: string
  title: string
  category: string
  description: string | null
  priceFrom: string | null
  popular: boolean
  status: string
}

export async function apiServices() {
  return apiFetch<{ data: ApiService[] }>('/services')
}

export async function apiService(id: number) {
  return apiFetch<{ data: ApiService }>(`/services/${id}`)
}

/* ------------------------------ Konsultasi ------------------------------- */
export type ConsultationPayload = {
  contact_channel: 'formulir' | 'whatsapp' | 'booking'
  message: string
  client_id?: number | null
  advocate_id?: number | null
  scheduled_at?: string | null
}

export async function apiCreateConsultation(payload: ConsultationPayload) {
  return apiFetch<{ data: ConsultationRequest }>('/consultation-requests', { method: 'POST', json: payload })
}

export type ConsultationRequest = {
  id: number
  contact_channel: string
  message: string
  client_id: number | null
  advocate_id: number | null
  scheduled_at: string | null
  status: string
  created_at: string
}

/* ------------------------------ Admin CRUD ------------------------------- */

export type AdminClient = {
  id: number
  userId: number | null
  reference: string
  name: string
  displayName: string
  phone: string | null
  address: string | null
  type: 'individu' | 'badan-usaha'
  clientSince: string | null
  accountEmailLabel: string | null
  activeMatters: number
}

export type AdminAdvocate = {
  id: number
  userId: number | null
  reference: string
  name: string
  displayName: string
  phone: string | null
  address: string | null
  licenseNumber: string | null
  initials: string | null
  specialization: string | null
  isActive: boolean
  capacity: number
  avatarUrl: string | null
}

export type AdminInvoice = {
  id: number
  reference: string
  clientId: number | null
  amount: number
  status: 'pending' | 'paid' | 'expired'
  dueAt: string | null
  issuedAt: string | null
  paidAt: string | null
  qrUrl: string | null
  invoiceUrl: string | null
  items: unknown[] | null
  matterRef: string | null
}

export type AdminMatter = {
  id: number
  reference: string
  clientId: number | null
  advocateId: number | null
  status: string
  progressPercent: number
  lastUpdate: string | null
  nextStep: string | null
  createdAt: string
}

export type AdminAppointment = {
  id: number
  reference: string
  matterId: number
  clientId: number | null
  mode: 'online' | 'kantor'
  status: string
  scheduledAt: string
}

export type AdminArticle = {
  id: number
  slug: string
  title: string
  category: string
  excerpt: string | null
  body: unknown
  authorName: string
  status: 'draft' | 'publish'
  coverUrl: string | null
  keywords: string[] | null
  readingMinutes: number
  publishedAt: string | null
  createdAt: string
}

export type AdminTicket = {
  id: number
  customerCode: string
  clientName: string
  category: string
  status: string
  priority: string
  assignedTo: string | null
  notes: string | null
  createdAt: string
}

export type ApiAdminCollection<T> = { data: T[] }

export async function apiAdminClients() {
  return apiFetch<AdminClient[]>('/admin/clients')
}

export async function apiAdminClientsCreate(payload: Record<string, unknown>) {
  return apiFetch<AdminClient>('/admin/clients', { method: 'POST', json: payload })
}

export async function apiAdminClientsUpdate(id: number, payload: Record<string, unknown>) {
  return apiFetch<AdminClient>(`/admin/clients/${id}`, { method: 'PUT', json: payload })
}

export async function apiAdminClientsDelete(id: number) {
  return apiFetch<null>(`/admin/clients/${id}`, { method: 'DELETE' })
}

export async function apiAdminAdvocates() {
  return apiFetch<AdminAdvocate[]>('/admin/advocates')
}

export async function apiAdminAdvocatesCreate(payload: Record<string, unknown>) {
  return apiFetch<AdminAdvocate>('/admin/advocates', { method: 'POST', json: payload })
}

export async function apiAdminAdvocatesUpdate(id: number, payload: Record<string, unknown>) {
  return apiFetch<AdminAdvocate>(`/admin/advocates/${id}`, { method: 'PUT', json: payload })
}

export async function apiAdminAdvocatesDelete(id: number) {
  return apiFetch<null>(`/admin/advocates/${id}`, { method: 'DELETE' })
}

export async function apiAdminInvoices() {
  return apiFetch<AdminInvoice[]>('/admin/invoices')
}

export async function apiAdminInvoicesCreate(payload: Record<string, unknown>) {
  return apiFetch<AdminInvoice>('/admin/invoices', { method: 'POST', json: payload })
}

export async function apiAdminInvoicesUpdate(id: number, payload: Record<string, unknown>) {
  return apiFetch<AdminInvoice>(`/admin/invoices/${id}`, { method: 'PUT', json: payload })
}

export async function apiAdminInvoicesDelete(id: number) {
  return apiFetch<null>(`/admin/invoices/${id}`, { method: 'DELETE' })
}

export async function apiAdminMatters() {
  return apiFetch<AdminMatter[]>('/admin/matters')
}

export async function apiAdminMattersCreate(payload: Record<string, unknown>) {
  return apiFetch<AdminMatter>('/admin/matters', { method: 'POST', json: payload })
}

export async function apiAdminMattersUpdate(id: number, payload: Record<string, unknown>) {
  return apiFetch<AdminMatter>(`/admin/matters/${id}`, { method: 'PUT', json: payload })
}

export async function apiAdminMattersDelete(id: number) {
  return apiFetch<null>(`/admin/matters/${id}`, { method: 'DELETE' })
}

export async function apiAdminAppointments() {
  return apiFetch<AdminAppointment[]>('/admin/appointments')
}

export async function apiAdminAppointmentsCreate(payload: Record<string, unknown>) {
  return apiFetch<AdminAppointment>('/admin/appointments', { method: 'POST', json: payload })
}

export async function apiAdminAppointmentsUpdate(id: number, payload: Record<string, unknown>) {
  return apiFetch<AdminAppointment>(`/admin/appointments/${id}`, { method: 'PUT', json: payload })
}

export async function apiAdminAppointmentsDelete(id: number) {
  return apiFetch<null>(`/admin/appointments/${id}`, { method: 'DELETE' })
}

export async function apiAdminArticles() {
  return apiFetch<AdminArticle[]>('/admin/articles')
}

export async function apiAdminArticlesCreate(payload: Record<string, unknown>) {
  return apiFetch<AdminArticle>('/admin/articles', { method: 'POST', json: payload })
}

export async function apiAdminArticlesUpdate(id: number, payload: Record<string, unknown>) {
  return apiFetch<AdminArticle>(`/admin/articles/${id}`, { method: 'PUT', json: payload })
}

export async function apiAdminArticlesDelete(id: number) {
  return apiFetch<null>(`/admin/articles/${id}`, { method: 'DELETE' })
}

export async function apiAdminTickets() {
  return apiFetch<AdminTicket[]>('/admin/tickets')
}

export async function apiAdminTicketsCreate(payload: Record<string, unknown>) {
  return apiFetch<AdminTicket>('/admin/tickets', { method: 'POST', json: payload })
}

export async function apiAdminTicketsUpdate(id: number, payload: Record<string, unknown>) {
  return apiFetch<AdminTicket>(`/admin/tickets/${id}`, { method: 'PUT', json: payload })
}

export async function apiAdminTicketsDelete(id: number) {
  return apiFetch<null>(`/admin/tickets/${id}`, { method: 'DELETE' })
}

export type AdminRequest = {
  id: number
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

export async function apiAdminConsultationsUpdate(id: number, payload: Record<string, unknown>) {
  return apiFetch<unknown>(`/admin/consultation-requests/${id}`, { method: 'PUT', json: payload })
}

export async function apiAdminConsultationsDelete(id: number) {
  return apiFetch<null>(`/admin/consultation-requests/${id}`, { method: 'DELETE' })
}

export async function apiAdminRequests() {
  return apiFetch<AdminRequest[]>('/admin/requests')
}

export type ContentType = 'artikel' | 'perkara' | 'layanan'

export async function apiAdminContentCreate(payload: Record<string, unknown> & { type: ContentType }) {
  return apiFetch<{ type: ContentType; id: number; message: string }>('/admin/content', { method: 'POST', json: payload })
}