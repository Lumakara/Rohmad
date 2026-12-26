# ROH Integrated Monitoring System — Arsitektur Implementasi

Project: `C:\Users\shisi\roh`
Backend: Laravel 13.49 (SQLite dev), Sanctum cookie auth, queue: database
Frontend: React 19 + Vite 7 (port 1234), klien API via `src/lib/api.ts`

## 1. Prinsip

1. **Notifikasi asinkron**: semua pengiriman (Telegram, email) dijalankan via `Queue` (Job) agar request konsultasi/login tidak lambat atau gagal karena external API down.
2. **Event-driven**: controller hanya `event(new ...)`. Listener/Job mencatat + mengirim.
3. **Durable outbox**: `notification_logs` menahan status `pending/sent/failed/skipped` sehingga retry tidak duplikat.
4. **Tanpa data sensitif di Telegram**: hanya referensi (`CONS-`, `MAT-`) + kategori + status. Nama/kontak/NIK tidak pernah dikirim.
5. **Token terpisah**: `TELEGRAM_MONITORING_BOT_TOKEN` (monitoring) vs `TELEGRAM_BACKUP_BOT_TOKEN` (backup). Keduanya wajib berbeda.
6. **Allowlist chat ID**: hanya chat id di `ALLOWED_TELEGRAM_CHAT_IDS` boleh menjalankan perintah administratif.
7. **Email transaksional**: diariorkan di `notification_logs` (channel email, status, provider_response). Tidak ada klaim "berhasil" tanpa respon provider.

## 2. Event map

| Event | Dipicu oleh | Listener | Telegram monitoring | Email (client) | Activity log |
|---|---|---|---|---|---|
| `UserRegistered` | `AuthController::register` | `SendWelcomeEmail` | ✔ `akun_baru` | welcome (1x via `user_email_notifications`) | ✔ |
| `UserLoggedIn` | `AuthController::login` | `NotifyUserLogin` | ✔ `login_sukses` | ✘ | ✔ |
| `UserLoginFailed` | `AuthController::login` (gagal) | `NotifyLoginFailed` | ✔ `login_gagal` (tanpa email) | ✘ | ✔ |
| `ConsultationCreated` | `ConsultationRequestController::store` | `NotifyConsultationNew` | ✔ `konsultasi_baru` | ✔ "permintaan diterima" | ✔ |
| `ConsultationStatusChanged` | `ConsultationRequestController::update` | `NotifyConsultationStatus` | ✔ status berubah | sesuai kebijakan (konfirmasi/batal/selesai) | ✔ |
| `MatterCreated` | (endpoints matter) | `NotifyMatterCreated` | ✔ `perkara_baru` | ✔ "pendaftaran layanan" | ✔ |
| `MatterStatusChanged` | (endpoints matter) | `NotifyMatterStatus` | ✔ status berubah | sesuai kebijakan | ✔ |
| `DocumentUploaded` | `DocumentController::store` | `NotifyDocumentUploaded` | ✔ `dokumen_baru` | ✔ "dokumen baru" | ✔ |
| `SystemHealthEvent` | `SystemHealthMonitor` (scheduler) | `SendHealthAlert` | ✔ `server_health` (alert + recovery) | ✘ | ✔ |
| `BackupCompleted` / `BackupFailed` | `BackupManager` | `SendBackupAlert` | ✔ `backup_ok` / `backup_gagal` | ✘ | ✔ |

Perubahan profil akun: ditangkap listener `UserUpdated` bila ada model event default `UserUpdated` (Laravel event `eloquent.updated: App\Models\User`). Karena spesifikasi menyebut "perubahan informasi akun", kita daftarkan listener `NotifyAccountChanged` yang menangkap `eloquent.updated` dan memfilter kolom sensitif (tidak mengirim password/hash).

## 3. Alur notifikasi

```
Controller → Event(new X) → Listener (database write: notification_logs pending) → Job (queue)
                                                                                     │
                                          ┌──────────────────────────────────────────┤
                                          ▼                                          ▼
                              TelegramBotClient::sendMessage()              EmailNotificationService::send()
                                          │                                          │
                                          └──────────► update notification_logs (status, provider_response, attempts)
```

- `NotificationLog` berisi `dedupe_key` unique. Sebelum job dijalankan, cek dedupe: kalau sudah `sent` untuk key yang sama → skip (mencegah duplikat saat retry).
- Retry: Job `retry_until` 30 menit, `tries` 3, backoff 10/30/90 detik. Fail → status `failed` + kirim alert ke monitoring bot (jika gagal juga → `failed`, tanpa loop infinite).
- Telegram: satu pesan per event, HTML parse mode, `disable_web_page_preview` true, timeout 15s, max 4096 char (potong di formatter).

## 4. Telegram command flow

1. Webhook `/api/telegram/webhook/{token}` (token di path dicampur header `X-Telegram-Bot-Api-Secret-Token` = bot token, verifikasi).
2. `TelegramUpdateController` → `TelegramCommandHandler::handle($update)`.
3. Cari chat id di `allowed_chat_ids(config('telegram.allowed_chat_ids'))`. Kalau tidak ada → kirim pesan "akun tidak diizinkan", log `command_denied`, stop.
4. Rate limit: `RateLimiter::for('telegram', ...)` 10 permintaan/menit per chat.
5. Map command → handler (`/status`, `/summary`, `/users`, `/consultations`, `/cases`, `/admins`, `/server`, `/database`, `/queue`, `/errors`, `/notifications`, `/health`, `/cpu`, `/memory`, `/disk`, `/uptime`, `/activity`, `/daily`, `/weekly`, `/report`, `/backup`, `/backup_status`, `/backup_history`, `/backup_verify`, `/maintenance`, `/maintenance_status`).
6. Perintah dampak besar (`/backup`, `/maintenance`, `/backup_verify`) minta konfirmasi: kirim inline keyboard `Konfirmasi / Batal`, simpan `pending_action` di `notification_logs` dengan `dedupe_key` unik. Konfirmasi kedua (`/backup confirm`) baru eksekusi.
7. Semua perintah dicatat: chat id, command, waktu, result, duration.

**PENTING (batasan waktu/lingkungan):** webhook Telegram hanya bisa berjalan bila URL publik (ngrok/tunnel) terpasang dan token asli ada. Kode & test unit/smoke jalan tanpa kredensial. Fungsi webhook diuji dengan `TelegramCommandHandler` langsung (tanpa network) dan dengan `Http::fake` untuk client.

## 5. Backup flow

```
BackupJob (scheduled daily 02:00 WIB / manual /backup)
  1. Cek kapasitas disk (utilization > 90% → skip + alert)
  2. dump DB (sqlite3 .backup / mysqldump) → file .db
  3. archive: backend/app, config, routes, public, docs (exclude vendor/node_modules/.git/logs)
  4. tar.gz + gzip
  5. encrypt: openssl enc -aes-256-cbc -pbkdf2 (key dari BACKUP_ENCRYPTION_KEY, base64)
  6. sha256 checksum → metadata JSON (checksum, ukuran, jumlah file, waktu)
  7. upload ke Telegram backup bot (sendDocument) → chunk bila > 45 MB (Telegram limit 50 MB unggahan bot)
  8. simpan backup_histories (status, path, checksum, size, telegram_file_id)
  9. kirim laporan ke monitoring bot
```

Restore (manual, terdokumentasi + command `/backup_verify <id>`):
1. Cek checksum & `backup_histories.status = success`.
2. Cek kompatibilitas: `APP_KEY` sama atau export migrasi; verifikasi tipe DB.
3. Konfirmasi dua kali + snapshot DB aktif sebelum restore.
4. Restore ke file sementara, verifikasi, lalu ganti hanya dengan verifikasi lulus. Rollback: snapshot lama disimpan `restore_prev_<timestamp>.db`.

Jangan auto-restore produksi. Di dev SQLite, restore diuji pada salinan DB.

## 6. Database changes (migration baru)

- `notification_logs`: id, dedupe_key unique, event, channel (telegram/email), template, recipient (chat_id/email — email dihash? Tidak, perlu kirim; tapi jangan di-log ke log app), status (pending/sent/failed/skipped), attempts, provider_response nullable, error nullable, related_type, related_id, created_at, sent_at.
- `notification_preferences`: id, user_id nullable, event, channel, enabled bool, updated_at. Default: semua enabled untuk klien (email) & admin (telegram).
- `backup_histories`: id, name, kind (auto/manual), status (running/success/failed), size_bytes, checksum_sha256, path (relative, bukan absolute prod), telegram_file_id nullable, message_id nullable, error nullable, started_at, finished_at.
- `system_health_logs`: id, check (backend/frontend/database/disk/ram/cpu/queue/scheduler/backup/telegram/email), status (ok/warning/critical), value nullable, threshold nullable, details json nullable, checked_at.

Tabel lama `activity_logs` dipakai untuk audit aksi (action, description, ip). Tidak duplikat.

## 7. File yang dibuat/diubah

```
backend/app/Events/{UserRegistered,UserLoggedIn,UserLoginFailed,ConsultationCreated,ConsultationStatusChanged,MatterCreated,MatterStatusChanged,DocumentUploaded,SystemHealthEvent,BackupCompleted,BackupFailed,AccountChanged}.php
backend/app/Listeners/{SendWelcomeEmail,NotifyUserLogin,NotifyLoginFailed,NotifyConsultationNew,NotifyConsultationStatus,NotifyMatterCreated,NotifyMatterStatus,NotifyDocumentUploaded,SendHealthAlert,SendBackupAlert,LogActivity}.php
backend/app/Jobs/{TelegramNotificationJob,EmailNotificationJob,BackupJob}.php
backend/app/Services/Notifications/Telegram/{TelegramClient,TelegramFormatter,TelegramCommandHandler,TelegramMonitoringService,TelegramBackupService,TelegramWebhook}.php
backend/app/Services/Notifications/Email/{EmailNotificationService,EmailTemplateService}.php
backend/app/Services/Notifications/Monitoring/{SystemHealthMonitor,ActivityMonitor}.php
backend/app/Services/Backup/{BackupManager,BackupEncryption,BackupVerifier,BackupUploader}.php
backend/app/Http/Controllers/Telegram/{TelegramWebhookController,TelegramCommandController}.php
backend/app/Http/Controllers/Admin/HealthController.php
backend/app/Http/Controllers/BackupController.php
backend/routes/api.php (tambahan)
backend/database/migrations/2026_12_26_000001_*_monitoring_*.php
backend/config/telegram.php, backup.php, notifications.php
backend/routes/console.php (schedule)
backend/tests/Feature/NotificationTest.php, BackupTest.php, TelegramCommandTest.php

Frontend:
src/lib/notificationApi.ts (klien untuk status notifikasi/health)
src/pages/admin/Monitoring.tsx → tambah panel "Notifikasi & Sistem" (dengan data backend bila ada, fallback data lokal)
```

## 8. Security model

- Token bot hanya di `backend/.env`, tidak pernah di response API/frontend.
- Webhook: verifikasi secret header + optional IP allowlist Telegram (jika `TG_WEBHOOK_IP_ALLOWLIST` diisi).
- Perintah admin: chat allowlist + rate limit + konfirmasi untuk aksi dampak.
- Backup: enkripsi AES-256-CBC dengan PBKDF2; key terpisah; file backup di `storage/app/private/backups`, permission 600.
- Log: tidak menulis password, token, isi dokumen. `notification_logs.provider_response` dipotong 500 char dan di-mask untuk field berisi token (`token=`).
- HTTP client: timeout, verify SSL true, retry terbatas.
- Error internal tidak diekspos ke FE: API return `{ message }` generik + log detail.

## 9. Env vars (backend/.env.example)

```
TELEGRAM_MONITORING_BOT_TOKEN=
TELEGRAM_MONITORING_CHAT_ID=
TELEGRAM_BACKUP_BOT_TOKEN=
TELEGRAM_BACKUP_CHAT_ID=
ALLOWED_TELEGRAM_CHAT_IDS=
TELEGRAM_WEBHOOK_SECRET=
BACKUP_ENCRYPTION_KEY=
BACKUP_SCHEDULE_ENABLED=true
BACKUP_DIR=backups
BACKUP_RETENTION_DAYS=14
MONITORING_ENABLED=true
MONITORING_TIMEZONE=Asia/Jakarta
DISK_WARN_PERCENT=80
DISK_CRIT_PERCENT=90
RAM_WARN_PERCENT=85
CPU_WARN_PERCENT=90
EMAILJS_PUBLIC_KEY=     # hanya bila EmailJS browser dipakai
```

Frontend (root `.env`): `VITE_API_URL` sudah ada. Tidak menambah secret ke frontend. Email transaksional dikirim backend via layanan EmailJS server-side (HTTP request ke API EmailJS dengan private key di server) atau SMTP bila EmailJS server-side tidak tersedia. Karena `emailjs/browser` memakai public key, untuk transaksional backend kita pakai endpoint EmailJS REST dengan private key di server (`EMAILJS_PRIVATE_KEY`), template ID per jenis.

## 10. Skala & keterbatasan

- Telegram Bot API: unggahan file max 50 MB (bot). Backup > 50 MB dipecah chunk + metadata, restore menggabung.
- Monitoring server dari dalam Laravel tidak bisa mendeteksi proses mati total; butuh external checker (UptimeRobot/healthchecks.io) yang memanggil `/api/health` dan webhook ke bot. Kode menyediakan `/api/health` dan integrasi webhook `healthchecks.io` bila URL diberikan.
- Test tanpa kredensial Telegram/EmailJS: pakai `Http::fake`/driver `array` untuk mail. Tes jaringan ditandai skip.