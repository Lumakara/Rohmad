# ROH Monitoring & Backup — Environment Variables (Backend)

Project: `C:\Users/shisi/roh/backend`  
File: `.env.example` (salin ke `.env`, isi placeholder, jangan commit `.env`)

## Telegram (monitoring + backup)

```
TELEGRAM_BOT_TOKEN=
TELEGRAM_MONITORING_CHAT_ID=
TELEGRAM_ADMIN_CHAT_ID=
TELEGRAM_WEBHOOK_SECRET=
ALLOWED_TELEGRAM_CHAT_IDS=
```

- `TELEGRAM_BOT_TOKEN`: dari BotFather.
- `TELEGRAM_MONITORING_CHAT_ID`: chat tempat alert sistem dikirim.
- `TELEGRAM_ADMIN_CHAT_ID`: chat admin pribadi (opsional).
- `TELEGRAM_WEBHOOK_SECRET`: token acak untuk verifikasi header webhook.
- `ALLOWED_TELEGRAM_CHAT_IDS`: daftar chat id yang boleh jalankan perintah admin, dipisah koma.

## EmailJS (server-side transaksi email)

```
EMAILJS_ENABLED=false
EMAILJS_API_BASE=https://api.emailjs.com/api/v1.0/email/send
EMAILJS_SERVICE_ID=
EMAILJS_PUBLIC_KEY=
EMAILJS_PRIVATE_KEY=
EMAILJS_TEMPLATE_WELCOME=
EMAILJS_TEMPLATE_CONSULTATION=
EMAILJS_TEMPLATE_CASE=
EMAILJS_REPLY_TO=
EMAILJS_TIMEOUT=10
```

- `EMAILJS_ENABLED=false` default — matikan sampai template EmailJS siap di dashboard.
- `EMAILJS_PRIVATE_KEY` hanya di server, tidak pernah ke frontend.
- Template ID (`*_WELCOME`, `*_CONSULTATION`, `*_CASE`) dibuat di dashboard EmailJS lalu diisi sini.

## Backup

```
BACKUP_RETENTION_DAYS=30
BACKUP_TELEGRAM_LIMIT_MB=45
BACKUP_ENCRYPTION_KEY=
BACKUP_PASSWORD_HASH=
```

- `BACKUP_ENCRYPTION_KEY`: kunci enkripsi arsip backup (minimal 32 char acak).
- `BACKUP_PASSWORD_HASH`: hash untuk verifikasi pemulihan (opsional).

## Catatan

Tidak ada secret yang diekspos ke frontend. Root `.env` hanya berisi `VITE_APP_NAME` dan `VITE_API_URL` (sudah ada). Email transaksi untuk klien (welcome, konsultasi, perkara) dipanggil backend melalui endpoint EmailJS REST dengan private key server-side.
