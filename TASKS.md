# TASKS — Pengerjaan Prototype Rohmad

## Tahap 0 — Persiapan
- [ ] Baca semua dokumentasi.
- [ ] Audit repository, framework, dependensi, dan cara menjalankan proyek.
- [ ] Laporkan rencana singkat sebelum perubahan besar.
- [ ] Catat keputusan yang belum tersedia di `docs/19-OPEN-QUESTIONS.md`.

## Tahap 1 — Fondasi UI
- [ ] Terapkan palet warna dan tipografi.
- [ ] Buat sistem spacing, radius, elevation, dan breakpoint.
- [ ] Buat header, footer, tombol, input, card, badge status, modal/drawer, breadcrumb, dan komponen notifikasi.
- [ ] Pastikan navigasi desktop dan mobile mudah dipahami.
- [ ] Tambahkan dukungan reduced motion.

## Tahap 2 — Website publik
- [ ] Beranda dengan hero, pencarian layanan/masalah hukum, dan CTA konsultasi.
- [ ] Katalog layanan dengan kategori.
- [ ] Halaman detail terpisah untuk setiap layanan contoh.
- [ ] Tentang Rohmad.
- [ ] Tim advokat dan mitra (data simulasi atau placeholder yang jelas).
- [ ] Wawasan/artikel hukum.
- [ ] Detail artikel.
- [ ] Testimoni simulasi yang diberi label.
- [ ] Kontak dan lokasi kantor menggunakan placeholder jika alamat resmi belum diberikan.
- [ ] Form konsultasi awal tanpa akun.
- [ ] Pilihan konsultasi WhatsApp, form, dan booking sebagai alur prototype. Nomor WhatsApp harus placeholder sampai nomor resmi diberikan.

## Tahap 3 — Monitoring demo dan portal klien
- [ ] Dashboard monitoring demo publik dengan data fiktif.
- [ ] Penanda jelas: “Demo — data simulasi”.
- [ ] Tidak ada akses ke perkara nyata dari area publik.
- [ ] Login/register simulatif.
- [ ] Dashboard klien.
- [ ] Ringkasan status pendaftaran, konsultasi, dokumen (status saja), perkara, jadwal, riwayat komunikasi, pembayaran, dan catatan progres yang disetujui.
- [ ] Timeline responsif.
- [ ] Pastikan catatan internal tidak pernah muncul di portal klien.
- [ ] Tidak ada unggah dokumen pribadi.

## Tahap 4 — Dashboard internal
- [ ] Dashboard admin yang informatif dan terstruktur.
- [ ] Simulasi role Super Admin, Admin Pelayanan, Advokat, dan Staf Administrasi.
- [ ] UI daftar calon klien, konsultasi, klien, perkara, jadwal, pembayaran manual, konten, dan pengaturan.
- [ ] Penugasan advokat dilakukan oleh admin.
- [ ] Catatan klien-visible dan catatan internal dipisahkan secara eksplisit.
- [ ] Tampilkan hanya menu/aksi yang sesuai role simulasi.
- [ ] Beri label bahwa kontrol role hanya simulasi frontend.

## Tahap 5 — Kualitas
- [ ] Uji seluruh tautan dan navigasi.
- [ ] Uji validasi form dan keadaan sukses/gagal.
- [ ] Uji layout mobile, tablet, desktop.
- [ ] Periksa kontras, fokus keyboard, label input, dan semantik.
- [ ] Periksa tidak ada data nyata atau kredensial.
- [ ] Jalankan build, lint, dan test yang tersedia.
- [ ] Perbarui changelog dan dokumentasi.

## Definisi selesai
Prototype dianggap selesai jika semua halaman utama dapat dinavigasi, interaksi inti bekerja dengan data simulasi, tampilan responsif, batasan privasi dipatuhi, dan pemeriksaan teknis yang tersedia telah dijalankan serta dilaporkan.
