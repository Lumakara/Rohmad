# SECURITY_AUDIT_REPORT.md — Rohmad
2026-12-28

## Domain / URL
- Publik: https://masgib.rohmad.my.id (kandidat belum terverifikasi via curl — DNS → 68.183.183.232, timeout dari mesin ini).
- Brand: rohmad.web.id (belum diverifikasi).
- Admin route: /p7Qk2vX9aF (obfusasi slug, bukan kontrol akses). Tidak dicantumkan di robots.txt/sitemap.

## Autentikasi & Sesi
- Laravel Sanctum. SANCTUM_STATEFUL_DOMAINS hanya localhost dev. SESSION_DOMAIN kosong.
- .env backend lokal: APP_ENV=local, APP_DEBUG=true, DB_CONNECTION=sqlite. Belum prod-ready.
- Cookie: Secure/HttpOnly/SameSite perlu verifikasi di produksi.
- MFA belum ada.
- Rate limit / brute force: perlu verifikasi di Nginx/Laravel.
- CSRF: Laravel default. CSRF trusted origins perlu mapping saat admin dipisah subdomain.
- CORS: ketat di config/cors.php.
- Login loop saat pemisahan domain: belum diverifikasi.

## Keamanan Frontend
- CSP di vercel.json + vhost-masgib.conf. connect-src 'self' (vhost); vercel masih menyebut Supabase/Neoxr (warisan).
- Tidak ada inline script eksternal di build publik (kecuali tema lokal di index.html).
- localStorage dipakai untuk tema saja (rohmad:theme). Tidak ada token di localStorage/sessionStorage/IndexedDB (sesuai aturan).
- XSS: React escape otomatis. Input konsultasi perlu sanitasi server-side.

## TLS / Header
- HTTPS redirect: perlu verifikasi Nginx.
- HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy: terdefinisi vhost, belum diuji produksi.
- CSP enforcement: belum dilakukan (belum ada report-only monitoring).

## Database & Backup
- MySQL 8.4 di VPS; lokal pakai sqlite. Backup belum diverifikasi.
- Data klien asli: tidak dipakai untuk eksperimen SEO.

## Data sensitif
- Tidak ada secret di repo, log, atau frontend bundle. .env tidak di-commit.
- APP_KEY, DB_PASSWORD, GOOGLE_CLIENT_SECRET, MAIL_PASSWORD, TELEGRAM_* tokens, NEOXR_API_KEY di .env (REDASKED).

## Status
- Verifikasi produksi: BLOCKED (curl timeout).
- Verifikasi header live: BLOCKED.
- Admin subdomain: NOT STARTED.
