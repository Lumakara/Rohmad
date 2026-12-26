# 13 Build & Deploy

Backend:
- `php artisan optimize:clear` — hapus cache route/config setelah ubah routes.
- `php artisan serve --host=127.0.0.1 --port=8000` — server dev.
- Produksi: gunakan web server (Nginx/Apache) + PHP-FPM, jalankan `php artisan config:cache` dan `route:cache`.

Frontend:
- `npm run build` — output ke `dist/`.
- Dev server: `npm run dev` di `127.0.0.1:1234`.
- Proxy Neoxr hanya aktif di dev (`vite.config.ts`); produksi pakai Edge Function atau jawaban internal.
