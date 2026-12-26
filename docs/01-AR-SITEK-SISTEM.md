# 01 Arsitektur Sistem

Frontend: React 19 + Vite 7 + TypeScript di `/`, berjalan di `127.0.0.1:1234` (dev).
Backend: Laravel 13 + MySQL 8.4 di `/backend`, berjalan di `127.0.0.1:8000` (dev).
Komunikasi: HTTP JSON via cookie Sanctum (stateful). Frontend memanggil `/api/*` di backend; backend tidak memberikan token di body — sesi disimpan di cookie `rohmad-session` dan `XSRF-TOKEN`.

Fitur utama:
- Katalog layanan publik (baca tanpa auth).
- Auth email/password (register, login, logout, forgot/reset password).
- Google OAuth via Laravel Socialite (auto-provision user role `klien`).
- Permintaan konsultasi (publik boleh kirim; admin menilai).
- Dokumen privat per-perkara + endpoint unduh ber-otorisasi.
