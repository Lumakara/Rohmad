# ROH Monitoring & Backup — Panduan Backup & Restore (Runtime)

Project: `C:\Users\shisi\roh`  
Backend: Laravel 13 (SQLite dev)

## 1. Backup manager (`App\Services\BackupManager`)

Fungsi:
- `run('auto')` — backup terjadwal (harian 02:00 WIB via `BackupJob`).
- `run('manual')` — backup manual (via `/backup` Telegram atau `POST /api/admin/backups`).
- `verify($id)` — verifikasi checksum SHA-256 + isi arsip (sqlite + marker JSON).
- `cleanOld()` — hapus backup lebih dari `BACKUP_RETENTION_DAYS`.

Isi arsip ZIP:
- database SQLite (`database/database.sqlite`)
- `backend/app`, `config`, `routes`, `public`, `docs`
- Exclude: `vendor`, `node_modules`, `.git`, `logs`, `.env`

Enkripsi: AES-256-CBC + PBKDF2 dengan `BACKUP_ENCRYPTION_KEY`.  
Checksum: SHA-256 disimpan di metadata JSON di dalam arsip dan di `backup_histories.checksum_sha256`.

Batas Telegram: file > `BACKUP_TELEGRAM_LIMIT_MB` (default 45 MB) tidak diunggah ke Telegram — hanya checksum yang dilaporkan ke monitoring bot.

## 2. Endpoint backup admin (super-admin / admin-layanan)

| Method | Path | Aksi |
|---|---|---|
| GET | `/api/admin/backups` | Daftar riwayat backup |
| POST | `/api/admin/backups` | Jalankan backup manual |
| GET | `/api/admin/backups/{id}` | Detail satu backup |
| POST | `/api/admin/backups/{id}/verify` | Verifikasi checksum & isi |
| POST | `/api/admin/backups/{id}/restore` | Restore (manual, konfirmasi dua kali) |

Perintah Telegram (hanya chat di `ALLOWED_TELEGRAM_CHAT_IDS`):
- `/backup` — konfirmasi dua kali lalu jalankan backup manual (dikirim ke queue `BackupJob`).
- `/backup_status` — status backup terakhir.
- `/backup_history` — riwayat 10 backup terakhir.
- `/backup_verify <id>` — verifikasi backup ID tertentu.
- `/backup_help` — bantuan.

## 3. Restore manual (jangan auto-restore produksi)

1. Konfirmasi dua kali via Telegram (`/backup` → tombol Ya).
2. Snapshot DB aktif disimpan sebagai `restore_prev_<timestamp>.db`.
3. Restore ke file sementara, verifikasi checksum & integritas SQLite.
4. Ganti DB aktif hanya bila verifikasi lulus. Rollback: kembali ke `restore_prev_*`.

Di dev SQLite, restore diuji pada salinan DB (`database/database.sqlite.copy`).

## 4. Contoh output `backup_histories`

| name | kind | status | size_bytes | checksum_sha256 | finished_at |
|---|---|---|---|---|---|
| `roh_backup_20261226_0200.zip` | `auto` | `success` | 1245678 | `a1b2c3...` | 2026-12-26 02:00:00 |
| `roh_backup_manual_20261226_1015.zip` | `manual` | `failed` | null | null | 2026-12-26 10:15:30 |

Error dicatat di `backup_histories.error` dan dikirim alert ke monitoring bot.

## 5. Catatan produksi

- Untuk PostgreSQL/MySQL, ganti dump SQLite dengan `pg_dump` / `mysqldump` di `BackupManager::dumpDatabase()`.
- Jalankan `php artisan queue:work` sebagai daemon (systemd/supervisor) agar `BackupJob` dan notifikasi email diproses.
- Backup tidak boleh menyertakan `.env` atau kunci enkripsi.
