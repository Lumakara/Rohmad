# 02 Daftar Endpoint API

Semua di bawah prefix `/api`.

| Metode | Path | Akses | Keterangan |
|--------|------|-------|------------|
| GET | /services | publik | Katalog layanan `status=publish` |
| GET | /services/{id} | publik | Detail satu layanan |
| POST | /services | super-admin, admin-layanan | Buat layanan baru |
| PUT | /services/{id} | super-admin, admin-layanan | Ubah layanan |
| DELETE | /services/{id} | super-admin, admin-layanan | Hapus layanan |
| POST | /consultation-requests | publik | Kirim permintaan konsultasi |
| GET/PUT/DELETE | /consultation-requests/{id} | super-admin, admin-layanan | Kelola konsultasi |
| POST | /register | publik | Daftar akun baru |
| POST | /login | publik | Masuk (cookie Sanctum) |
| POST | /logout | auth | Keluar |
| GET | /me | auth | Data user aktif |
| POST | /forgot-password | publik | Mulai reset password |
| POST | /reset-password | publik | Selesaikan reset password |
| GET | /auth/google | publik | Arahkan ke Google OAuth |
| GET | /auth/google/callback | publik | Callback Google |
| GET | /matters/{matter}/documents | auth | Daftar dokumen per-perkara |
| POST | /matters/{matter}/documents | auth | Unggah dokumen |
| GET | /documents/{id}/download | auth | Unduh dokumen (otorisasi) |
| DELETE | /documents/{id} | auth | Hapus dokumen |
