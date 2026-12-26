# ROH Monitoring & Backup — Webhook Telegram & Scheduler

Project: `C:\Users/shisi/roh`

## Webhook Telegram

Route: `POST /api/telegram/webhook` (di luar grup `web` — tidak pakai CSRF/session).  
Controller: `App\Http\Controllers\TelegramWebhookController`.

Verifikasi:
1. Header `X-Telegram-Bot-Api-Secret-Token` harus sama dengan `TELEGRAM_WEBHOOK_SECRET` (jika diisi).
2. Body JSON diparse, lalu `TelegramCommandHandler::handle($update)`.

Aktifkan webhook (ganti `<token>` dan `<secret>`):

```bash
curl -X POST "https://api.telegram.org/bot<token>/setWebhook" \
  -d "url=https://<domain>/api/telegram/webhook" \
  -d "secret_token=<secret>"
```

Cek webhook:

```bash
curl "https://api.telegram.org/bot<token>/getWebhookInfo"
```

Perintah yang didukung: `/start`, `/help`, `/status`, `/summary`, `/users`, `/consultations`, `/cases`, `/admins`, `/server`, `/database`, `/queue`, `/errors`, `/notifications`, `/health`, `/cpu`, `/memory`, `/disk`, `/uptime`, `/activity`, `/daily`, `/weekly`, `/report`, `/backup`, `/backup_status`, `/backup_history`, `/backup_verify <id>`, `/maintenance`, `/maintenance_status`.

Perintah dampak besar (`/backup`, `/maintenance`, `/backup_verify`) butuh konfirmasi dua kali via inline keyboard (`Ya` / `Batal`), token simpan 10 menit di cache.

Rate limit: 10 permintaan/menit per chat (`RateLimiter::attempt('telegram_<chatId>', 10, ..., 60)`).

## Scheduler (Laravel 11+ di `bootstrap/app.php`)

```php
->withSchedule(function (Schedule $schedule) {
    $schedule->job(new \App\Jobs\BackupJob())->dailyAt('02:00')->timezone('Asia/Jakarta');
    $schedule->job(new \App\Jobs\HealthJob())->hourly()->timezone('Asia/Jakarta');
})
```

Cek:

```bash
php artisan schedule:list
# BackupJob : 0 2 * * *  Asia/Jakarta  (Next Due: ...)
# HealthJob : 0 * * * *  Asia/Jakarta  (Next Due: ...)
```

Worker queue (notifikasi async + backup job):

```bash
php artisan queue:work
```

## Health check publik

`GET /api/health` — mengembalikan `{"status":"ok","database":"ok","time":"..."}` HTTP 200.  
Dipakai UptimeRobot / healthchecks.io untuk monitoring eksternal (karena Laravel CLI tidak bisa deteksi proses mati total).

Admin health detail (super-admin / admin-layanan):
- `GET /api/admin/health` — pemeriksaan lengkap (DB, queue, disk, backup terakhir, notif gagal).
- `GET /api/admin/health/logs` — riwayat `system_health_logs`.
