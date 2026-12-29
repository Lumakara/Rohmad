# SEO_MONITORING_GUIDE.md — Rohmad
2026-12-28

## Tujuan
Deteksi masalah SEO secara berkala tanpa token/secret di log.

## Pantau
| Item | Frekuensi | Alat |
|---|---|---|
| HTTP status halaman publik | Harian | curl/health check |
| Robots tersedia & isi | Harian | curl /robots.txt |
| Sitemap tersedia & XML valid | Harian | curl /sitemap.xml |
| Canonical cocok | Mingguan | scanner per halaman |
| Metadata kosong/duplikat | Mingguan | scanner |
| Noindex tidak sengaja | Mingguan | scanner |
| Halaman penting tidak bisa diakses | Harian | curl |
| Sitemap berisi URL invalid | Mingguan | validasi XML |
| Structured data error | Mingguan | Schema validator |
| SSL expiry | Mingguan | curl / openssl |
| Redirect loop | Harian | curl -L |
| Staging domain exposure | Mingguan | grep HTML/manifest |
| Admin URL bocor publik | Mingguan | grep sitemap/robots/source |

## Laporan
Format ringkas: OK / PERINGATAN / KRITIS + halaman + alasan.
Jangan mencatat token, secret, atau data klien.

## Integrasi
Jika sistem monitoring Rohmad sudah ada, tambahkan endpoint publik di atas ke daftar pemeriksaan.

## Status
NOT STARTED — siapkan skrip pemeriksaan setelah build & deploy berhasil.
