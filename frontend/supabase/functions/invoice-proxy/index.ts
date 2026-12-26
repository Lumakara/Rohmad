// supabase/functions/invoice-proxy/index.ts  (Deno Edge Function)
//
// Deploy:  supabase functions deploy invoice-proxy
// Secret:  supabase secrets set NEOXR_API_KEY=...
//
// Hardening (Putaran 30):
//   - Wajib operator/admin: JWT diverifikasi, lalu dicek punya baris aktif di
//     admin_users. anon / akun biasa → 403.
//   - Idempotency key wajib (header `x-idempotency-key` atau field `idempotencyKey`).
//     Percobaan ulang dengan key sama mengembalikan hasil tersimpan, tidak
//     memanggil Neoxr lagi.
//   - Validasi payload ketat (bentuk, panjang, rentang nominal, jumlah item).
//   - Setiap pemanggilan dicatat ke audit_logs SEBELUM memanggil Neoxr, plus
//     metadata & hash output disimpan — invoice diperlakukan sebagai dokumen
//     yang mengikat secara hukum.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { handlePreflightOrReject, jsonResponse } from '../_shared/cors.ts'

const NEOXR_INVOICE = 'https://api.neoxr.eu/api/invoice-maker'
const MAX_ITEMS = 20
const MAX_TOTAL = 10_000_000_000 // Rp10 miliar — plafon kewajaran, bukan harga final

interface Body {
  store?: unknown; invoice?: unknown; date?: unknown; status?: unknown
  image?: unknown; items?: unknown; total?: unknown; idempotencyKey?: unknown
}

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '')
const num = (v: unknown, min: number, max: number) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min
}

interface Item { label: string; qty: number; price: number }

function validate(body: Body): { ok: true; data: { store: string; invoice: string; date: string; status: string; image: string; items: Item[]; total: number } } | { ok: false; error: string } {
  const store = str(body.store, 120) || 'SapaHukum'
  const invoice = str(body.invoice, 80).trim()
  if (invoice.length < 4) return { ok: false, error: 'Nomor invoice wajib (min 4 karakter)' }

  const date = str(body.date, 40).trim()
  if (!date) return { ok: false, error: 'Tanggal invoice wajib' }

  const status = str(body.status, 20).trim()
  if (!['Lunas', 'Belum Lunas', 'Menunggu Pembayaran'].includes(status)) {
    return { ok: false, error: 'Status invoice tidak dikenal' }
  }

  const image = str(body.image, 500).trim()
  if (image && !/^https:\/\/[^\s]+$/i.test(image)) {
    return { ok: false, error: 'URL gambar harus https' }
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return { ok: false, error: 'Minimal satu item invoice' }
  }
  if (body.items.length > MAX_ITEMS) {
    return { ok: false, error: `Maksimal ${MAX_ITEMS} item` }
  }

  const items: Item[] = []
  for (const raw of body.items) {
    const i = raw as { label?: unknown; qty?: unknown; price?: unknown }
    const label = str(i?.label, 80).trim()
    if (!label) return { ok: false, error: 'Setiap item wajib punya label' }
    items.push({ label, qty: Math.round(num(i?.qty, 1, 99)), price: Math.round(num(i?.price, 0, MAX_TOTAL)) })
  }

  const total = Math.round(num(body.total, 0, MAX_TOTAL))
  if (total <= 0) return { ok: false, error: 'Total harus lebih dari 0' }

  return { ok: true, data: { store, invoice, date, status, image, items, total } }
}

/** Hash kanonik payload untuk uji integritas dokumen. */
async function sha256(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  const preflight = handlePreflightOrReject(req)
  if (preflight) return preflight
  if (req.method !== 'POST') return jsonResponse({ error: 'Metode tidak didukung' }, 405, origin)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const apiKey = Deno.env.get('NEOXR_API_KEY') ?? ''
  if (!supabaseUrl || !serviceKey || !anonKey) {
    return jsonResponse({ error: 'Konfigurasi Supabase server tidak lengkap' }, 500, origin)
  }
  if (!apiKey) return jsonResponse({ error: 'NEOXR_API_KEY belum diatur di server.' }, 503, origin)

  // 1. Autentikasi + otorisasi operator/admin.
  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token || token === anonKey) {
    return jsonResponse({ error: 'Autentikasi operator wajib' }, 401, origin)
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: userData, error: userErr } = await userClient.auth.getUser()
  if (userErr || !userData?.user) {
    return jsonResponse({ error: 'Token tidak valid atau kadaluarsa' }, 401, origin)
  }
  const user = userData.user

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })

  const { data: adminRow } = await admin
    .from('admin_users')
    .select('role, is_active')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!adminRow?.is_active || !['super_admin', 'admin'].includes(adminRow.role)) {
    await admin.rpc('write_audit_log', {
      p_action: 'invoice.proxy_denied',
      p_actor_id: user.id,
      p_actor_label: user.email ?? 'operator',
      p_entity_table: 'invoices',
      p_summary: 'Percobaan invoice-proxy tanpa izin operator',
      p_payload: { role: adminRow?.role ?? null },
      p_ip: req.headers.get('x-forwarded-for'),
    })
    return jsonResponse({ error: 'Hanya operator/admin yang boleh membuat invoice' }, 403, origin)
  }

  // 2. Idempotency key wajib.
  const idemKey = (req.headers.get('x-idempotency-key') ?? str((await req.clone().json().catch(() => ({})) as Body)?.idempotencyKey, 120)).trim()
  if (idemKey.length < 8) {
    return jsonResponse({ error: 'Header x-idempotency-key wajib (min 8 karakter)' }, 400, origin)
  }

  // Sudah pernah diproses? Kembalikan hasil tersimpan.
  const { data: existing } = await admin
    .from('invoice_proxy_calls')
    .select('id, request_hash, response_url, created_at')
    .eq('idempotency_key', idemKey)
    .maybeSingle()
  if (existing?.response_url) {
    return jsonResponse(
      { image: existing.response_url, cached: true, createdAt: existing.created_at },
      200, origin,
    )
  }

  // 3. Validasi payload.
  let body: Body
  try { body = await req.json() } catch {
    return jsonResponse({ error: 'Body bukan JSON' }, 400, origin)
  }
  const v = validate(body)
  if (!v.ok) return jsonResponse({ error: v.error }, 400, origin)

  const requestHash = await sha256(JSON.stringify({ ...v.data, idempotencyKey: idemKey }))

  // 4. Catat ke audit_logs SEBELUM memanggil Neoxr (jejak ada walau Neoxr gagal).
  const auditId = await admin.rpc('write_audit_log', {
    p_action: 'invoice.proxy_called',
    p_actor_id: user.id,
    p_actor_label: user.email ?? 'operator',
    p_entity_table: 'invoices',
    p_entity_id: v.data.invoice,
    p_summary: `Pembuatan invoice ${v.data.invoice} (${v.data.status})`,
    p_payload: {
      invoice: v.data.invoice, status: v.data.status, total: v.data.total,
      itemCount: v.data.items.length, idempotencyKey: idemKey, requestHash,
    },
    p_ip: req.headers.get('x-forwarded-for'),
  })

  await admin.from('invoice_proxy_calls').insert({
    idempotency_key: idemKey,
    request_hash: requestHash,
    invoice_ref: v.data.invoice,
    operator_id: user.id,
    operator_label: user.email ?? 'operator',
    audit_log_id: typeof auditId === 'object' ? auditId?.data : auditId,
    payload: v.data,
  })

  // 5. Panggil Neoxr.
  // Status internal memakai Bahasa Indonesia (kontrak dengan klien); Neoxr hanya
  // menerima "paid" | "unpaid" | "canceled". Petakan di sini, jangan di klien.
  const NEOXR_STATUS: Record<string, string> = {
    'Lunas': 'paid',
    'Belum Lunas': 'unpaid',
    'Menunggu Pembayaran': 'unpaid',
  }
  const itemsText = v.data.items.map((i) => `${i.label} x${i.qty} = ${i.price * i.qty}`).join('; ')
  const params = new URLSearchParams({
    store: v.data.store, invoice: v.data.invoice, date: v.data.date,
    status: NEOXR_STATUS[v.data.status] ?? 'unpaid', image: v.data.image, items: itemsText,
    total: String(v.data.total), apikey: apiKey,
  })

  try {
    const res = await fetch(`${NEOXR_INVOICE}?${params.toString()}`, {
      signal: AbortSignal.timeout(20_000), headers: { accept: 'application/json' },
    })
    const text = await res.text()

    let imageUrl: string | null = null
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>
      const pick = (v2: unknown): string | null =>
        typeof v2 === 'string' && /^https:\/\//i.test(v2) ? v2
        : Array.isArray(v2) ? v2.map(pick).find(Boolean) ?? null
        : v2 && typeof v2 === 'object' ? pick((v2 as Record<string, unknown>).url ?? (v2 as Record<string, unknown>).image ?? (v2 as Record<string, unknown>).result) : null
      imageUrl = pick(parsed.image ?? parsed.url ?? parsed.result ?? parsed.data ?? parsed)
    } catch { /* bukan JSON */ }

    const outputHash = await sha256(text)
    await admin.from('invoice_proxy_calls').update({
      response_status: res.status,
      response_url: imageUrl,
      response_hash: outputHash,
      completed_at: new Date().toISOString(),
    }).eq('idempotency_key', idemKey)

    return jsonResponse({ ...(JSON.parse(text) as object), responseHash: outputHash }, res.status, origin)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghubungi Neoxr'
    await admin.from('invoice_proxy_calls').update({
      error: message, completed_at: new Date().toISOString(),
    }).eq('idempotency_key', idemKey)
    await admin.rpc('write_audit_log', {
      p_action: 'invoice.proxy_failed', p_actor_id: user.id,
      p_actor_label: user.email ?? 'operator', p_entity_table: 'invoices',
      p_entity_id: v.data.invoice, p_summary: `Gagal membuat invoice: ${message}`,
      p_payload: { idempotencyKey: idemKey },
    })
    return jsonResponse({ error: message }, 502, origin)
  }
})
