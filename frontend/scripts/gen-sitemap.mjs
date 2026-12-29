// Generate public/sitemap.xml dari data layanan + artikel.
// Jalankan: node scripts/gen-sitemap.mjs  (setelah ubah src/data/*)
import { build } from 'esbuild'
import { writeFileSync, readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = resolve(root, 'node_modules/.tmp/gen-sitemap.mjs')

await build({
  entryPoints: [resolve(root, 'src/data/services.ts'), resolve(root, 'src/data/articles.ts')],
  outdir: resolve(root, 'node_modules/.tmp/gen'),
  bundle: true,
  format: 'esm',
  platform: 'node',
  logLevel: 'silent',
})

const { services, serviceCategories } = await import(pathToFileURL(resolve(root, 'node_modules/.tmp/gen/services.js')).href)
const { articles } = await import(pathToFileURL(resolve(root, 'node_modules/.tmp/gen/articles.js')).href)

const SITE = (process.env.VITE_SITE_URL ?? 'https://masgib.rohmad.my.id').replace(/\/$/, '')
const today = new Date().toISOString().slice(0, 10)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const url = (loc, lastmod, freq, pri) =>
  `  <url>\n    <loc>${esc(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${freq}</changefreq>\n    <priority>${pri}</priority>\n  </url>`

const staticPages = [
  ['/', 'weekly', '1.0'],
  ['/layanan', 'weekly', '0.9'],
  ['/artikel', 'weekly', '0.9'],
  ['/kontak', 'monthly', '0.7'],
  ['/konsultasi', 'monthly', '0.7'],
  ['/privacy-policy', 'yearly', '0.3'],
  ['/termsofservice', 'yearly', '0.3'],
]

const urls = [
  ...staticPages.map(([p, f, pr]) => url(`${SITE}${p}`, today, f, pr)),
  ...serviceCategories.map((c) => url(`${SITE}/layanan/${c.id}`, today, 'monthly', '0.8')),
  ...services.map((s) => url(`${SITE}/layanan/${s.slug}`, today, 'monthly', '0.8')),
  ...articles.map((a) => url(`${SITE}/artikel/${a.slug}`, a.publishedAt, 'monthly', '0.8')),
]

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
writeFileSync(resolve(root, 'public/sitemap.xml'), xml)
console.log(`sitemap.xml: ${urls.length} URL (${SITE})`)
