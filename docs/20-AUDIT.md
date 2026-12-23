# 20 — Laporan Audit Teknis & Keamanan

Tanggal audit: 2026-12-24. Lingkup: repo `C:\Users\shisi\roh`, build produksi (`dist/`), project Supabase `wmugebenrxlewcfnstwd`.
Metode: eksekusi nyata — `npm run build`, `npm run lint`, `npm test`, CDP headless Chrome (84 kombinasi rute×viewport×tema),
HTTP langsung ke PostgREST/Storage/Auth/Edge Functions, dan akun QA disposable.

Semua data uji fiktif. Tidak ada data pribadi/perkara nyata yang dibuat atau ditampilkan.

---

## 1. Ringkasan

| Area | Status | Bukti |
| --- | --- | --- |
| Build | LULUS | `✓ built in 40.47s`, `BUILD_EXIT=0` |
| Lint | LULUS | `npx eslint .` EXIT=0, tanpa keluaran |
| Smoke test | LULUS | `Semua smoke test lulus.` |
| Layout responsif | LULUS | 84/84 kombinasi, overflow horizontal = 0 |
| Tema light/dark | LULUS | tidak ada gradient dekoratif; shadow = drop-shadow gelap, bukan neon |
| RLS isolasi klien | LULUS | akun B: 0 baris data akun A, termasuk akses by-id |
| RLS filter catatan internal | LULUS | `approval='menunggu-persetujuan'` tidak terlihat klien |
| Tulis klien | LULUS | insert matter → `42501 RLS`, patch klien → 0 baris |
| Storage | CUKUP, ADA RISIKO | upload anon → 403; tapi bucket tanpa batas tipe/ukuran |
| Edge Function | BELUM DEPLOY | `chat-proxy`, `invoice-proxy` → `NOT_FOUND` |
| Login Google | RUSAK | `auth/v1/settings` → `google: false` |
| Registrasi email | BELUM SIAP | `mailer_autoconfirm: false`, SMTP belum dikonfigurasi |
| SEO / deploy | KOSONG | tanpa robots, sitemap, og:*, favicon, rewrite, header keamanan |
| Git | BELUM ADA COMMIT | `master` tanpa commit pertama |

---

## 2. Temuan berdasarkan tingkat keparahan

### TINGGI

**H-1. `chat-proxy` dirancang tanpa autentikasi dan tanpa rate limit.**
`supabase/functions/chat-proxy/index.ts:3` menyebut deploy `--no-verify-jwt`, `:32` `Access-Control-Allow-Origin: *`.
Saat ini function belum dideploy (404), jadi belum bisa dieksploitasi. Setelah deploy, siapa pun di internet dapat memanggilnya
berulang tanpa akun dan menguras kuota `NEOXR_API_KEY` milik operator — biaya langsung ke pemilik.
Perbaikan: wajibkan JWT (`supabase.auth.getUser()` di awal handler), tolak anon, tambah kuota per-IP/per-user.

**H-2. Tombol "Masuk dengan Google" selalu gagal.**
`Login.tsx:148` memanggil `signInWithOAuth({ provider: 'google' })`; `GET /auth/v1/settings` mengembalikan `"google": false`.
Klik tombol → error provider tidak aktif. Perbaikan: aktifkan provider Google + isi Client ID/Secret, atau sembunyikan tombol
selama provider nonaktif.

**H-3. Registrasi email belum bisa dipakai.**
`mailer_autoconfirm: false` dan SMTP bawaan Supabase berbagi kuota sangat kecil. Pendaftar nyata akan menunggu email konfirmasi
yang mungkin tidak pernah datang. Perbaikan: konfigurasi SMTP kustom (Resend/SendGrid) atau aktifkan autoconfirm selama prototype.

### SEDANG

**M-1. Bucket `sapahukum-media` publik tanpa batas.**
`file_size_limit: null`, `allowed_mime_types: null`, `public: true`. Saat ini upload anon ditolak RLS (403, benar), tetapi begitu
ada policy upload untuk user login, klien dapat mengunggah file berukuran/bertipe apa pun (termasuk HTML/SVG yang bisa jadi XSS
bila disajikan dari domain yang sama). Perbaikan: set `file_size_limit` (mis. 5 MB) + `allowed_mime_types` (image/jpeg, image/png,
image/webp, application/pdf).

**M-2. Tidak ada header keamanan.**
`curl -I` ke build produksi: tidak ada `Content-Security-Policy`, `X-Frame-Options`, `Referrer-Policy`, `X-Content-Type-Options`,
`Strict-Transport-Security`, `Permissions-Policy`. Aplikasi bisa di-iframe (clickjacking). Perbaikan: tambahkan header lewat
`vercel.json` / `public/_headers` sesuai platform deploy.

**M-3. Tidak ada konfigurasi rewrite SPA.**
Tidak ada `vercel.json`, `netlify.toml`, maupun `public/_headers`. Preview lokal melayani semua rute 200, tetapi di hosting statis
`/admin/monitoring` dan `/profil` akan 404 saat dibuka langsung atau di-refresh, karena tidak ada fallback ke `index.html`.

**M-4. SEO dasar tidak ada.**
Tidak ada `robots.txt`, `sitemap.xml`, `og:*`, `canonical`, maupun favicon. `document.title` tidak pernah diubah per rute — semua
halaman tampil dengan satu judul dari `index.html`. `grep -rn "document.title" src/` → 0 hasil. Perbaikan: hook `useDocumentTitle`
+ metadata per rute, atau `react-helmet-async` (hindari dependensi baru bila cukup hook kecil).

**M-5. File kerja ikut untracked.**
`build.log`, `dev-roh.log`, `.tmp-video.html`, `public/probe.html` ada di root tanpa entri `.gitignore`. Tambahkan ke `.gitignore`
atau hapus.

### RENDAH

**L-1. `alt=""` pada gambar informatif.**
11 dari 16 `<img>` memakai `alt=""`. Beberapa memang dekoratif (poster hero, kartu), tetapi gambar artikel di
`ArticleDetail.tsx:157` dan `Articles.tsx:181` adalah konten utama dan seharusnya memakai judul artikel sebagai alt.

**L-2. Kontras teks pada hero foto.**
Pemeriksaan visual dark theme `/tentang`: link "Lihat Layanan" (ghost, abu di atas foto ramai) paling lemah di halaman. Eyebrow
juga kecil. Beri latar semi-opak atau naikkan kontras.

**L-3. Bundle utama 505 kB (147 kB gzip).**
Vite memberi peringatan `> 500 kB`. Chunk terbesar `index-BReOG9t-.js`; `motion` 187 kB. Belum kritis, tetapi
`manualChunks` untuk `motion` akan memperbaiki first load.

**L-4. Klien melihat data demo tanpa login.**
`useDemoMode()` selalu `active: true` (`lib/demo.ts:22-23`), sehingga `/profil` menampilkan "Klien Demo A" beserta perkara,
tagihan, dan dokumen fiktif tanpa autentikasi apa pun. Ini sesuai AGENTS.md butir 7 (hanya dashboard DEMO tanpa autentikasi), dan
ada strip penanda Demo. Tetapi halaman yang sama juga merender data nyata bila user login (`portal.mode === 'live'`), sehingga
satu URL punya dua perilaku. Pastikan strip Demo selalu tampil di jalur demo dan tidak pernah di jalur live.

---

## 3. Verifikasi yang dilakukan (bukti mentah)

### RLS — akun A (pemilik data)
```
clients                [{... "reference":"SH-CC12E522","display_name":"Klien QA Portal"}]
matters                [{... "reference":"QA-M-1","title":"QA Perkara Isolasi"}]
invoices               [{... "reference":"QA-INV-1","amount":1500000.00}]
documents              [{"label":"QA Dokumen Klien","status":"terverifikasi"}]
client_progress_notes  [{"title":"QA Progres Disetujui","approval":"disetujui"}]
```
Catatan `QA Progres DRAFT INTERNAL` (`approval='menunggu-persetujuan'`) TIDAK muncul → filter bekerja.

### RLS — akun B (penyusup)
```
clients                [{"id":"b0bc3162-...","reference":"SH-4CF536BD","display_name":"Klien QA Dua"}]
matters                []
invoices               []
documents              []
client_progress_notes  []
client_messages        []
by-id matter akun A    []
by-id client akun A    []
insert matter          {"code":"42501","message":"new row violates row-level security policy for table \"matters\""}
patch klien sendiri    []   (0 baris, ditolak diam-diam)
rpc my_client_id       "b0bc3162-..."  (benar, hanya miliknya)
```

### Trigger pendaftaran
```
POST /auth/v1/admin/users (user_metadata.display_name = "Klien QA Portal")
→ clients [{"reference":"SH-CC12E522","display_name":"Klien QA Portal","user_id":"4efaa7e2-..."}]
```
Baris `clients` dibuat otomatis oleh `handle_new_client_user`, reference acak, bukan dari data pribadi.

### Storage
```
POST /storage/v1/object/sapahukum-media/uploads/qa-probe.txt (anon)
→ 400 {"statusCode":"403","message":"new row violates row-level security policy"}
GET  /storage/v1/bucket
→ [{"name":"sapahukum-media","public":true,"file_size_limit":null,"allowed_mime_types":null}]
```

### Anon key
Semua tabel klien → `[]`. `admin_users`, `advocates`, `articles` → tidak terbaca anon. Tidak ada kebocoran lewat publishable key.

### Rahasia di bundle
`dist/` tidak mengandung `sbp_`, `service_role`, atau nilai `NEOXR_API_KEY`. Yang ada hanya publishable key (memang publik),
URL project, dan tiga variabel `VITE_EMAILJS_*`. String "NEOXR" di `Settings-DDfUsjz8.js` hanya teks instruksi deploy.

### Layout — 84 kombinasi
21 rute × {390×844, 1280×720} × {light, dark}. Overflow horizontal: 0. Gradient dekoratif: 0 (kecuali pola titik `.dot-grid` di
`/masuk`, disengaja). "Glow" yang terdeteksi = `box-shadow: rgba(0,0,0,0.4)`, yaitu drop shadow biasa. Console error hanya
`404 /favicon.ico` dan `ERR_CACHE_OPERATION_NOT_SUPPORTED` (artefak headless).

---

## 4. Batasan audit ini

- Edge Functions tidak bisa diuji perilakunya karena belum dideploy.
- Tidak ada `psql` maupun `sbp_` token di lingkungan ini, jadi migrasi dan status RLS tidak diverifikasi lewat SQL langsung —
  hanya lewat perilaku HTTP PostgREST (yang justru lebih mewakili serangan nyata).
- Uji tulis oleh klien hanya diuji pada `matters` dan `clients`; tabel lain mengandalkan pola policy yang sama.
- Pemeriksaan aksesibilitas terbatas pada inspeksi atribut + visual, bukan audit WCAG penuh dengan pembaca layar.

---

## 5. Dua puluh pertanyaan untuk pemilik produk

1. Platform hosting mana yang dipakai saat peluncuran (Vercel, Netlify, Cloudflare Pages)? Ini menentukan bentuk file rewrite/header.
2. Domain resmi apa, dan apakah `sapahukum` sudah final sebagai nama merek?
3. Apakah provider Google login akan diaktifkan? Kalau tidak, tombolnya dihapus atau diganti apa?
4. SMTP kustom mana yang dipakai untuk email konfirmasi dan notifikasi?
5. Apakah pendaftaran publik dibuka saat peluncuran, atau klien dibuatkan akun oleh admin?
6. Batas ukuran dan tipe file apa yang diizinkan untuk unggahan dokumen/bukti?
7. Apakah bucket `sapahukum-media` harus tetap publik, atau diubah privat + signed URL?
8. Siapa yang berwenang menyetujui catatan progres sebelum terlihat klien — advokat, admin, atau keduanya?
9. Apakah klien boleh mengunggah dokumen sendiri, atau unggahan hanya lewat admin pada fase awal?
10. Apakah `chat-proxy` perlu dibatasi per akun login? Berapa kuota pesan per hari?
11. Siapa pemilik `NEOXR_API_KEY`, dan apa batas biaya bulanannya?
12. Apakah invoice yang dibuat lewat `invoice-proxy` mengikat secara hukum, atau hanya pratinjau?
13. Kebijakan retensi data: berapa lama data klien dan dokumen disimpan setelah perkara selesai?
14. Apakah dibutuhkan jejak audit (`audit_logs`) untuk setiap perubahan data oleh admin? Saat ini belum ada tabelnya.
15. Nomor WhatsApp, email, alamat, dan jam operasional resmi yang boleh dipublikasikan?
16. Nominal "harga mulai dari" per layanan: sudah ada angka resmi, atau tetap disembunyikan?
17. Apakah artikel akan dikelola dari dashboard (`/admin/konten`) atau dari CMS eksternal?
18. Apakah versi Bahasa Inggris diluncurkan bersamaan atau menyusul?
19. Apakah diperlukan halaman Kebijakan Privasi dan Syarat Layanan sebelum rilis publik? Saat ini belum ada.
20. Siapa yang akan menerima laporan error produksi (Sentry atau sejenisnya)? Saat ini tidak ada pelaporan error terpusat.

---

## 6. Urutan perbaikan yang disarankan

1. H-1, H-2, H-3 — tanpa ini, fitur akun dan AI tidak bisa dipakai klien nyata.
2. M-1, M-2, M-3 — tanpa ini, deploy publik berisiko dan rute dalam akan 404.
3. M-4, M-5, L-1, L-2 — kualitas dan aksesibilitas.
4. L-3, L-4 — optimasi dan kejelasan perilaku demo.
