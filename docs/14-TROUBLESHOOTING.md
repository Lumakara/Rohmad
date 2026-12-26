# 14 Troubleshooting

- `419 CSRF token mismatch` — pastikan panggil `/sanctum/csrf-cookie` dengan `credentials: 'include'` sebelum POST/PUT/DELETE, dan kirim `X-XSRF-TOKEN` dari cookie.
- `404 /api/services` — route di `routes/api.php` otomatis dapat prefix `/api` dari Laravel; panggil `/api/services`, bukan `/services`.
- `Column not found: sort_order` — migrasi `services` tidak punya kolom `sort_order`; urutkan pakai `id`.
- `Field 'reference' doesn't have a default value` — `ConsultationRequestController@store` harus generate `reference` sebelum `create()`.
- Login 401 — akun demo belum ada di DB; daftar dulu via `/api/register` atau jalankan seeder.
- Cookie sesi tidak tersimpan — pastikan `SESSION_DOMAIN` cocok dan frontend/backend same-site atau same-origin.
