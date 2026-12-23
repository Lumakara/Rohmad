# SapaHukum — Kantor Hukum & Platform Layanan Digital

Prototype frontend website **SapaHukum**: kantor hukum sekaligus platform digital yang mengelola
layanan kantor dan advokat mitra. Dibangun dengan React 19 + Vite + TypeScript, tanpa backend,
tanpa database produksi, dan tanpa integrasi pembayaran/unggah dokumen nyata.

Dokumentasi produk ada di `docs/` dan menjadi acuan utama. Aturan kerja agen ada di `AGENTS.md`.

## Menjalankan proyek

```bash
npm install
npm run dev      # server pengembangan
npm run build    # build produksi (tsc -b && vite build)
npm run preview  # pratinjau hasil build
npm run lint     # eslint
npm test         # smoke test aturan kunci (node scripts/smoke-test.mjs)
```

## Rute

| Rute | Isi |
| --- | --- |
| `/` | Beranda: hero video sinematik, kategori masalah, tentang + statistik, alur kerja 3 langkah, kartu nilai, tim advokat, monitor layanan, artikel terbaru, CTA konsultasi |
| `/layanan` | Pusat katalog layanan: hero katalog, pencarian cepat (kebutuhan + urgensi), layanan unggulan, filter kategori, katalog lengkap |
| `/layanan/:slug` | Detail layanan: ringkasan & alur, dokumen syarat, estimasi biaya awal & FAQ |
| `/layanan-khusus` | Alias → `/layanan` (redirect permanen) |
| `/katalog-layanan` | Alias → `/layanan` (redirect permanen) |
| `/artikel` | Daftar artikel edukasi |
| `/artikel/:slug` | Detail artikel |
| `/wawasan`, `/wawasan/:slug` | Rute lama → `/artikel` (slug dipertahankan) |
| `/kontak` | Kontak kantor dan kanal komunikasi |
| `/konsultasi` | Formulir pengajuan konsultasi (validasi klien-side) |
| `/masuk` | Masuk / daftar portal klien |
| `/portal` | Portal klien (simulasi UI): ringkasan, perkara, jadwal, komunikasi, dokumen, pembayaran, profil |
| `/admin` | Dashboard internal (simulasi role-based UI): permintaan, klien, perkara, penugasan, jadwal, pembayaran, konten, tim, pengaturan |
| `/tentang`, `/tim`, `/monitoring-demo` | Redirect ke bagian beranda (`/#tim`, `/#monitor`) |

## Struktur

```
src/
  pages/public/     halaman publik (Home, Services, ServiceDetail, Articles, ...)
  pages/client/     portal klien
  pages/admin/      dashboard internal
  layouts/          PublicLayout, ClientLayout, AdminLayout
  components/       primitives animasi, kartu layanan, monitor, asisten AI, UI kit
  data/             dataset lokal (layanan, tim, artikel, operasi, catatan internal)
  lib/              pencarian, validasi, i18n, status, klien AI
  styles/           tokens + stylesheet per area; hero-video.css memuat terakhir
scripts/
  smoke-test.mjs    pemeriksaan aturan kunci (route, privasi catatan internal, copy, build)
docs/               PRD, alur, desain, keamanan, pengujian
```

## Catatan implementasi

- **Hero video**: `<video autoPlay loop muted playsInline>` dengan `poster` resolusi tinggi.
  Overlay gradasi Deep Green (`#0F3D3A`) menjaga kontras headline cream dan CTA bordo (WCAG AA+).
  Saat `prefers-reduced-motion: reduce`, elemen video tidak dipasang dan poster tetap tampil.
- **Data**: seluruh nama, nomor referensi, kontak, alamat, jadwal, pembayaran, testimoni, dan
  statistik bersifat rekaan. Tidak ada data pribadi atau perkara nyata.
- **Catatan internal**: `src/data/internal-notes.ts` hanya diimpor area `src/pages/admin/`;
  smoke test gagal bila ada impor dari halaman publik/klien.
- **Biaya**: selalu ditulis sebagai “harga mulai dari”; biaya akhir ditentukan setelah
  konsultasi dan penilaian kompleksitas.
- **Autentikasi/role**: hanya simulasi antarmuka, bukan kontrol akses backend.
- **Bahasa**: antarmuka Bahasa Indonesia, teks terpusat di `src/lib/i18n.ts` agar siap i18n.
- **Asisten AI**: konfigurasi provider disimpan di browser (`src/lib/aiClient.ts`), dengan jalur
  jawaban lokal dari FAQ internal saat provider belum dikonfigurasi.

## Batasan tahap ini

Belum ada backend, autentikasi produksi, database, pembayaran, unggah dokumen, deteksi bahasa
berdasarkan IP/lokasi, maupun integrasi eksternal nyata. Keputusan produk yang masih terbuka
dicatat di `docs/19-OPEN-QUESTIONS.md`.
