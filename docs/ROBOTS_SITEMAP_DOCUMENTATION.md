# ROBOTS_SITEMAP_DOCUMENTATION.md — Rohmad
2026-12-28

## robots.txt (setelah perbaikan)
Lokasi: frontend/public/robots.txt → disajikan sebagai /robots.txt.
- Allow `/`.
- Disallow: `/profil`, `/masuk`, `/api/` (kecuali `/api/services`, `/api/public/articles`, `/api/public/matters`).
- Tidak ada Disallow untuk slug admin (anti-bocor).
- Sitemap: https://masgib.rohmad.my.id/sitemap.xml (ikonik mengikuti domain produksi).

## Perubahan dari sebelumnya
- Dihapus: `Disallow: /p7Qk2vX9aF/` (membocorkan lokasi admin).
- Dihapus: `Disallow: /login` (tidak dipakai).
- Dihapus: `Disallow: /konsultasi` (halaman publik yang layak diindeks).
- Ditambah: `Disallow: /api/` + Allow katalog publik.

## sitemap.xml
- Statis, 18 URL: `/`, `/layanan`, 6 `/layanan/:kategori`, `/kontak`, `/konsultasi`, `/privacy-policy`, `/termsofservice`, `/artikel`, 6 `/artikel/:slug`.
- XML valid, UTF-8, URL absolut, domain masgib.
- lastmod 2026-12-28 (semua), changefreq/priority.
- Tidak memuat `/profil`, `/masuk`, admin, halaman noindex, redirect, 404.
- Target: dinamis dari DB + sitemap index saat artikel bertambah.

## Uji yang diperlukan (setelah deploy)
- GET /robots.txt status 200, Content-Type text/plain.
- GET /sitemap.xml status 200, XML valid.
- Tidak ada fallback SPA untuk robots/sitemap (verifikasi Nginx `location` / vercel rewrite).
- Validasi via Google Search Console.
