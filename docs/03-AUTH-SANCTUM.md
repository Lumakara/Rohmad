# 03 Autentikasi Sanctum (SPA Cookie)

- Driver sesi: database, `SESSION_LIFETIME=120` menit.
- Cookie: `rohmad-session` (HttpOnly, SameSite=Lax), `XSRF-TOKEN` (baca di JS untuk header `X-XSRF-TOKEN`).
- Endpoint mutate (`POST /login`, `/register`, `/logout`, dll.) butuh CSRF cookie terlebih dahulu: panggil `/sanctum/csrf-cookie` dengan `credentials: 'include'`.
- Frontend `apiFetch` selalu menyertakan `credentials: 'include'` agar cookie ikut dalam permintaan lintas origin.
- `GET /me` digunakan untuk sinkronisasi sesi saat halaman dimuat ulang.
- Logout menghapus token, invalidate session, dan regenerate token CSRF.
