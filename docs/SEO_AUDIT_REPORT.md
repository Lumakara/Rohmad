# SEO_AUDIT_REPORT — Rohmad
Tanggal: 2026-12-28 (Phase 1 read-only audit)

## Domain kanonikal
- Target: masgib.rohmad.my.id (aktual). rohmad.web.id (target brand) belum diverifikasi.
- DNS masgib → 68.183.183.232. Curl ke domain timeout dari mesin ini (BLOCKED).

## Temuan
1. Metadata client-side only (SPA); Home tidak punya Seo component.
2. robots.txt bocor lokasi admin (/p7Qk2vX9aF/) dan blokir /konsultasi & /profil (halaman publik).
3. Sitemap statis lastmod 2026-12-28, domain masgib.
4. structured data hanya LegalService global; Article detail tidak ada.
5. Admin route obfuscation only (bukan kontrol akses).
6. .env backend local (sqlite, debug true) — belum prod-ready.
7. No prerender/SSR.

## Perbaikan dilakukan
- site.ts: SITE_URL dari VITE_SITE_URL env.
- Seo.tsx: import SITE/BRAND dari site.ts.
- Home.tsx: Seo component ditambah.
- ArticleDetail.tsx: Article JSON-LD.
- robots.txt: hapus admin leak & blokir konsultasi/profil; blokir /api/ kecuali katalog publik.

## Belum selesai
- Prerender/SSR, admin subdomain, hreflang en, docs 15 file, Lighthouse.
