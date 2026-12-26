# 08 Dokumen Privat & Unduh Ber-Otorisasi

- Dokumen disimpan di storage lokal (`storage/app/private` via disk `local`).
- `GET /matters/{matter}/documents` — daftar dokumen milik perkara (otorisasi per-perkara di controller).
- `POST /matters/{matter}/documents` — unggah dokumen baru.
- `GET /documents/{id}/download` — unduh file, hanya jika user berwenang mengakses perkara terkait.
- `DELETE /documents/{id}` — hapus dokumen.
- Setiap unggah dicatat di `activity_logs` (`action=dokumen_diunggah`).
