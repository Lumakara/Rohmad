# AGENTS.md — Aturan Kerja Hermes untuk Rohmad

## Misi
Bangun dan integrasikan prototype frontend **Rohmad** ke backend Supabase (PostgREST + Edge Functions). Rohmad diposisikan sebagai kantor hukum sekaligus platform digital yang mengelola layanan kantor dan advokat mitra.

## Wajib dibaca
Sebelum bekerja, baca:
- `README.md`
- `supabase/schema.sql` + `supabase/migrations/*`
- `TASKS.md`

## Aturan kerja
1. Audit struktur repository, package manager, framework, dan komponen yang sudah ada sebelum membuat perubahan.
2. Pertahankan stack dan pola proyek yang sudah tersedia. Jika repository kosong, pilih stack frontend modern yang sederhana dan jelaskan alasan pilihan dalam ringkasan pekerjaan.
3. Integrasikan ke Supabase terlebih dahulu. Gunakan `src/lib/supabase.ts` (anon key publik di browser; secret key TIDAK pernah masuk bundle).
4. Jangan membangun autentikasi produksi sendiri, database produksi sendiri, integrasi pembayaran, unggah dokumen, atau integrasi eksternal nyata di luar Supabase/Edge Functions pada tahap ini.
5. Jangan pernah meminta, membuat, atau menampilkan data pribadi/perkara nyata. Seluruh nama, nomor perkara, kontak, alamat, jadwal, pembayaran, testimoni, dan statistik harus fiktif.
6. Pisahkan catatan yang dapat dilihat klien dari catatan internal tim hukum. Catatan internal tidak boleh tampil di halaman klien, termasuk melalui pencarian, komponen bersama, atau data mock.
7. Guest hanya boleh melihat dashboard monitoring DEMO dengan data simulasi. Jangan menyediakan pencarian status perkara nyata tanpa autentikasi.
8. Jangan menampilkan biaya sebagai harga final. Gunakan “Harga mulai dari” jika nominal contoh diperlukan dan beri label simulasi. Tegaskan bahwa biaya akhir ditentukan setelah konsultasi dan penilaian kompleksitas.
9. Jangan mengklaim Rohmad menyediakan layanan atau kompetensi profesional yang belum diverifikasi. Katalog boleh luas, tetapi ketersediaan layanan harus dikonfirmasi admin.
10. Antarmuka harus Bahasa Indonesia sebagai bahasa awal, tetapi struktur teks harus siap untuk i18n. Deteksi bahasa berdasarkan IP/lokasi tidak dikerjakan pada tahap prototype.
11. Prioritaskan aksesibilitas, keterbacaan, navigasi sederhana, responsivitas, dan performa. Animasi harus halus, tidak mengganggu, serta menghormati `prefers-reduced-motion`.
12. Jangan membuat klaim hukum, jaminan hasil perkara, atau nasihat hukum spesifik. Gunakan konten informatif umum dengan penanda bahwa konsultasi profesional diperlukan.
13. Jangan menghapus atau mengganti konfigurasi penting tanpa alasan. Hindari dependensi yang tidak perlu.
14. Jangan menyatakan pekerjaan selesai jika build/lint/test yang tersedia belum dijalankan atau jika ada kegagalan yang belum dijelaskan.
15. Semua pemanggilan ke Edge Function harus melalui server-side (proxy), bukan langsung dari browser dengan kunci rahasia.

## Urutan implementasi
1. Audit repository dan laporkan temuan singkat.
2. Sinkronkan tipe data frontend dengan `supabase/schema.sql`.
3. Pasang Supabase client dan verifikasi koneksi ke tabel yang tersedia.
4. Ganti data mock lokal dengan query Supabase pada halaman publik, portal klien, dan dashboard admin.
5. Terapkan validasi form, keadaan kosong, loading, error, dan interaksi.
6. Jalankan pemeriksaan kualitas yang tersedia.
7. Perbarui dokumentasi dan ringkasan hasil.

## Batasan autentikasi dan role
Role pada prototype hanya simulasi antarmuka, bukan sistem keamanan sungguhan. Jangan menyebut role-based UI sebagai kontrol akses backend yang aman. Izin sebenarnya wajib ditegakkan di Supabase RLS/Edge Function.

## Output akhir
Sampaikan:
- halaman/fitur yang selesai;
- struktur file utama;
- keputusan teknis;
- perintah menjalankan proyek;
- hasil build/lint/test;
- batasan yang belum dikerjakan;
- pertanyaan yang masih perlu keputusan pemilik produk.
