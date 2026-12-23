/**
 * Uji live DB admin: masuk Supabase Auth sebagai admin QA, lalu baca/tulis
 * ke tabel admin (RLS is_admin) dan bersihkan data uji.
 *
 * Pakai:
 *   set -a && . ./.env && set +a && node scripts/live-db-check.mjs
 */
const url = (process.env.VITE_SUPABASE_URL ?? '').trim()
const anon = (process.env.VITE_SUPABASE_ANON_KEY ?? '').trim()
const secret = (process.env.SUPABASE_SECRET_KEY ?? '').trim()
let email = process.env.QA_ADMIN_EMAIL ?? 'admin.qa@sapahukum.test'
let password = process.env.QA_ADMIN_PASSWORD ?? ''
/* Dengan KEEP_QA=1 akun uji dibiarkan hidup (untuk verifikasi UI di browser)
   dan kredensialnya dicetak; default: dibuat lalu dihapus di akhir. */
const keep = process.env.KEEP_QA === '1'

if (!url || !anon) {
  console.error('Butuh VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di env.')
  process.exit(2)
}

/* Tanpa password QA: buat akun admin sekali pakai lewat Admin API (secret
   hanya dipakai untuk setup/teardown lokal, tidak pernah ke browser). */
let tempUserId = null
const adminHeaders = { apikey: secret, Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' }
if (!password) {
  if (!secret) {
    console.error('Butuh QA_ADMIN_PASSWORD atau SUPABASE_SECRET_KEY untuk membuat akun uji.')
    process.exit(2)
  }
  email = `qa.live.${Date.now()}@sapahukum.test`
  password = `Qa!${Math.random().toString(36).slice(2)}Aa1`
  const create = await fetch(`${url}/auth/v1/admin/users`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ email, password, email_confirm: true }),
  })
  const created = await create.json()
  if (!create.ok) {
    console.error('Gagal membuat akun QA:', create.status, created.msg ?? created.message ?? '')
    process.exit(1)
  }
  tempUserId = created.id
  const grant = await fetch(`${url}/rest/v1/admin_users`, {
    method: 'POST',
    headers: { ...adminHeaders, Prefer: 'return=minimal' },
    body: JSON.stringify({ user_id: tempUserId, email, role: 'super_admin', is_active: true }),
  })
  if (!grant.ok) {
    console.error('Gagal memberi akses admin:', grant.status, (await grant.text()).slice(0, 200))
    await fetch(`${url}/auth/v1/admin/users/${tempUserId}`, { method: 'DELETE', headers: adminHeaders })
    process.exit(1)
  }
  console.log('Akun admin QA sekali pakai dibuat:', email)
  if (keep) console.log(`QA_CREDS ${email} ${password}`)
}

const cleanup = async () => {
  if (!tempUserId || keep) return
  await fetch(`${url}/rest/v1/admin_users?user_id=eq.${tempUserId}`, { method: 'DELETE', headers: adminHeaders })
  await fetch(`${url}/auth/v1/admin/users/${tempUserId}`, { method: 'DELETE', headers: adminHeaders })
  console.log('Akun admin QA dihapus.')
}

const h = (token, extra = {}) => ({
  apikey: anon,
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
  ...extra,
})

const signIn = await fetch(`${url}/auth/v1/token?grant_type=password`, {
  method: 'POST',
  headers: { apikey: anon, 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
})
const auth = await signIn.json()
console.log('auth:', signIn.status, auth.user?.email ?? auth.error_description ?? auth.msg ?? '')
if (!signIn.ok) process.exit(1)
const token = auth.access_token
const uid = auth.user.id

let failed = 0
const check = (name, cond, detail = '') => {
  if (cond) console.log(`PASS  ${name}`)
  else {
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
    failed++
  }
}

/* is_admin() lewat RPC */
const isAdmin = await fetch(`${url}/rest/v1/rpc/is_admin`, { method: 'POST', headers: h(token), body: '{}' })
check('RLS: is_admin() true untuk admin QA', (await isAdmin.json()) === true, String(isAdmin.status))
console.log('admin uid:', uid)

/* Tabel yang dipakai modul admin: baca (RLS select) */
for (const table of ['clients', 'advocates', 'articles', 'invoices', 'matters', 'consultation_requests', 'appointments']) {
  const res = await fetch(`${url}/rest/v1/${table}?select=*&limit=1`, { headers: h(token) })
  check(`RLS baca: ${table}`, res.ok, `${res.status} ${res.ok ? '' : (await res.text()).slice(0, 160)}`)
}

/* Tulis-uji satu jadwal (appointments) lalu hapus */
const ref = `QA-JDW-${Date.now().toString().slice(-6)}`
const ins = await fetch(`${url}/rest/v1/appointments`, {
  method: 'POST',
  headers: h(token, { Prefer: 'return=representation' }),
  body: JSON.stringify({
    reference: ref,
    title: 'QA uji live (hapus otomatis)',
    mode: 'online',
    scheduled_at: new Date(Date.now() + 86_400_000).toISOString(),
    duration_minutes: 30,
    location_label: 'QA',
    status: 'menunggu-konfirmasi',
    pic: 'QA',
  }),
})
const rows = await ins.json().catch(() => null)
check('RLS tulis: insert appointment', ins.ok, `${ins.status} ${JSON.stringify(rows)?.slice(0, 200)}`)
const id = Array.isArray(rows) ? rows[0]?.id : null
if (id) {
  const del = await fetch(`${url}/rest/v1/appointments?id=eq.${id}`, { method: 'DELETE', headers: h(token) })
  check('RLS hapus: delete appointment uji', del.ok, String(del.status))
}

/* Klien & advokat & invoice & artikel: tulis-uji ringan lalu hapus */
const writeTests = [
  {
    table: 'clients',
    payload: { reference: `QA-CLI-${Date.now().toString().slice(-6)}`, display_name: 'Klien QA', type: 'individu' },
  },
  {
    table: 'advocates',
    payload: { display_name: 'Advokat QA', initials: 'QA', specialization: 'QA', capacity: 3, is_active: false },
  },
  {
    table: 'invoices',
    payload: { reference: `QA-INV-${Date.now().toString().slice(-6)}`, client_name: 'Klien QA', amount: 1000, status: 'pending' },
  },
  {
    table: 'articles',
    payload: { slug: `qa-artikel-${Date.now()}`, title: 'Artikel QA', category: 'QA', body: [] },
  },
]
for (const { table, payload } of writeTests) {
  const res = await fetch(`${url}/rest/v1/${table}`, {
    method: 'POST',
    headers: h(token, { Prefer: 'return=representation' }),
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => null)
  const key = Array.isArray(data) ? (data[0]?.id ?? data[0]?.slug ?? data[0]?.reference) : null
  check(`RLS tulis: insert ${table}`, res.ok, `${res.status} ${JSON.stringify(data)?.slice(0, 200)}`)
  if (res.ok && key) {
    const col = table === 'articles' ? 'slug' : 'id'
    const value = table === 'articles' ? key : key
    const del = await fetch(`${url}/rest/v1/${table}?${col}=eq.${encodeURIComponent(value)}`, {
      method: 'DELETE',
      headers: h(token),
    })
    check(`RLS hapus: delete ${table}`, del.ok, String(del.status))
  }
}

await fetch(`${url}/auth/v1/logout`, { method: 'POST', headers: h(token) })
await cleanup()
console.log(failed === 0 ? '\nLive DB admin: semua pemeriksaan lulus.' : `\n${failed} pemeriksaan gagal.`)
process.exit(failed === 0 ? 0 : 1)
