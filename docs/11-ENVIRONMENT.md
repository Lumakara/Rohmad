# 11 Environment

Frontend (`.env` di root):
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — masih ada untuk modul lama (belum dipindah).
- `VITE_API_URL` — base URL backend Laravel (dev: `http://127.0.0.1:8000`).
- `NEOXR_API_KEY` — kunci AI (server-side, tidak difleksikan ke browser lewat VITE_).

Backend (`.env` di `/backend`):
- `APP_URL=http://127.0.0.1:8000`, `SESSION_DOMAIN=127.0.0.1`
- `DB_CONNECTION=mysql`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_DATABASE=rohmad_db`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — OAuth.
- `MAIL_MAILER=log` — reset password hanya ditulis ke log (dev).
