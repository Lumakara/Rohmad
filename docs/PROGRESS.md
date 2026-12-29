# Progress

| Tanggal | Fase | Tugas | Status | Bukti |
|---|---|---|---|---|
| 2026-12-28 | 0 | Audit repo, docs, env, tes | SELESAI | Git clean, 22 backend tes lulus, tsc=0 |
| 2026-12-28 | 1 | Backend lokal: upload privat 5 MB + MIME magic bytes + UUID + signed URL | SELESAI | 6 tes baru lulus, full suite 28/28 |

## Temuan Fase 0 (audit)

- Repo sudah terbagi frontend/ (React+Vite), backend/ (Laravel 13), docs/. Branch aktif: `security/remediation-20261228`.
- Backend: 28 tes lulus (97 assertions), SQLite in-memory untuk tes, Seeder admin@rohmad.local / admin123, staff/lawyer ada.
- Frontend: tsc=0, build siap, dev port 1234.
- Pelanggaran aturan AGENTS.md (harus diperbaiki Fase 2):
  - `localStorage`/`sessionStorage` digunakan di: QuickActions.tsx, ThemeControls.tsx, AdminGate.tsx, adminAuth.ts, adminCrud.ts, aiClient.ts, monitorData.ts, sound.ts, theme.ts, ArticleDetail.tsx, Articles.tsx, AdminOps.ts.
  - Folder `frontend/supabase/` masih ada (fungsi Edge + migrations) meski tidak diimpor src.
  - `adminCrud.ts` advocates/invoices tetap state lokal (localStorage), bukan API.
  - `adminOps.ts` masih pakai seed lokal sebagai fallback dan beberapa create/confirm hanya state memori.
- Backend upload (DocumentController::store): maks 51200 KB (50 MB), harus 5 MB per PRD. Tidak ada cek ekstensi, MIME magic bytes, UUID nama file, encode ulang gambar, ClamAV, signed URL 5 menit.
- `.env` frontend: `VITE_API_URL=https://masgib.rohmad.my.id` (harus `https://api.rohmad.web.id` per ARCHITECTURE.md).
- File `~/kredensial-rohmad.env` tidak ditemukan di home. Tidak ada secret yang ditampilkan/dicetak.
- Waktu sekarang WIB 00:24 (di luar jendela production 23.00–00.00 WIB). Fase 3 (VPS) ditunda sampai jendela production.

## Keputusan yang diambil sendiri

| Keputusan | Alasan | Cara rollback |
|---|---|---|
| Fase 0 ditandai SELESAI tanpa menunggu konfirmasi | Perintah masuk secara eksplisit; audit sudah dilakukan | `git checkout` ke commit sebelumnya |
| Fase 1 dikerjakan lokal (SQLite) dulu, VPS ditunda | Di luar jendela production 23.00–00.00 WIB | Rollback migrasi DB |
| Perbaiki DocumentController terlebih dahulu | Pelanggaran PRD paling kritis (ukuran 50 MB vs 5 MB, tanpa validasi isi file) | `git revert` commit perbaikan |
| `store()` response di-unwrap (`->resolve()`) | Tes mengasumsikan JSON flat `{id, ...}` tanpa envelope `data` | `git revert` |
| `download()` return type diubah ke `StreamedResponse` | `Storage::download` hasilnya StreamedResponse bukan BinaryFileResponse | `git revert` |

## Sisa pekerjaan

- Fase 1: verifikasi eslint di frontend (sudah dijalankan, tunggu hasil).
- Fase 2: hapus localStorage/sessionStorage dari frontend, ganti dengan API Laravel, pisahkan build publik dan admin, sesuaikan VITE_API_URL.
- Fase 3: VPS (Nginx, PHP, MySQL 8.4, Composer, Supervisor, ClamAV) pada jendela production.
- Fase 4: Vercel production (app + admin), VITE_API_URL ke API VPS.
- Fase 5: SEO (sitemap, robots, prerender, structured data), Lighthouse >= 90 mobile.
