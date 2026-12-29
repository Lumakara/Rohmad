# PERFORMANCE_REPORT.md — Rohmad
2026-12-28

## Audit (statis, belum Lighthouse)
- Stack: React 19 + Vite 7.3.8 + TS. Build produksi belum berhasil di mesin ini (tsc hang Node 26).
- Bundle: 49 asset entries (smoke-test). lazy() untuk Monitor component.
- Font: perlu verifikasi self-host vs external.
- Gambar: Pexels/Unsplash preconnect; img perlu width/height + loading lazy + srcset.
- Video: videos.pexels preconnect (berat; evaluasi).
- Cache: belum diverifikasi di Nginx (Cache-Control, immutable hashed assets).
- Compression: Brotli/Gzip perlu verifikasi Nginx.
- HTTP/2/3: perlu verifikasi vhost.
- Third-party: Preconnect saja; tidak ada script eksternal di index.html.

## Target (belum diukur — BLOCKED)
| Area | Target | Status |
|---|---|---|
| Lighthouse SEO | 100 | BELUM DITES |
| Accessibility | ≥95 | BELUM DITES |
| Best Practices | ≥95 | BELUM DITES |
| Performance | ≥90 | BELUM DITES |
| LCP | ≤2,5s | BELUM DITES |
| INP | ≤200ms | BELUM DITES |
| CLS | ≤0,1 | BELUM DITES |

## Catatan
Lighthouse harus dijalankan per jenis halaman (home, layanan, artikel, artikel detail, kontak, konsultasi) setelah build sukses di Node LTS.
