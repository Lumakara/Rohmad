# ADMIN_DOMAIN_SECURITY.md — Rohmad
2026-12-28

## Rencana (BLOCKED sampai pemilik konfirmasi domain produksi)
- Admin subdomain acak entropi tinggi, terpisah dari domain publik.
- Jangan pakai nama admin/dashboard/panel/control.
- Simpan konfigurasi aktual di env/Vault, bukan repo.

## Peta dependensi yang wajib dipetakan sebelum pindah
| Komponen | Saat ini | Target |
|---|---|---|
| Cookies | domain publik | scope subdomain admin |
| SESSION_DOMAIN | kosong | .admin.example (atau host-only) |
| SANCTUM_STATEFUL_DOMAINS | localhost dev | admin.example + localhost |
| CORS allowed_origins | frontend dev | https://admin.example |
| CSRF trusted origins | default | https://admin.example |
| API base URL | /api same-origin | https://api.example atau admin.example/api |
| Redirect URL / OAuth callback | dev localhost | https://admin.example/auth/callback |
| Nginx vhost | satu vhost | vhost terpisah + TLS |
| Cloudflare DNS | masgib | subdomain acak → proxy |
| SSL/TLS | vhost saat ini | sertifikat subdomain (certbot/Cloudflare) |

## Kontrol keamanan wajib
- Auth kuat + role-based authorization.
- MFA bila kompatibel.
- Session Secure/HttpOnly/SameSite.
- CSRF + rate limiting + brute-force protection.
- Security headers + audit log + access log.
- CORS ketat. Proteksi endpoint internal.
- Cloudflare Access atau setara jika sesuai.

## Rekomendasi aman
- Jangan pindahkan admin sebelum dependensi di atas dipetakan & diuji di staging.
- Uji login loop, session tidak terbaca, API gagal.
- Backup DNS/konfigurasi sebelum perubahan.

## Status: NOT STARTED — butuh konfirmasi domain produksi & akses VPS/Cloudflare.
