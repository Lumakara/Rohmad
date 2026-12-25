// Probe state backend SapaHukum. Baca .env, tidak menulis apa pun.
import { readFileSync } from 'node:fs'

const env = Object.fromEntries(
  readFileSync('.env', 'utf8')
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
)
const H = { apikey: env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}` }
const get = async (path, init = {}) => {
  const res = await fetch(`${env.VITE_SUPABASE_URL}${path}`, { headers: H, ...init })
  const text = await res.text()
  let body
  try { body = JSON.parse(text) } catch { body = text.slice(0, 200) }
  return { status: res.status, body }
}

// 1. Bucket
const buckets = await get('/storage/v1/bucket')
console.log('BUCKETS', buckets.status, JSON.stringify(buckets.body))

// 2. Kolom penting: apakah clients.user_id ada
for (const [t, col] of [
  ['clients', 'user_id'], ['clients', 'reference'], ['matters', 'reference'],
  ['invoices', 'reference'], ['articles', 'slug'], ['admin_users', 'email'],
  ['clients', 'account_email_label'], ['client_progress_notes', 'approval'],
]) {
  const r = await get(`/rest/v1/${t}?select=${col}&limit=1`)
  console.log(`COL ${t}.${col}`, r.status, r.status === 200 ? 'ok' : JSON.stringify(r.body).slice(0, 120))
}

// 3. Row count kunci
for (const t of ['clients', 'matters', 'invoices', 'articles', 'admin_users', 'consultation_requests', 'documents']) {
  const pk = { articles: 'slug', admin_users: 'user_id' }[t] ?? 'id'
  const r = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/${t}?select=${pk}`, {
    headers: { ...H, Prefer: 'count=exact', Range: '0-0' },
  })
  console.log(`COUNT ${t}`, r.status, r.headers.get('content-range'))
}

// 4. Storage objects di sapahukum-media
const objs = await get('/storage/v1/object/list/sapahukum-media', {
  method: 'POST',
  headers: { ...H, 'Content-Type': 'application/json' },
  body: JSON.stringify({ prefix: '', limit: 20 }),
})
console.log('OBJECTS', objs.status, Array.isArray(objs.body) ? `${objs.body.length} item` : JSON.stringify(objs.body).slice(0, 200))
