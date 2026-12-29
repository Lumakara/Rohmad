# TECHNICAL_SEO_REPORT.md — Rohmad
2026-12-28

## HTML Head (current)
- charset, viewport, theme-color, description, title: OK di index.html.
- canonical, OG, Twitter, JSON-LD: di-set runtime via Seo.tsx.
- favicon SVG + apple-touch-icon: OK.
- resource hints: preconnect Pexels/Unsplash/videos.pexels.
- hreflang: hanya xhtml:link alternates id di sitemap (bukan di HTML).

## Dynamic Metadata
- React 19 + Vite 7 SPA. Metadata per-route client-side.
- Tidak ada prerender/SSR. Crawler tanpa JS hanya melihat index.html default.
- Rekomendasi: prerender route publik (vite-plugin-ssg / react-snap) saat Node LTS tersedia.

## Canonical & URL
- Canonical runtime pakai SITE dari env.
- HTTP/HTTPS: vhost hanya HTTPS + redirect 80→443 (perlu verifikasi).
- www vs non-www: tidak ada aturan; canonical ke non-www.
- trailing slash: belum konsisten.
- 404: React NotFound (status HTTP tergantung server; belum 404 native).
- 410: tidak dipakai.

## Internasional
- Hanya Indonesia. hreflang en belum layak sampai versi Inggris ada.

## Robots & Sitemap
- robots.txt: Allow /; Disallow /profil, /masuk, /api/ (kecuali katalog publik).
- Tidak ada Disallow admin di robots.txt (anti-bocor). Admin dilindungi auth server-side.
- sitemap.xml: 18 URL (home, layanan, 6 kategori, kontak, konsultasi, legal, artikel, 6 detail artikel).
- lastmod statis; belum dinamis.

## Structured Data
- LegalService global (ORGANIZATION_LD) — pero page tidak diinject? Cek: ORGANIZATION_LD export tapi belum dipakai di Seo default.
- Article JSON-LD di ArticleDetail (baru).
- Belum ada WebSite, WebPage, BreadcrumbList, FAQPage, Person (advokat).

## Security headers (vercel.json + vhost)
- CSP, HSTS, X-CTO, X-Frame, Referrer-Policy, Permissions-Policy ada.
- vhost CSP connect-src 'self' (API same-origin).
- vercel.json CSP masih menyebut Supabase/Neoxr (warisan).
