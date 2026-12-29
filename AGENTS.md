# AGENTS.md: ROH (Layanan Hukum)

## Konteks
- Ini PENGEMBANGAN project yang sudah ada. Dilarang membuat ulang dari nol atau mengganti framework/desain.
- Repo: https://github.com/Lumakara/Rohmad
- Frontend: React + Vite (sudah ada), deploy lewat Vercel.
- Backend: Laravel (setengah jadi), di VPS khusus backend.
- Database: MySQL 8.4 (utama; Laragon di lokal, MySQL di VPS). SQLite hanya untuk development lokal.
- Data lama TIDAK dimigrasikan. Yang dipertahankan hanya akun admin.

## Baca sesuai tugas
docs/PRD.md, docs/ARCHITECTURE.md, docs/SECURITY.md, docs/PLAN.md, docs/DEPLOYMENT.md, docs/TESTING.md, docs/SEO.md, docs/PROGRESS.md

## Aturan wajib
1. Audit kode dulu. Kode adalah sumber kebenaran; jika dokumen berbeda, catat di docs/PROGRESS.md.
2. Rahasia tidak boleh masuk repo, log, laporan, atau bundle frontend. Baca dari environment.
3. Tanpa Supabase. Tanpa localStorage/sessionStorage/IndexedDB untuk data atau token. Tanpa data dummy.
4. Semua file upload privat.
5. Jangan hapus fitur yang sudah ada tanpa alasan tertulis.
6. Kerja di branch `develop`; merge ke `main` hanya setelah lulus tes.
7. Backup sebelum migrasi, ubah DNS, SSH, atau firewall.
8. Perubahan di production hanya 23.00-00.00 WIB. Jika tidak selesai, rollback.
9. Jangan menulis LULUS tanpa bukti. Yang belum dites ditulis BELUM DITES.
10. Jika ragu, jawab sendiri dengan opsi paling aman, catat alasannya, lanjutkan.
