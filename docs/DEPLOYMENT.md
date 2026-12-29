# Deployment (jendela 23.00-00.00 WIB)
1. Cek isi VPS, lalu backup.
2. Pasang Nginx, PHP (versi sesuai composer.json), MySQL 8.4, Composer, Supervisor, ClamAV.
3. DNS Cloudflare: api dan storage A ke IP VPS; app dan admin sesuai nilai dari Vercel.
4. `.env` hanya di server. `composer install --no-dev`, `php artisan migrate --force`, cache.
5. Jalankan queue dan scheduler jika dipakai.
6. Vercel: set VITE_API_URL=https://api.rohmad.web.id, tambah rewrite SPA.
7. Cek TESTING.md. Gagal: kembali ke rilis dan database sebelumnya.

## Backup
Harian, simpan 1x24 jam sesuai permintaan pemilik, salin ke luar web root.
Risiko: kerusakan yang telat diketahui tidak bisa dipulihkan. Disarankan 7 hari.
