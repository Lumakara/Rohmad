# 06 Permintaan Konsultasi

- Pengunjung publik boleh mengirim `POST /consultation-requests` dengan `contact_channel` (formulir/whatsapp/booking), `message`, `client_id`, `advocate_id`, `scheduled_at`.
- Controller generate `reference` secara otomatis: `CONS-<YYYYMM>-<6 hex>`.
- Admin melihat semua permintaan; klien hanya melihat milik sendiri (berdasarkan `client_id` yang terikat ke user login).
- Admin mengubah status: `baru`, `menunggu-konfirmasi`, `terjadwal`, `selesai`, `dibatalkan`.
