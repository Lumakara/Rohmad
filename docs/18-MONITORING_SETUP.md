# ROH Monitoring & Backup — Panduan Setup Awal

Project: `C:\Users\shisi\roh`  
Backend: Laravel 13 (SQLite dev), Sanctum cookie auth, queue: database  
Frontend: React 19 + Vite 7 (port 1234)

## 1. Env yang harus diisi manual (backend/.env)

Salin `backend/.env.example` → `backend/.env` lalu isi placeholder yang kosong. Jangan commit `.env`.

| Variabel | Contoh | Keterangan |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | `123456:ABC-DEF...` | Bot monitoring (BotFather) |
| `TELEGRAM_MONITORING_CHAT_ID` | `-1001234567890` | Chat monitoring (bisa negatif untuk group) |
| `TELEGRAM_ADMIN_CHAT_ID` | `123456789` | Chat admin pribadi |
| `TELEGRAM_WEBHOOK_SECRET` | `acak-32-char` | Header `X-Telegram-Bot-Api-Secret-Token` |
| `ALLOWED_TELEGRAM_CHAT_IDS` | `-1001234567890,123456789` | Daftar chat id yang boleh jalankan perintah admin |
| `EMAILJS_ENABLED` | `false` | Matikan sampai template EmailJS siap |
| `EMAILJS_SERVICE_ID` | `service_xxxx` | Diisi setelah buat service di dashboard EmailJS |
| `EMAILJS_PUBLIC_KEY` | `user_xxxx` | Hanya untuk referensi klien (tidak untuk transaksi backend) |
| `EMAILJS_PRIVATE_KEY` | `x-xxxx` | Server-side, untuk transaksi EmailJS REST |
| `EMAILJS_TEMPLATE_WELCOME` | `template_xxxx` | Template EmailJS untuk email selamat datang |
| `EMAILJS_TEMPLATE_CONSULTATION` | `template_xxxx` | Template konsultasi baru |
| `EMAILJS_TEMPLATE_CASE` | `template_xxxx` | Template perkara baru |
| `BACKUP_ENCRYPTION_KEY` | `acak-32-char-minimal` | Kunci enkripsi backup AES-256-CBC |
| `BACKUP_RETENTION_DAYS` | `30` | Berapa hari backup lama dipertahankan di disk |
| `BACKUP_TELEGRAM_LIMIT_MB` | `45` | Batas ukuran file yang diunggah ke Telegram (bot limit 50 MB) |

Frontend (`root/.env`): `VITE_API_URL` sudah ada. Tidak menambah secret ke frontend. Email transaksional dikirim backend via EmailJS REST (private key di server) — klien hanya memanggil endpoint backend, tidak menyentuh EmailJS langsung.

## 2. Buat bot Telegram (BotFather)

1. Buka chat `@BotFather`, kirim `/newbot`, ikuti langkah.
2. Simpan `bot token` → masukkan ke `TELEGRAM_BOT_TOKEN`.
3. Aktifkan webhook: `POST https://api.telegram.org/bot<token>/setWebhook` dengan `url=https://<domain>/api/telegram/webhook` dan `secret_token=<TELEGRAM_WEBHOOK_SECRET>`.
4. Cari `chat id`: kirim pesan ke bot, lalu panggil `https://api.telegram.org/bot<token>/getUpdates`. Ambil `message.chat.id` → masukkan ke `TELEGRAM_MONITORING_CHAT_ID` dan `ALLOWED_TELEGRAM_CHAT_IDS`.

## 3. Verifikasi cepat (tanpa kredensial asli)

```bash
cd backend
php artisan serve --host=127.0.0.1 --port=8000
# di terminal lain:
curl http://127.0.0.1:8000/api/health
# ekspektasi: {"status":"ok","database":"ok",...} HTTP 200

curl -X POST http://127.0.0.1:8000/api/telegram/webhook \
  -H "Content-Type: application/json" \
  -d '{"message":{"chat":{"id":"12345"},"text":"/help"}}'
# ekspektasi: {"ok":true} HTTP 200 (bot belum dikonfigurasi, tetap 200)
```

Semua perintah handler (`/status`, `/summary`, `/users`, `/consultations`, `/cases`, `/admins`, `/server`, `/database`, `/queue`, `/errors`, `/notifications`, `/health`, `/cpu`, `/memory`, `/disk`, `/uptime`, `/activity`, `/daily`, `/weekly`, `/report`, `/backup`, `/backup_status`, `/backup_history`, `/backup_verify`, `/maintenance`, `/maintenance_status`) diproses oleh `TelegramCommandHandler::handle()`.

## 4. Scheduler (Laravel 11+ di `bootstrap/app.php`)

```php
->withSchedule(function (Schedule $schedule) {
    $schedule->job(new \App\Jobs\BackupJob())->dailyAt('02:00')->timezone('Asia/Jakarta');
    $schedule->job(new \App\Jobs\HealthJob())->hourly()->timezone('Asia/Jakarta');
})
```

Cek jadwal:

```bash
php artisan schedule:list
# BackupJob  : 0 2 * * *  Asia/Jakarta
# HealthJob  : 0 * * * *  Asia/Jakarta
```

Worker queue (untuk notifikasi async):

```bash
php artisan queue:work
```

## 5. Pengujian otomatis

```bash
cd backend
php artisan test   # 15 passed, 35 assertions
```

Perintah Telegram diuji via `TelegramCommandHandler` langsung (tanpa network) dan `Http::fake` untuk client — tidak memerlukan token asli.
