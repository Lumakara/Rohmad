// supabase/functions/error-telemetry/index.ts  (Deno Edge Function)
//
// Deploy:  supabase functions deploy error-telemetry --no-verify-jwt
//          (klien anon perlu melaporkan error sebelum login)
// Secret:  supabase secrets set TELEGRAM_BOT_TOKEN=... TELEGRAM_CHAT_ID=...
//
// Menerima laporan error frontend, melakukan dedup + rate limit lewat RPC
// `record_error_telemetry` (satu baris per fingerprint, notifikasi maksimal
// sekali per 10 menit per fingerprint), lalu meneruskan ke Telegram Bot hanya
// bila `notify = true`. Semua laporan tetap tersimpan dan bisa dibaca panel
// admin dari tabel `error_telemetry`.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handlePreflightOrReject, jsonResponse } from '../_shared/cors.ts'
import { esc, sendTelegram, sha256Hex } from '../_shared/telegram.ts'

const MAX_MESSAGE = 500
const MAX_CONTEXT = 2000

interface Body {
  message?: unknown
  severity?: unknown
  source?: unknown
  route?: unknown
  stack?: unknown
  context?: unknown
  fingerprint?: unknown
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  const preflight = handlePreflightOrReject(req)
  if (preflight) return preflight
  if (req.method !== 'POST') return jsonResponse({ error: 'Metode tidak didukung' }, 405, origin)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!supabaseUrl || !serviceKey) {
    return jsonResponse({ error: 'Konfigurasi server tidak lengkap' }, 500)
  }

  let body: Body
  try { body = await req.json() } catch {
    return jsonResponse({ error: 'Body bukan JSON' }, 400, origin)
  }

  const message = typeof body.message === 'string' ? body.message.slice(0, MAX_MESSAGE).trim() : ''
  if (!message) return jsonResponse({ error: 'Field message wajib' }, 400, origin)

  const severity = ['warning', 'error', 'fatal'].includes(String(body.severity))
    ? String(body.severity) : 'error'
  const source = typeof body.source === 'string' ? body.source.slice(0, 40) : 'frontend'
  const route = typeof body.route === 'string' ? body.route.slice(0, 200) : null

  // Pengirim boleh anon; bila ada JWT valid, catat user_id-nya.
  let userId: string | null = null
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  if (token && token !== anonKey) {
    const client = createClient(supabaseUrl, anonKey ?? '', {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    })
    const { data } = await client.auth.getUser()
    userId = data?.user?.id ?? null
  }

  const context: Record<string, unknown> = {}
  if (typeof body.stack === 'string') context.stack = body.stack.slice(0, MAX_CONTEXT)
  if (body.context && typeof body.context === 'object') {
    context.detail = JSON.stringify(body.context).slice(0, MAX_CONTEXT)
  }
  context.userAgent = (req.headers.get('user-agent') ?? '').slice(0, 200)

  // Fingerprint: pakai kiriman klien bila ada (sudah dinormalkan), selain itu
  // hash dari pesan + rute + sumber.
  const fingerprint = typeof body.fingerprint === 'string' && body.fingerprint.length >= 8
    ? body.fingerprint.slice(0, 80)
    : (await sha256Hex(`${message}|${route ?? ''}|${source}`)).slice(0, 32)

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })

  const { data: rows, error } = await admin.rpc('record_error_telemetry', {
    p_fingerprint: fingerprint,
    p_message: message,
    p_severity: severity,
    p_source: source,
    p_route: route,
    p_user_id: userId,
    p_context: context,
    p_cooldown: '10 minutes',
  })
  if (error) return jsonResponse({ error: error.message }, 500, origin)

  const rec = Array.isArray(rows) ? rows[0] : rows

  if (!rec?.out_notify) {
    // Terdedup: sudah dilaporkan baru-baru ini, tidak dikirim ulang.
    return jsonResponse({ logged: true, notified: false, occurrences: rec?.out_occurrences ?? 1 }, 200, origin)
  }

  const text =
    `<b>ERROR TELEMETRY — SAPAHUKUM</b>\n` +
    `<i>Severity: ${esc(severity.toUpperCase())} · sumber: ${esc(source)}</i>\n\n` +
    `<b>Pesan</b>\n<code>${esc(message)}</code>\n\n` +
    `<b>Rute</b>: <code>${esc(route ?? '—')}</code>\n` +
    `<b>Fingerprint</b>: <code>${esc(fingerprint)}</code>\n` +
    `<b>Kejadian</b>: <code>${rec?.out_occurrences ?? 1}x</code>\n` +
    `<b>Pengguna</b>: <code>${esc(userId ?? 'anon')}</code>\n` +
    `<b>Waktu</b>: <code>${new Date().toISOString().replace('T', ' ').slice(0, 19)} UTC</code>\n\n` +
    `<i>Dedup & rate limit aktif: laporan identik berikutnya tidak dikirim ulang dalam 10 menit.</i>`

  const tg = await sendTelegram(text)

  return jsonResponse(
    { logged: true, notified: tg.ok, telegramMessageId: tg.messageId, telegramError: tg.error,
      occurrences: rec?.out_occurrences ?? 1, fingerprint },
    200, origin,
  )
})
