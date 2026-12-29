# Keamanan
## Upload berlapis (PDF/JPG/PNG, maks 5 MB)
1. Browser: cek ekstensi, tipe, ukuran (kenyamanan saja, bisa dilewati).
2. Server: cek ukuran, ekstensi, MIME dari isi file (magic bytes).
3. Scan ClamAV (cek dulu RAM VPS cukup); tolak jika gagal scan.
4. Gambar di-encode ulang; nama file diganti UUID.
5. Simpan di luar folder publik; PHP tidak bisa dieksekusi.
6. Rate limit upload dan catat log tanpa isi dokumen.

## Data hukum
- Semua file privat dan diperiksa kepemilikannya (cegah IDOR).
- Jangan kirim dokumen lewat EmailJS.
- Sediakan halaman kebijakan privasi (acuan UU PDP No. 27/2022; perlu ditinjau pemilik).

## Server
- SSH key; uji dulu, baru matikan password. Firewall 22/80/443. fail2ban.
- APP_DEBUG=false. MySQL hanya localhost dengan user khusus.
- Cloudflare SSL Full (strict). Rate limit login. HSTS dan security headers.
- Nama subdomain admin acak BUKAN pengaman (bisa terlihat di log sertifikat). Pengaman utama: login dan cek hak akses di API.
