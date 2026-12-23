# 16 — Security & Privacy Requirements

## Prototype
- Gunakan data simulasi saja.
- Jangan meminta dokumen identitas, berkas perkara, alamat rumah, atau uraian kasus sensitif.
- Jangan mengumpulkan kredensial sungguhan.
- Jangan membuat upload dokumen.
- Jangan membuat endpoint atau integrasi eksternal yang mengirim data.
- Jangan menampilkan data klien dari halaman publik.
- Dashboard demo publik hanya menampilkan dataset fiktif.

## Kerahasiaan catatan
Pisahkan model data, state, dan komponen catatan klien-visible dari catatan internal. Jangan pernah mengandalkan CSS atau conditional rendering sederhana sebagai satu-satunya pengamanan untuk sistem produksi.

## Produksi kelak
Sebelum produksi diperlukan kajian keamanan, autentikasi, otorisasi server-side, audit log, enkripsi, kebijakan retensi, persetujuan pemrosesan data, backup, serta peninjauan kewajiban hukum dan etika profesi. Jangan mengimplementasikan atau mengklaim hal-hal tersebut sudah tersedia pada prototype.
