# ROH Monitoring & Backup — Integrasi Frontend (EmailJS klien)

Project: `C:\Users/shisi/roh`  
Frontend: React 19 + Vite 7 (port 1234)

## EmailJS klien (`src/lib/emailjs.ts`)

Sudah ada untuk formulir kontak klien. Template EmailJS untuk kontak harus dibuat di dashboard EmailJS terlebih dahulu.

Variabel root `.env` (hanya variabel publik, tidak ada secret):

```
VITE_APP_NAME="${APP_NAME}"
```

Email transaksi (welcome, konsultasi baru, perkara baru) **tidak** dikirim dari frontend. Dikirim backend via `EmailJsService` (server-side, private key di `backend/.env`). Frontend hanya memanggil endpoint backend (mis. `/api/consultation-requests`) dan backend yang mengurus email.

## Tidak ada panel monitoring di frontend (saat ini)

Monitoring & backup diakses melalui:
- Telegram bot (perintah `/status`, `/backup_status`, `/health`, dll.)
- Endpoint admin `/api/admin/health`, `/api/admin/backups` (super-admin / admin-layanan)

Jika later diperlukan panel admin di React, tambahkan `src/pages/admin/Monitoring.tsx` yang memanggil endpoint di atas.
