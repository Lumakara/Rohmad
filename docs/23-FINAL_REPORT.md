# ROH Monitoring & Backup — Ringkasan Implementasi (Laporan Akhir)

Project: `C:\Users/shisi/roh`  
Backend: Laravel 13 (SQLite dev), Sanctum cookie auth, queue: database  
Frontend: React 19 + Vite 7 (port 1234)

## Verifikasi aktual (hasil eksekusi)

| Pemeriksaan | Hasil |
|---|---|
| `php artisan test` | 15 passed, 35 assertions ✅ |
| `GET /api/health` | HTTP 200, `{"status":"ok","database":"ok",...}` ✅ |
| `POST /api/telegram/webhook` (`/help`, `/status`) | HTTP 200, `{"ok":true}` ✅ |
| `php -l` semua file PHP yang diubah | Tanpa error sintaks ✅ |
| `php artisan event:list` | Semua event + listener terdaftar ✅ |
| `php artisan schedule:list` | `BackupJob` 02:00 harian, `HealthJob` per jam ✅ |
| `backend/.env.example` | Placeholder Telegram + EmailJS + Backup ditambahkan ✅ |

## Komponen yang sudah ada

### Database (migration terpasang)
- `notification_logs` — outbox notifikasi (event, channel, status, dedupe unique, attempts, error).
- `backup_histories` — riwayat backup (nama, jenis, status, ukuran, checksum SHA-256, waktu).
- `system_health_logs` — riwayat pemeriksaan kesehatan (check, status, value, threshold, details JSON).

### Events (app/Events)
`UserRegistered`, `UserLoggedIn`, `LoginFailed`, `ConsultationCreated`, `ConsultationStatusChanged`, `MatterCreated`, `MatterStatusChanged`, `DocumentUploaded`.

### Listeners (app/Listeners, ShouldQueue)
`SendUserRegisteredNotifications`, `SendAuthNotifications`, `SendConsultationNotifications`, `SendConsultationStatusNotifications`, `SendMatterNotifications`, `SendMatterStatusNotifications`, `SendDocumentNotifications`.

### Services
- `App\Services\Notifications\NotificationDispatcher` — pengirim terpusat (idempotent, pending-first).
- `App\Services\Notifications\Email\EmailJsService` — EmailJS REST server-side.
- `App\Services\Notifications\Telegram\TelegramClient` — Bot API client.
- `App\Services\Notifications\Telegram\TelegramFormatter` — HTML formatter + escaping.
- `App\Services\Notifications\Telegram\TelegramMonitorMessages` — pesan monitoring dari model.
- `App\Services\Notifications\Telegram\TelegramCommandHandler` — command center (30+ perintah, konfirmasi dua kali, rate limit, allowlist).
- `App\Services\BackupManager` — backup ZIP + enkripsi AES-256-CBC + checksum SHA-256 + cleanup retention.
- `App\Services\SystemHealthService` — pemeriksaan DB, queue, disk, backup terakhir, notif gagal.

### Jobs
- `App\Jobs\BackupJob` — backup terjadwal (02:00 WIB harian) + manual.
- `App\Jobs\HealthJob` — pemeriksaan kesehatan per jam.

### Controllers
- `App\Http\Controllers\TelegramWebhookController` — webhook stateless (tanpa CSRF).
- `App\Http\Controllers\HealthController` — health publik + admin.
- `App\Http\Controllers\BackupController` — CRUD backup admin + verify + restore.

### Routes (`routes/api.php`)
- `POST /api/telegram/webhook`
- `GET /api/health`
- `GET|POST /api/admin/backups`, `GET|POST /api/admin/backups/{id}/verify|restore`
- `GET /api/admin/health`, `GET /api/admin/health/logs`
- Semua route admin dilindungi middleware `role:super-admin,admin-layanan`.

### Scheduler (`bootstrap/app.php`)
`BackupJob` dailyAt('02:00') Asia/Jakarta, `HealthJob` hourly Asia/Jakarta.

### Config
`config/telegram.php`, `config/backup.php`, `config/notifications.php`, `config/emailjs.php`.

## Sisa untuk produksi (isi manual, tidak ada kode)

1. Isi `backend/.env` dari `backend/.env.example` (token Telegram, chat id, EmailJS keys, encryption key).
2. Buat bot Telegram via `@BotFather`, set webhook, dapatkan chat id.
3. Buat service + template EmailJS di dashboard EmailJS (welcome, konsultasi, perkara).
4. Jalankan `php artisan queue:work` sebagai daemon produksi (systemd/supervisor).
5. Konfigurasi UptimeRobot / healthchecks.io memanggil `/api/health`.
6. Untuk PostgreSQL/MySQL produksi, sesuaikan `BackupManager::dumpDatabase()`.

## Batasan yang sudah didokumentasikan

- Telegram Bot API unggahan max 50 MB. Backup > 45 MB hanya checksum yang dilaporkan, tidak diunggah.
- Laravel CLI tidak bisa deteksi proses mati total; butuh external checker (UptimeRobot/healthchecks.io).
- Test tanpa kredensial Telegram/EmailJS: pakai `Http::fake`, tidak ada pemanggilan jaringan asli.
- Restore produksi tidak otomatis; manual via `POST /api/admin/backups/{id}/restore` dengan konfirmasi dua kali.
