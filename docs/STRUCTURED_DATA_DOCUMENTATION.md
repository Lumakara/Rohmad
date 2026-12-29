# STRUCTURED_DATA_DOCUMENTATION.md — Rohmad
2026-12-28

## Schema yang diterapkan
| Halaman | Schema | Status | Catatan |
|---|---|---|---|
| Semua halaman | LegalService (Organization) | Ada | `ORGANIZATION_LD` di PublicLayout. `sameAs` sosial placeholder (belum verifikasi). |
| Detail artikel | Article | Baru | JSON-LD di ArticleDetail: headline, datePublished, author, publisher, url, keywords, inLanguage. |
| Home | Website | Belum | Belum ada jsonLd Website. |
| Detail layanan | LegalService / WebPage | Belum | Reuse Organization + WebPage. |
| Artikel | BreadcrumbList | Belum | Perlu breadcrumb visual dulu. |
| FAQ | FAQPage | Belum | Hanya jika FAQ benar-benar tampil & kelayakan Google. |
| Kontak | ContactPoint | Belum | Butuh alamat & telepon resmi terverifikasi. |

## Aturan
- JSON-LD only.
- Tidak ada review/rating palsu.
- Tidak ada identitas penulis fiktif.
- `sameAs` sosial diganti setelah pemilik konfirmasi akun resmi.
- URL canonical dari env `VITE_SITE_URL`.

## Pending per halaman
- WebPage di setiap halaman publik.
- BreadcrumbList setelah breadcrumb komponen ada.
