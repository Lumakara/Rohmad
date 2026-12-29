# Arsitektur

```mermaid
flowchart LR
  U[Pengunjung] --> A[app.rohmad.web.id<br>Vercel]
  D[Admin] --> P[kendali-7qx4m2.rohmad.web.id<br>Vercel]
  A --> API[api.rohmad.web.id<br>Laravel di VPS]
  P --> API
  API --> DB[(MySQL 8.4)]
  API --> F[(Storage privat)]
  S[storage.rohmad.web.id] --> API
```

| Domain | Isi |
|---|---|
| app.rohmad.web.id | Web publik |
| kendali-7qx4m2.rohmad.web.id | Admin (nama acak) |
| api.rohmad.web.id | API |
| storage.rohmad.web.id | Unduhan file, hanya lewat URL bertanda tangan |

- Semua layanan memakai subdomain; domain utama tidak dipakai.
- Satu repo boleh menghasilkan dua project Vercel. Build publik tidak boleh memuat kode admin.
- Auth: Laravel Sanctum, cookie httpOnly. SESSION_DOMAIN=.rohmad.web.id
- CORS hanya untuk origin app dan admin, dengan credentials.
- URL file: temporary signed URL (berlaku 5 menit), dibuat setelah cek hak akses.
