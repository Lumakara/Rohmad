# 04 Google OAuth (Socialite)

- Redirect: `GET /auth/google?redirect_to=<url>`.
- Callback: `GET /auth/google/callback` — verifikasi token Google, cari atau buat user (`users.email`).
- Auto-provision: user baru diberi role `klien` dan dicatat aktivitas login.
- Setelah callback, browser diarahkan kembali ke `redirect_to` (default `APP_FRONTEND_URL` atau `/login?google=success`).
- Kunci OAuth (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) diambil server-side dari `.env`, tidak pernah dikirim ke browser.
