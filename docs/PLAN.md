# Planner dan To-Do
## Fase 0: Audit
- [ ] Petakan struktur repo, halaman, fitur, endpoint, dan bagian backend yang belum jadi
- [ ] Cari: supabase, localStorage, sessionStorage, indexedDB, mock, dummy
- [ ] Periksa rahasia di kode dan riwayat git
- [ ] Tulis temuan di PROGRESS.md
Lulus: daftar pekerjaan lengkap.

## Fase 1: Backend lokal
- [ ] Selesaikan migration, model, API, validasi, otorisasi
- [ ] Buat/pertahankan akun admin (password dari env)
- [ ] Upload privat sesuai SECURITY.md
- [ ] Tes di SQLite dan MySQL 8.4
Lulus: semua tes backend hijau.

## Fase 2: Integrasi frontend
- [ ] Satu API client, base URL dari VITE_API_URL
- [ ] Ganti semua data lokal/Supabase dengan API
- [ ] Pisahkan build publik dan admin
- [ ] Sambungkan realtime jika ada
Lulus: pencarian Fase 0 bersih, build sukses.

## Fase 3: VPS
- [ ] Ikuti DEPLOYMENT.md
Lulus: API sehat lewat HTTPS.

## Fase 4: Vercel production
- [ ] Preview dulu, lalu production (pastikan admin terhubung ke API VPS)
Lulus: TESTING.md lulus.

## Fase 5: SEO dan performa
- [ ] Ikuti SEO.md
- [ ] Lighthouse mobile target >= 90

## Peran subagent
| Peran | Tanggung jawab |
|---|---|
| Engineer | Koordinasi dan keputusan |
| Backend / Frontend / Full Stack | Kode dan integrasi |
| Security | SECURITY.md |
| Testing / Debugging | Tes, akar masalah, tes ulang |
| User tester / Admin tester | Coba semua alur di HP dan desktop |
| SEO / Performa | SEO.md dan kecepatan |
