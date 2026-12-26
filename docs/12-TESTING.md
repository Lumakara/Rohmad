# 12 Testing

Backend (PHPUnit):
- `php artisan test` — 15 test, 35 assertion, semua hijau.
- Test pakai SQLite `:memory:` (jangan sentuh `rohmad_db`).
- Cakupan: katalog publik, admin CRUD layanan, auth (register/login/logout/me/reset), konsultasi.

Frontend:
- `npx tsc -b` — typecheck bersih (tidak ada error baru dari edit ini).
- `npm run build` — build produksi sukses.
- Tidak ada framework unit test frontend saat ini; verifikasi manual lewat build + cek endpoint HTTP nyata.
