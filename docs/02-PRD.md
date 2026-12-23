# 02 — Product Requirements Document (PRD)

## Status
Draft kebutuhan produk untuk prototype frontend. Semua data saat ini simulasi.

## 1. Ruang lingkup
Membangun website publik, portal klien, dan dashboard internal dalam satu pengalaman produk dengan area dan navigasi yang terpisah.

### Termasuk
- Website publik dan katalog layanan.
- Halaman detail tiap layanan.
- Pencarian berdasarkan kategori layanan maupun masalah yang dialami calon klien.
- Pengajuan konsultasi awal tanpa akun.
- Opsi WhatsApp, formulir, dan booking konsultasi sebagai alur prototype.
- Login/register simulatif untuk demonstrasi.
- Portal klien dengan pemantauan status.
- Dashboard admin dan antarmuka role simulatif.
- Artikel, testimoni, tim, dan informasi kantor.
- Data mock lokal.

### Tidak termasuk pada tahap ini
- Backend dan database produksi.
- Autentikasi/otorisasi produksi.
- Unggah atau penyimpanan dokumen klien.
- Pembayaran online atau payment gateway.
- Integrasi WhatsApp/API/kalender sungguhan.
- Pencarian perkara nyata dari area publik.
- Deteksi bahasa otomatis berbasis IP.
- Nasihat hukum individual atau jaminan hasil perkara.

## 2. Pengalaman publik
Beranda menggabungkan hero yang kuat, pencarian layanan/masalah hukum, dan CTA konsultasi. Navigasi harus ringkas dan berorientasi pada tugas pengunjung.

Menu yang disarankan:
- Beranda
- Layanan Hukum
- Tentang Rohmad
- Tim Kami
- Wawasan Hukum
- Kontak
- Masuk
- Konsultasi

## 3. Katalog layanan
- Layanan dikelompokkan berdasarkan bidang/kategori.
- Setiap layanan memiliki halaman detail tersendiri.
- Halaman detail menjelaskan gambaran layanan, situasi umum yang relevan, tahapan umum, informasi yang perlu disiapkan secara umum, opsi konsultasi, dan CTA.
- Katalog dapat mencakup keluarga, perdata, pidana, dan kategori lain sebagai struktur awal.
- Jangan menyatakan layanan tersedia secara pasti jika kompetensi/ketersediaan belum diverifikasi.
- Pencarian membantu pengguna mencari berdasarkan istilah masalah sehari-hari, bukan hanya istilah hukum.

## 4. Konsultasi dan pendaftaran
- Pengunjung dapat mengajukan konsultasi awal tanpa membuat akun.
- Alur awal menyediakan pilihan WhatsApp, formulir, dan booking (simulasi).
- Formulir hanya meminta informasi kontak minimum dan kategori kebutuhan umum.
- Jangan meminta uraian sensitif atau dokumen perkara pada tahap awal.
- Pendaftaran layanan penuh mensyaratkan akun.
- Admin melakukan tindak lanjut dan menentukan advokat yang sesuai.
- Semua integrasi hanya simulasi; jangan mengarang nomor kontak resmi.

## 5. Portal klien
Setelah login simulatif, klien dapat melihat:
- Status pendaftaran.
- Status konsultasi.
- Status dokumen (status saja, tanpa file).
- Status penanganan perkara/layanan.
- Jadwal konsultasi/pertemuan.
- Riwayat komunikasi.
- Informasi pembayaran manual.
- Catatan progres yang telah disetujui untuk klien.

Tampilan pemantauan menggunakan kombinasi dashboard ringkasan dan timeline responsif. Klien hanya melihat data miliknya pada konsep produk final. Dalam prototype, gunakan akun demo dan data fiktif.

## 6. Dashboard internal
Dashboard harus informatif tetapi terstruktur, dengan ringkasan pekerjaan dan modul operasional. Modul contoh:
- Ringkasan.
- Calon klien dan permintaan konsultasi.
- Klien.
- Perkara/layanan.
- Penjadwalan.
- Penugasan advokat.
- Status pembayaran manual.
- Konten artikel/testimoni.
- Tim dan pengaturan.

Penugasan advokat dilakukan oleh admin. Dashboard harus menampilkan status dan catatan perkembangan yang relevan.

## 7. Catatan dan kerahasiaan
Pisahkan:
- **Catatan untuk klien:** ringkasan progres, status, tanggal, pekerjaan yang telah dilakukan, dan langkah berikutnya yang telah disetujui.
- **Catatan internal:** strategi, analisis, pertimbangan profesional, komunikasi internal, dan informasi rahasia.

Catatan internal tidak boleh otomatis atau tidak sengaja tampil ke klien. Gunakan field, komponen, dan data mock terpisah. Jika ada fitur publikasi catatan, perlu tindakan eksplisit dan status persetujuan.

## 8. Harga
- Jangan menampilkan biaya final yang pasti.
- Jika menampilkan nominal, gunakan frasa “Harga mulai dari” dan label simulasi.
- Biaya akhir ditentukan setelah konsultasi dan penilaian kompleksitas kebutuhan.

## 9. Konten
- Artikel/wawasan hukum untuk edukasi umum.
- Testimoni simulasi dengan label yang terlihat.
- Statistik simulasi dengan label yang terlihat.
- Jangan menciptakan testimoni seolah-olah berasal dari klien sungguhan.

## 10. Bahasa
Bahasa Indonesia menjadi bahasa default. Struktur kode dan konten harus siap untuk i18n. Bahasa Inggris dapat disiapkan sebagai bahasa tambahan. Deteksi IP/lokasi dan pemilihan bahasa otomatis ditunda sampai tahap berikutnya.

## 11. Kriteria keberhasilan prototype
- Pengunjung memahami layanan dan cara berkonsultasi.
- Pengunjung dapat menelusuri detail layanan.
- Form konsultasi simulatif dapat digunakan.
- Klien demo dapat memahami progres melalui ringkasan dan timeline.
- Admin demo dapat menelusuri modul operasional dan melakukan penugasan secara simulatif.
- Tidak ada data pribadi/perkara nyata.
- Tidak ada kebocoran catatan internal.
- Semua halaman dapat digunakan pada layar ponsel, tablet, dan desktop.
