# SEO_IMPLEMENTATION_PLAN.md — Rohmad
2026-12-28

## Fase selesai (Phase 2)
- Domain kanonikal: `SITE_URL` via `VITE_SITE_URL` (env), fallback masgib.
- `Seo.tsx`: SITE/BRAND terpusat dari `lib/site.ts`.
- `Home.tsx`: Seo component (judul + deskripsi unik).
- `ArticleDetail.tsx`: Article JSON-LD + canonical/OG.
- `robots.txt`: dibersihkan (tidak bocor admin, tidak blokir publik).
- `sitemap.xml`: statis, domain masgib, lastmod 2026-12-28.

## Fase berikutnya (Phase 3–4)
1. Sitemap dinamis dari DB layanan/artikel (backend controller + route).
2. Prerender/SSR evaluasi untuk halaman publik (homepage, layanan, artikel, kontak).
3. hreflang id-ID/en setelah versi Inggris tersedia.
4. llms.txt evaluasi.
5. Structured data: WebPage, BreadcrumbList, FAQPage (kelayakan Google).
6. Admin subdomain terpisah + Sanctum cookie domain/CORS mapping.
7. Security headers enforcement (CSP report-only dulu).
8. Lighthouse CI + Core Web Vitals monitoring.

## Blokir
- TSC/Build hang pada Node 26 di mesin ini (tooling, bukan kode). Solusi: Node LTS (20/22).
- Domain produksi belum dapat dicurl (timeout). Konfirmasi DNS/pemilik.
