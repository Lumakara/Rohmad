# 09 Migrasi Database

- DB: MySQL 8.4, database `rohmad_db`.
- Migrasi di `database/migrations/` menentukan skema asli (bukan field buatan).
- Resource API (`app/Http/Resources/*`) menyesuaikan nama kolom migrasi (mis. `price_from` → `priceFrom` di JSON).
- Seeder: `ServicesSeeder` (data katalog awal), `SimulationDataSeeder` (data simulasi).
- Jangan menjalankan migration terhadap `rohmad_db` untuk test — PHPUnit pakai SQLite `:memory:`.
- Supabase lama tetap dipertahankan hingga verifikasi selesai.
