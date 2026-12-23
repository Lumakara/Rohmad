/**
 * Klien Supabase untuk browser.
 *
 * Hanya publishable key yang boleh ada di sini (`VITE_SUPABASE_ANON_KEY`).
 * Secret key TIDAK pernah masuk bundle: pemanggilan Neoxr dilakukan oleh
 * Edge Function `chat-proxy` di Supabase, bukan dari browser.
 *
 * Tanpa URL/key, aplikasi tetap berjalan dengan data mock lokal.
 */
import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey, { auth: { persistSession: true } }) : null

export const isSupabaseConfigured = Boolean(supabase)

/** Panggil Edge Function lewat supabase.functions bila sudah terkonfigurasi. */
export const functionsEndpoint = () =>
  url ? `${url.replace(/\/+$/, '')}/functions/v1` : null
