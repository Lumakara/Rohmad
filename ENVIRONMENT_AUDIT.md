# ENVIRONMENT_AUDIT — Pemeriksaan Lingkungan & Project Rohmad

**Tanggal audit:** 25 Desember 2026  
**Auditor:** Hermes Agent (otomatis via terminal + file tools)  
**Project:** Rohmad (React + Vite) di `C:\Users\shisi\roh`  
**Tujuan:** Persiapan migrasi backend Supabase → Laravel 13

---

## 1. Kondisi Komputer

| Item | Nilai |
|------|-------|
| Workspace | `C:\Users\shisi\roh` (MSYS bash: `/c/Users/shisi/roh`) |
| Hostname | `Shisi` |
| Username | `shisi` |
| Shell | `bash` (Git-Bash / MSYS) |
| Node.js | `v26.15.0` |
| npm | `11.21.3` |
| Git | `2.56.1.windows.2` |

Terminal bash dapat menjalankan perintah POSIX (`ls`, `grep`, `which`, `pwd`, dll.). Node.js dan npm sudah siap di PATH.

---

## 2. Kondisi Project React

Struktur folder terlihat lengkap dan sehat:

```
roh/
├── .env              (konfigurasi Supabase — ada)
├── .env.example
├── .env.local
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── eslint.config.js
├── vercel.json
├── AGENTS.md
├── TASKS.md
├── README.md
├── CHANGELOG.md
├── public/
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── components/        (admin, Bits, FloatingAiAssistant, ServiceCard, dll.)
│   ├── context/           (SessionContext.tsx)
│   ├── data/              (services, team, articles, dll.)
│   ├── layouts/           (PublicLayout, AdminLayout, AdminGate)
│   ├── lib/               (supabase, adminAuth, aiClient, dll.)
│   ├── pages/
│   │   ├── public/        (Home, Services, Login, Consultation, dll.)
│   │   └── admin/         (Dashboard, Clients, Matters, Settings, dll.)
│   ├── styles/
│   └── vite-env.d.ts
├── supabase/              (functions, migrations, schema.sql)
├── scripts/               (smoke-test, admin-check, dll.)
├── docs/                  (20 file dokumentasi)
├── dist/                  (build lama)
└── node_modules/          (sudah terinstal)
```

**Status:** Project React siap digunakan. `node_modules` sudah ada, artinya `npm install` pernah dijalankan.

---

## 3. Kondisi PHP dan Composer

| Item | Hasil |
|------|-------|
| PHP (`php -v`) | **TIDAK DITEMUKAN** — tidak ada di PATH, juga tidak ditemukan di lokasi umum (`/c/xampp/php/php.exe`, `/c/Program Files/php/php.exe`, lokasi Laragon umum). |
| Composer | Ditemukan sebagai file `.phar` di `C:\ProgramData\ComposerSetup\bin\composer.phar`, tetapi **tidak ada binary `composer` global** di PATH. |
| Laravel | **BELUM ADA** — tidak ada `artisan`, tidak ada `vendor/`, tidak ada proyek Laravel di workspace. |

**Masalah utama:** PHP 8.3 belum terpasang atau belum masuk ke PATH. Composer hanya tersedia sebagai `.phar` tanpa wrapper global.

---

## 4. Kondisi MySQL

| Item | Hasil |
|------|-------|
| MySQL CLI (`mysql`) | **TIDAK DITEMUKAN** di PATH. |
| MySQL server (`mysqld`) | **TIDAK DITEMUKAN** di PATH. |
| Laragon (`C:\laragon`) | **TIDAK ADA** folder `C:\laragon`. |
| XAMPP (`/c/xampp`) | Tidak ditemukan `mysql/bin/mysql.exe`. |

**Masalah utama:** MySQL 8.4 dari Laragon belum terpasang, tidak berjalan, atau tidak terdeteksi di komputer ini.

---

## 5. Integrasi Supabase yang Ditemukan

Supabase terintegrasi di banyak bagian project React. Ditemukan di:

### File konfigurasi & environment
- `.env` — `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_DB_URL` (password disamarkan sebagai `***`).

### Kode React (`src/`)
1. `src/lib/supabase.ts` — inisialisasi klien Supabase (createClient)
2. `src/lib/adminAuth.ts` — autentikasi admin melalui Supabase
3. `src/lib/adminCrud.ts` — operasi CRUD admin ke Supabase
4. `src/lib/adminOps.ts` — operasi admin tambahan
5. `src/lib/catalog.ts` — data katalog layanan (kemungkinan dari Supabase)
6. `src/lib/clientPortal.ts` — portal klien
7. `src/lib/consultation.ts` — konsultasi
8. `src/lib/invoice.ts` — invoice
9. `src/lib/aiClient.ts` — klien AI (kemungkinan melalui Supabase edge function)
10. `src/context/SessionContext.tsx` — sesi pengguna (Supabase Auth)
11. `src/components/admin/SupabaseConnectionPanel.tsx` — panel koneksi Supabase di admin
12. `src/layouts/AdminLayout.tsx` — layout admin (menggunakan Supabase)
13. `src/pages/public/Login.tsx` — halaman login (Supabase Auth)
14. `src/vite-env.d.ts` — type environment Supabase

### Fungsi & migrasi Supabase (`supabase/`)
- `supabase/functions/` — 4 edge function: `chat-proxy`, `invoice-proxy`, `archive-sweep`, `error-telemetry`, plus shared `_shared/` (cors, telegram)
- `supabase/migrations/` — 10 file migrasi SQL (dari `20261220` hingga `20261230`)
- `supabase/schema.sql` — skema database lengkap

**Total file terkait Supabase:** sekitar 27 file di `src/` dan `supabase/`.

---

## 6. Persiapan yang Masih Diperlukan

Sebelum memulai pembuatan backend Laravel 13, hal berikut harus tersedia:

1. **PHP 8.3** — harus diinstal dan masuk ke PATH (saran: XAMPP, Laragon, atau PHP standalone untuk Windows).
2. **Composer** — harus tersedia sebagai perintah `composer` global (saat ini hanya `.phar` di `C:\ProgramData\ComposerSetup\bin\composer.phar`).
3. **MySQL 8.4 (Laragon)** — harus diinstal dan berjalan. Saat ini tidak terdeteksi sama sekali.
4. **Laravel Installer** — belum terpasang (`laravel` command belum ada). Akan diinstal via Composer setelah Composer siap.
5. **Database MySQL** — belum ada. Harus dibuat nanti (dengan persetujuan Anda).

---

## 7. Rekomendasi Langkah Selanjutnya

1. **Install PHP 8.3** (misalnya via XAMPP atau Laragon) dan pastikan `php -v` bekerja di terminal.
2. **Install Composer** secara lengkap sehingga perintah `composer` tersedia di PATH (bukan hanya `.phar`).
3. **Install Laragon + MySQL 8.4**, pastikan MySQL berjalan dan bisa diakses via `mysql` CLI.
4. **Install Laravel Installer** via Composer: `composer global require laravel/installer`.
5. **Buat proyek Laravel baru** di folder terpisah (tidak menimpa project React yang ada): `laravel new backend`.
6. **Konfigurasi `.env` Laravel** untuk koneksi MySQL (host Laragon, port 3306).
7. **Setelah backend siap**, baru hubungkan frontend React ke backend Laravel melalui API (Sanctum untuk autentikasi).

**Peringatan:** Jangan menghapus atau mengubah file project React saat ini. Jangan menghapus folder `supabase/`. Migrasi database hanya dilakukan setelah Anda menyetujui.

---

*Laporan ini hanya berisi hasil pemeriksaan. Tidak ada file yang diubah, tidak ada database yang dibuat, dan tidak ada package yang diinstal.*
