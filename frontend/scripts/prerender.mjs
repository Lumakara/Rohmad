// Prerender SSG untuk /artikel/:slug.
// Jalankan SETELAH vite build: node scripts/prerender.mjs
// Output: dist/artikel/<slug>/index.html — HTML mentah berisi title, description,
// canonical, OG, dan JSON-LD Article tanpa perlu eksekusi JS.
//
// Slug diambil dari src/data/articles.ts (sumber sama dengan sitemap & halaman),
// jadi artikel baru cukup ditambah di data lalu build ulang.
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const gen = resolve(root, 'node_modules/.tmp/prerender')

await build({
  entryPoints: [resolve(root, 'src/data/articles.ts')],
  outdir: gen,
  bundle: true,
  format: 'esm',
  platform: 'node',
  logLevel: 'silent',
})
const { articles } = await import(pathToFileURL(resolve(gen, 'articles.js')).href)

const SITE = (process.env.VITE_SITE_URL ?? 'https://masgib.rohmad.my.id').replace(/\/$/, '')
const BRAND = 'Rohmad'
const shell = readFileSync(resolve(root, 'dist/index.html'), 'utf8')

if (!shell.includes('<div id="root"></div>')) {
  throw new Error('dist/index.html tidak punya #root — jalankan vite build dulu')
}

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const jsonLd = (a) =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.excerpt,
    datePublished: a.publishedAt,
    dateModified: a.publishedAt,
    author: { '@type': 'Person', name: a.authorName },
    publisher: { '@type': 'Organization', name: 'Rohmad — Kantor Hukum' },
    url: `${SITE}/artikel/${a.slug}`,
    keywords: a.keywords.join(', '),
    inLanguage: 'id-ID',
  })

let count = 0
for (const a of articles) {
  const url = `${SITE}/artikel/${a.slug}`
  const title = `${a.title} — ${BRAND}`
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(a.excerpt)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(a.excerpt)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(a.excerpt)}" />`,
    `<script type="application/ld+json">${jsonLd(a)}</script>`,
  ].join('\n    ')

  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+name="description"[\s\S]*?\/?>/, '')
    .replace(/<meta\s+name="robots"[^>]*>/, '')
    .replace(/<\/head>/, `  ${tags}\n  </head>`)

  const dir = resolve(root, 'dist/artikel', a.slug)
  mkdirSync(dir, { recursive: true })
  writeFileSync(resolve(dir, 'index.html'), html)
  count++
}

console.log(`prerender: ${count} artikel → dist/artikel/<slug>/index.html (${SITE})`)
