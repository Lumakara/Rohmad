/**
 * Smoke test Rohmad — tanpa dependensi tambahan.
 * Memeriksa aturan kunci docs/16-SECURITY-PRIVACY.md & docs/12-FRONTEND-ARCHITECTURE.md:
 *  - catatan internal tidak pernah diimpor di area klien/publik
 *  - semua route di App.tsx punya file halaman
 *  - data mock tidak memuat email/telepon nyata di luar placeholder invalid
 *  - build output (dist) ada
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..', 'frontend')
let failed = 0
const check = (name, cond, detail = '') => {
  if (cond) console.log(`PASS  ${name}`)
  else {
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
    failed++
  }
}

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? walk(full) : [full]
  })

/* 1. Route -> file */
const app = readFileSync(join(root, 'src/App.tsx'), 'utf8')
const lazyImports = [...app.matchAll(/import\('\.\/(pages\/[^']+)'\)/g)].map((m) => m[1])
check('App.tsx punya route lazy', lazyImports.length >= 11, `${lazyImports.length} ditemukan`)
for (const rel of lazyImports) {
  const ok = ['', '.tsx', '.ts'].some((ext) => existsSync(join(root, 'src', rel + ext)))
  check(`Halaman ada: ${rel}`, ok)
}

/* 2. Catatan internal hanya diimpor area admin */
const internalImporters = walk(join(root, 'src'))
  .filter((f) => /\.(tsx?|ts)$/.test(f))
  .filter((f) => readFileSync(f, 'utf8').includes("internal-notes'"))
  .map((f) => f.replace(root, '').replace(/\\/g, '/'))
check(
  'internal-notes hanya diimpor area admin (dan data internal-notes.ts)',
  internalImporters.every((f) => f.includes('/pages/admin/') || f.endsWith('src/data/internal-notes.ts')),
  internalImporters.join(', '),
)

/* 3. AdminLayout pakai nav role, bukan menu statis */
const layout = readFileSync(join(root, 'src/layouts/AdminLayout.tsx'), 'utf8')
check('AdminLayout memakai navGroupsForRole', layout.includes('navGroupsForRole'))

/* 4. Halaman klien tidak boleh ada — portal klien dihapus, ganti profil publik */
const clientDir = join(root, 'src/pages/client')
const clientDirGone = !existsSync(clientDir)
check('Folder pages/client (portal klien) sudah dihapus', clientDirGone)

/* 5. Area publik bersih dari label "simulasi/demo/fiktif" pada teks tampilan */
const publicRoots = ['src/pages/public', 'src/components', 'src/layouts/PublicLayout.tsx']
const demoCopyRe = /["'`>][^"'`<]*\b(simulasi|fiktif|ilustrasi)\b[^"'`<]*["'`<]/i
const publicFiles = publicRoots.flatMap((rel) => {
  const full = join(root, rel)
  return statSync(full).isDirectory() ? walk(full) : [full]
})
const demoCopy = publicFiles
  .filter((f) => /\.(tsx?|ts)$/.test(f))
  .filter((f) => {
    const text = readFileSync(f, 'utf8')
    return text.split(/\r?\n/).some((line) => {
      if (line.trimStart().startsWith('*') || line.trimStart().startsWith('//')) return false
      return demoCopyRe.test(line)
    })
  })
  .map((f) => f.replace(root, '').replace(/\\/g, '/'))
check(
  'Teks UI publik bebas label simulasi/fiktif/ilustrasi',
  demoCopy.length === 0,
  demoCopy.join(', '),
)

/* 6. Pusat katalog terpadu + triage dihapus dari beranda dan katalog */
const home = readFileSync(join(root, 'src/pages/public/Home.tsx'), 'utf8')
const servicesPage = readFileSync(join(root, 'src/pages/public/Services.tsx'), 'utf8')
check('QuickTriage dihapus dari pusat katalog', !servicesPage.includes('QuickTriage'))
check('Section triage lama dihapus dari beranda', !home.includes('triage-wrap'))
check('Section layanan unggulan tidak lagi di beranda', !home.includes('Layanan unggulan'))

/* 7. Rute baru & redirect rute lama */
check('Rute /artikel tersedia', app.includes('path="artikel"'))
check('/wawasan dialihkan ke /artikel', /path="wawasan"\s+element=\{<Navigate to="\/artikel"/.test(app))
check('/wawasan/:slug mempertahankan slug', app.includes('RedirectSlug'))
check('Alias pusat katalog tersedia', app.includes('path="layanan-khusus"'))

/* 8. Asisten CS AI siap dengan konfigurasi kustom */
check('FloatingAiAssistant terpasang di layout publik', readFileSync(join(root, 'src/layouts/PublicLayout.tsx'), 'utf8').includes('FloatingAiAssistant'))
const ai = readFileSync(join(root, 'src/lib/aiClient.ts'), 'utf8')
check('aiClient memakai endpoint /chat/completions', ai.includes('/chat/completions'))
check('aiClient membaca env VITE_AI_BASE_URL', ai.includes('VITE_AI_BASE_URL'))
check('aiClient tanpa penyimpanan browser', !ai.includes('localStorage') && !ai.includes('sessionStorage') && !ai.includes('indexedDB'))
check('Admin pengaturan tidak lagi meminta baseUrl/apiKey/model AI', (() => {
  const s = readFileSync(join(root, 'src/pages/admin/Settings.tsx'), 'utf8')
  return !s.includes('saveAiConfig') && !s.includes('id="ai-base"') && !s.includes('id="ai-key"')
})())

/* 9. Nama demo, bukan nama asli yang dikarang — dataset utama pakai "Demo" */
const ops = readFileSync(join(root, 'src/data/operations.ts'), 'utf8')
check('Email mock memakai domain .invalid', !/@(?!contoh\.invalid)[a-z]+\.(com|co\.id|id)/i.test(ops))
check('Referensi perkara memakai prefix DEMO-', [...ops.matchAll(/reference:\s*'([^']+)'/g)].every((m) => m[1].startsWith('DEMO-')))

/* 10. Build output ada */
check('dist/index.html ada (jalankan npm run build)', existsSync(join(root, 'dist/index.html')))

/* 11. Data terpisah: file catatan internal ada dan tipe terpisah */
const internal = readFileSync(join(root, 'src/data/internal-notes.ts'), 'utf8')
const types = readFileSync(join(root, 'src/data/types.ts'), 'utf8')
check('InternalNote audience internal-only', internal.includes("audience: 'internal'"))
check('ClientProgressNote punya approval', types.includes("approval: 'disetujui' | 'menunggu-persetujuan'"))

console.log(failed === 0 ? '\nSemua smoke test lulus.' : `\n${failed} smoke test gagal.`)
process.exit(failed === 0 ? 0 : 1)
