# ENVIRONMENT_AUDIT — Pemeriksaan Lingkungan & Project Rohmad (Perbaruan)

**Tanggal audit:** 25 Desember 2026  
**Auditor:** Hermes Agent (otomatis via terminal + file tools)  
**Project:** Rohmad (React + Vite) di `C:\Users\shisi\roh`  
**Tujuan:** Persiapan migrasi backend Supabase → backend mandiri menggunakan Laravel 13 dan MySQL 8.4.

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
| PHP | **8.3.38** (CLI) — `php -v` jalan setelah `extension=zip` di-activate di php.ini |
| MySQL | **8.4.3** (CLI) — `mysql -u root -e "SHOW DATABASES;"` aktif, `rohmad_db` ada |

## 2. Kondisi Project React

Struktur folder lengkap dan siap pakai:

```
roh/
├── .env              (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, dll. — ada)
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
│   ├── lib/               (supabase.ts, adminAuth.ts, dll.)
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

**Status:** Project React siap digunakan. `node_modules` ada, artinya `npm install` pernah dijalankan.

## 3. Kondisi PHP & MySQL

| Item | Hasil |
|------|-------|
| PHP 8.3.38 | ✓ `php -v` aktif di Laragon (`C:\Users\shisi\laragon\bin\php\php-8.3.38-Win32-vs16-x64\php.exe`) |
| MySQL 8.4.3 | ✓ aktif, `rohmad_db` terbuat (`CREATE DATABASE rohmad_db`) |
| Composer | ✓ `composer.phar` di `C:\Users\shisi\laragon\bin\composer\composer.phar` |
| Laravel | ✗ belum terinstal (diperlukan `backend/` folder) |
| Composer PATH | ✗ tidak ada global `composer` command, hanya `.phar` di Laragon |

## 4. Integrasi Supabase (Ringkas)

27 file di `src/` + `supabase/` mengandung referensi Supabase:

- **Auth**: `supabase.auth` (signIn, refreshSession, signOut), `admin_users` table untuk role
- **Data**: `supabase.from('clients')`, `supabase.from('advisors')`, `supabase.from('matters')`, dll.
- **Realtime**: `live: { text: 'Live', hint: 'Perubahan data langsung tersinkron via Supabase Realtime.' }`
- **Storage**: `supabase.storage.from(BUCKET).list()`, `supabase.storage.from(BUCKET).upload()`
- **Edge Functions**: `chat-proxy`, `invoice-proxy`, `archive-sweep`, `error-telemetry`
- **Admin Panel**: `SupabaseConnectionPanel.tsx` menampilkan status koneksi dan tombol deploy
- **Demo Mode**: Semua fitur aktif dengan data mock lokal jika Supabase tidak dikonfigurasi

**Catatan Keamanan**:
- Admin Auth memakai `admin_users` table (role: `super_admin`, `admin`, `moderator`, `viewer`)
- RLS (Row Level Security) aktif di semua tabel: admin bisa lihat semua, user lain hanya lihat diri sendiri
- `is_admin()` function memungkinkan supabase Auth di-deploy ke Laravel Sanctum

## 5. Persiapan yang Masih Diperlukan

1. Laravel 13 belum terinstal — butuh `backend/` folder
2. MySQL `rohmad_db` sudah ada, tapi perlu user/role di Laravel
3. Laravel Sanctum + Socialite belum terpasang
4. `.env` Laravel belum dibuat — perlu `APP_URL`, `DB_CONNECTION`, `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`
5. Laravel Sanctum cookie-based session (SPA mode) perlu dikonfigurasi

## 6. Rekomendasi Langkah Selanjutnya

1. **Install Laravel 13** di `backend/` (butuh PHP zip extension aktif — sudah dilakukan)
2. **Buat database user** di MySQL untuk Laravel (root → `rohmad_user`)
3. **Pasang Sanctum + Socialite** via Composer
4. **Konfigurasi `.env` Laravel** untuk koneksi MySQL dan domain local
5. **Buat Laravel Sanctum session** (cookie-based) dan integrasi dengan React via API
6. **Implementasi Google OAuth** setelah kredensial tersedia

Sesi ini berakhir sementara. Tunggu Laravel install selesai.