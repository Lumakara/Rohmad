# 08 — Role & Permission Matrix

Matriks ini adalah rancangan konsep. Dalam prototype, role hanya mengubah tampilan dan interaksi frontend; bukan kontrol keamanan sesungguhnya.

| Modul | Super Admin | Admin Pelayanan | Advokat | Staf Administrasi |
|---|---|---|---|---|
| Pengaturan sistem | Kelola | Tidak | Tidak | Tidak |
| Pengguna dan role | Kelola | Lihat terbatas | Tidak | Tidak |
| Permintaan konsultasi | Kelola | Kelola | Lihat jika ditugaskan | Lihat terbatas |
| Data klien | Semua | Kelola operasional | Klien terkait | Data administratif terbatas |
| Perkara/layanan | Semua | Kelola alur | Perkara yang ditugaskan | Metadata terbatas |
| Penugasan advokat | Kelola | Kelola | Tidak | Tidak |
| Catatan klien-visible | Semua | Lihat/kelola sesuai alur | Buat untuk perkara terkait | Tidak |
| Catatan internal | Akses berwenang | Terbatas sesuai kebijakan | Perkara terkait | Tidak |
| Jadwal | Semua | Kelola | Jadwal terkait | Kelola administratif |
| Pembayaran manual | Semua | Lihat/kelola sesuai kebijakan | Lihat bila perlu | Kelola administratif |
| Konten publik | Kelola | Kelola sesuai izin | Kontribusi jika diizinkan | Tidak |

## Prinsip
- Hak akses minimum sesuai kebutuhan tugas.
- Advokat hanya melihat perkara yang ditugaskan.
- Staf administrasi tidak melihat catatan strategi hukum.
- Catatan internal tidak pernah menjadi bagian dari tampilan klien.
- Implementasi produksi kelak harus menegakkan izin di server, bukan hanya menyembunyikan menu.
