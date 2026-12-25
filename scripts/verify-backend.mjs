// Verifikasi objek backend pasca-migrasi. Read-only.
import { readFileSync } from 'node:fs'

const env = Object.fromEntries(
  readFileSync('.env', 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
)
const H = { apikey: env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}` }
const base = env.VITE_SUPABASE_URL
let fail = 0
const check = (label, ok, detail = '') => {
  if (!ok) fail++
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`)
}

// Tabel baru harus ada
for (const t of ['audit_logs', 'chat_quota', 'invoice_proxy_calls', 'matter_archive_queue', 'error_telemetry']) {
  const r = await fetch(`${base}/rest/v1/${t}?select=*&limit=0`, { headers: H })
  check(`tabel ${t}`, r.status === 200 || r.status === 206, `HTTP ${r.status}`)
}

// Kolom baru
for (const [t, c] of [
  ['matters', 'closed_at'], ['chat_logs', 'user_id'],
]) {
  const r = await fetch(`${base}/rest/v1/${t}?select=${c}&limit=0`, { headers: H })
  check(`kolom ${t}.${c}`, r.ok, `HTTP ${r.status}`)
}

// RPC harus menolak klien anon/authenticated (grant hanya service_role)
const anonH = { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${env.VITE_SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' }
for (const [fn, payload] of [
  ['consume_chat_quota', { p_user_id: '00000000-0000-0000-0000-000000000000', p_limit: 25 }],
  ['write_audit_log', { p_action: 'x', p_summary: 'probe anon' }],
  ['due_matter_archives', { p_limit: 5 }],
]) {
  const r = await fetch(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', headers: anonH, body: JSON.stringify(payload) })
  const body = await r.text()
  check(`RPC ${fn} ditolak anon`, r.status >= 400, `HTTP ${r.status} ${body.slice(0, 80)}`)
}

// RPC service_role harus jalan
const r2 = await fetch(`${base}/rest/v1/rpc/due_matter_archives`, {
  method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_limit: 5 }),
})
check('RPC due_matter_archives service', r2.ok, `HTTP ${r2.status}`)

// Storage: limit + MIME
const b = await (await fetch(`${base}/storage/v1/bucket`, { headers: H })).json()
const media = b.find((x) => x.id === 'sapahukum-media')
check('bucket file_size_limit 10MB', media?.file_size_limit === 10485760, String(media?.file_size_limit))
check('bucket allowed_mime_types', Array.isArray(media?.allowed_mime_types) && media.allowed_mime_types.length === 4,
  JSON.stringify(media?.allowed_mime_types))

// Kuota: 25/hari, dan habis setelah dipakai.
// Pakai user_id NYATA: chat_quota.user_id ber-FK ke auth.users, jadi UUID acak
// ditolak dengan 23503. Ambil satu user yang sudah ada.
const ures = await fetch(`${base}/rest/v1/clients?select=user_id&user_id=not.is.null&limit=1`, { headers: H })
const uid = (await ures.json())[0]?.user_id
check('dapat user_id nyata untuk uji kuota', Boolean(uid), uid ?? 'tidak ada klien ber-user_id')

await fetch(`${base}/rest/v1/chat_quota?user_id=eq.${uid}`, { method: 'DELETE', headers: H })

for (let i = 1; i <= 3; i++) {
  const r = await fetch(`${base}/rest/v1/rpc/consume_chat_quota`, {
    method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_user_id: uid, p_limit: 2 }),
  })
  const q = (await r.json())[0]
  console.log(`  kuota panggilan ${i}: allowed=${q?.out_allowed} used=${q?.out_used} remaining=${q?.out_remaining}`)
  if (i === 1) check('kuota panggilan 1 allowed', q?.out_allowed === true, JSON.stringify(q))
  if (i === 2) check('kuota panggilan 2 allowed (batas 2)', q?.out_allowed === true)
  if (i === 3) check('kuota panggilan 3 ditolak', q?.out_allowed === false, JSON.stringify(q))
}

// Telemetry dedup
const fp = `probe-${Date.now()}`
const tel = []
for (let i = 0; i < 3; i++) {
  const r = await fetch(`${base}/rest/v1/rpc/record_error_telemetry`, {
    method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_fingerprint: fp, p_message: 'probe telemetry', p_severity: 'warning', p_source: 'probe' }),
  })
  const j = await r.json()
  tel.push(Array.isArray(j) ? j[0] : j)
}
console.log('  telemetry:', tel.map((t) => `notify=${t?.out_notify} occ=${t?.out_occurrences}`).join(' | '))
check('telemetry notify sekali lalu dedup',
  tel[0]?.out_notify === true && tel[1]?.out_notify === false && tel[2]?.out_notify === false,
  JSON.stringify(tel.map((t) => t?.out_notify)))
check('telemetry occurrences naik', tel[2]?.out_occurrences === 3, String(tel[2]?.out_occurrences))

// Bersihkan probe
await fetch(`${base}/rest/v1/error_telemetry?fingerprint=eq.${fp}`, { method: 'DELETE', headers: H })
await fetch(`${base}/rest/v1/chat_quota?user_id=eq.${uid}`, { method: 'DELETE', headers: H })

console.log(fail ? `\n${fail} GAGAL` : '\nSemua cek backend lulus')
