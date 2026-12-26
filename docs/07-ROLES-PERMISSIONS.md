# 07 Roles & Permissions

Roles: `super-admin`, `admin-layanan`, `advokat`, `staf-admin`, `klien`.
- Middleware `role:super-admin,admin-layanan` melindungi tulis katalog dan manajemen konsultasi.
- `auth:sanctum` melindungi `/me`, `/logout`, dan dokumen privat.
- Endpoint publik (`/services`, `/consultation-requests` POST, auth, Google OAuth) tidak butuh login.
- Peringatan: role hanya mengubah tampilan di frontend prototype. Izin keamanan ditegakkan di sisi server (controller/middleware), bukan di frontend.
