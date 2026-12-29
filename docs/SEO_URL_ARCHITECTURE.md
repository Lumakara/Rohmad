# SEO_URL_ARCHITECTURE.md — Rohmad
2026-12-28

## Struktur URL publik
| Path | Konten | Status |
|---|---|---|
| `/` | Home | live |
| `/layanan` | Katalog layanan | live |
| `/layanan/:slug` | Detail layanan | live |
| `/artikel` | Daftar artikel | live |
| `/artikel/:slug` | Detail artikel | live |
| `/kontak` | Kontak | live |
| `/konsultasi` | Form konsultasi | live |
| `/privacy-policy`, `/termsofservice` | Kebijakan | live |
| `/wawasan/:slug`, `/katalog-layanan` | Alias → redirect 302 | live (lama) |

## Aturan
- 1 URL = 1 konten. Alias hanya redirect, tidak ada konten duplikat.
- Dash, lowercase, Indonesia. Tidak ada ID numerik di URL publik.
- Admin: `/p7Qk2vX9aF` (obfusasi) + `?s=<section key>`. NOT kontrol akses.
- 404 React (belum HTTP 404 native). Target: Nginx/Next/SSR 404.
- Canonical di-set runtime (client) — tersedia HTML mentah setelah JS. Target prerender.
- Trailing slash: tidak dinormalisasi eksplisit. Target: 301/308 di Nginx.
- hreflang: hanya `id` (x-default tidak ada). Belum ada en.

## Topik cluster (perlu draft konten)
1. Hukum keluarga → konsultasi perceraian, penetapan ahli waris, hak asuh.
2. Perdata → sengketa utang piutang, sengketa tanah.
3. Pidana → pendampingan pemeriksaan.
4. Bisnis → pendirian badan usaha, telaah kontrak.
5. Administrasi → somasi.
6. Edukasi → artikel 6 (somasi, jalur perceraian, kontrak, dokumen, status portal, hak pemeriksaan).
