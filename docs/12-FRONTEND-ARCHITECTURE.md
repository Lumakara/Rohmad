# 12 — Frontend Architecture

## Prinsip
- Ikuti stack yang sudah ada di repository.
- Pisahkan layout publik, portal klien, dan dashboard internal.
- Pisahkan komponen presentasi dari data mock.
- Simpan mock data di modul khusus dengan struktur konsisten.
- Siapkan lapisan service/repository mock agar backend dapat ditambahkan kelak tanpa menulis ulang seluruh UI.
- Siapkan struktur i18n, tetapi Bahasa Indonesia menjadi default.
- Hindari menyimpan informasi sensitif dalam local storage atau URL.

## Data mock
Gunakan entitas fiktif seperti ConsultationRequest, Client, Matter, Appointment, PaymentRecord, ClientProgressNote, InternalNote, Advocate, Article, Testimonial.

`ClientProgressNote` dan `InternalNote` wajib berupa struktur terpisah. Jangan menggunakan satu array catatan lalu menyaringnya hanya pada komponen tampilan.

## Navigasi
Gunakan route/layout terpisah:
- public
- client
- admin

Jika framework tidak memakai routing, tetap pisahkan state dan layout dengan jelas.
