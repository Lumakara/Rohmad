/**
 * Klien API Laravel (backend/).
 *
 * Semua endpoint memakai cookie Sanctum (stateful domain 127.0.0.1:1234).
 * `apiFetch` menyertakan `credentials: 'include'` dan menangkap error JSON
 * agar komponen menerima { ok, data|error } seragam.
 *
 * ponytail: `apiBase` = VITE_API_URL; tanpa env ini, `isApiConfigured()=false`
 * dan pemanggil jatuh ke seed lokal (sama seperti pola Supabase sebelumnya).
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
  await ensureCsrfCookie()
  return apiFetch<{ data: { id: number; reference: string } }>(
    '/consultation-requests',
    { method: 'POST', json: payload },
  )
}