#!/usr/bin/env node
/**
 * Seed katalog publik (services + articles) dari src/data/*.ts ke Supabase.
 * Idempoten: upsert berdasarkan slug. Jalankan:
 *   set -a && . ./.env && set +a && node scripts/seed-catalog.mjs
 *
 * Hanya memakai SUPABASE_SECRET_KEY (server-side), tidak pernah dikirim ke browser.
 */
import { readFileSync } from 'node:fs'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY
if (!url || !key) {
  console.error('VITE_SUPABASE_URL / SUPABASE_SECRET_KEY kosong di .env')
  process.exit(1)
}

/** Ekstrak literal JSON dari file .ts tanpa bundler: ambil array `services`/`articles`. */
const grabArray = (file, name) => {
  const src = readFileSync(new URL(file, import.meta.url), 'utf8')
  const re = new RegExp(`export const ${name}\\b`)
  const m = src.match(re)
  if (!m) throw new Error(`${name} tidak ditemukan di ${file}`)
  const start = m.index
  const eq = src.indexOf('=', start)
  const open = src.indexOf('[', eq)
  let depth = 0
  let i = open
  for (; i < src.length; i++) {
    const ch = src[i]
    if (ch === '[') depth++
    else if (ch === ']') {
      depth--
      if (depth === 0) break
    }
  }
  const literal = src.slice(open, i + 1)
  // Literal ini JS murni (string/kutip tunggal, angka, array, objek) — aman dievaluasi.
  return new Function(`return (${literal})`)()
}

const rest = async (table, rows) => {
  const res = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/${table}?on_conflict=slug`, {
    method: 'POST',
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
      prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  })
  if (!res.ok) throw new Error(`${table}: HTTP ${res.status} ${await res.text()}`)
  console.log(`${table}: ${rows.length} baris`)
}

const services = grabArray('../src/data/services.ts', 'services').map((s) => ({
  slug: s.slug,
  title: s.title,
  category_id: s.categoryId,
  tagline: s.tagline ?? '',
  summary: s.summary ?? '',
  common_situations: s.commonSituations ?? [],
  scope: s.scope ?? [],
  steps: s.steps ?? [],
  preparation: s.preparation ?? [],
  price_from: s.priceFrom ?? null,
  keywords: s.keywords ?? [],
  popular: Boolean(s.popular),
  status: 'publish',
}))

const articles = grabArray('../src/data/articles.ts', 'articles').map((a) => ({
  slug: a.slug,
  title: a.title,
  category: a.category,
  excerpt: a.excerpt ?? '',
  body: a.body ?? [],
  author_name: a.authorName ?? '',
  status: 'publish',
  cover_url: '',
  keywords: a.keywords ?? [],
  reading_minutes: a.readingMinutes ?? 3,
  published_at: a.publishedAt ?? new Date().toISOString(),
}))

await rest('services', services)
await rest('articles', articles)
