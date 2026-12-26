/**
 * ============================================================================
 * CATATAN INTERNAL TIM HUKUM — TIDAK BOLEH TAMPIL KE KLIEN
 * ============================================================================
 *
 * File ini SENGAJA terpisah total dari `src/data/operations.ts`
 * (tempat `clientProgressNotes` berada). Tipe `InternalNote` dideklarasikan
 * di sini, bukan di types.ts, supaya modul portal klien tidak pernah
 * mengimpor tipe maupun data ini.
 *
 * Aturan (docs/02-PRD.md §7, docs/12-FRONTEND-ARCHITECTURE.md):
 *  - Jangan gabungkan kedua jenis catatan ke satu array lalu disaring di view.
 *  - Hanya route dashboard internal (ADMIN_BASE) yang boleh mengimpor modul ini.
 *  - Pada sistem produksi, pemisahan ini harus ditegakkan di server
 *    (otorisasi per-fields), bukan hanya di frontend.
 *  - `scripts/smoke-test.mjs` memverifikasi tidak ada route non-admin
 *    yang mengimpor file ini.
 */

export type InternalNoteKind = 'strategi' | 'analisis' | 'koordinasi' | 'risiko'

export interface InternalNote {
  id: string
  matterId: string
  kind: InternalNoteKind
  title: string
  body: string
  createdAt: string
  authorLabel: string
  /** Internal-only. Tidak ada mekanisme publikasi otomatis. */
  audience: 'internal'
}

export const internalNotes: InternalNote[] = [
  {
    id: 'int-001',
    matterId: 'mtr-001',
    kind: 'strategi',
    title: 'Prioritas tuntutan: asuh anak lebih dulu',
    body: 'Berdasarkan kronologi, tuntutan hak asuh sebaiknya ditempatkan sebagai pokok yang paling ditekankan. Pembagian harta bersama disusun sebagai tuntutan tambahan agar tidak melemahkan fokus. Perlu konfirmasi ulang ke klien sebelum kerangka permohonan difinalisasi.',
    createdAt: '2026-12-14',
    authorLabel: 'Advokat Demo 1',
    audience: 'internal',
  },
  {
    id: 'int-002',
    matterId: 'mtr-001',
    kind: 'risiko',
    title: 'Keterangan klien belum konsisten soal tanggal',
    body: 'Pada dua sesi berbeda, klien menyebut tanggal kepindahan yang tidak sama. Perlu klarifikasi tertulis. Jangan memasukkan tanggal ini ke dokumen resmi sebelum dipastikan.',
    createdAt: '2026-12-13',
    authorLabel: 'Admin Pelayanan Demo 1',
    audience: 'internal',
  },
  {
    id: 'int-003',
    matterId: 'mtr-001',
    kind: 'koordinasi',
    title: 'Ketidaksesuaian salinan dokumen',
    body: 'Salinan buku nikah yang diterima tampak berbeda dari data yang disebutkan klien. Tim administrasi diminta memeriksa ulang sebelum catatan progres berikutnya dirilis ke portal.',
    createdAt: '2026-12-12',
    authorLabel: 'Staf Demo 2',
    audience: 'internal',
  },
  {
    id: 'int-004',
    matterId: 'mtr-002',
    kind: 'strategi',
    title: 'Opsi non-litigasi perlu dibuka',
    body: 'Konflik keluarga masih pada tahap dapat dirundingkan. Sebaiknya tawarkan opsi kesepakatan tertulis sebelum penetapan diajukan. Hal ini belum disampaikan ke klien dan menunggu arahan advokat penanggung jawab.',
    createdAt: '2026-11-26',
    authorLabel: 'Advokat Demo 1',
    audience: 'internal',
  },
  {
    id: 'int-005',
    matterId: 'mtr-003',
    kind: 'analisis',
    title: 'Klausul pengakhiran berpotensi merugikan',
    body: 'Klausul 12.3 membatasi keuntungan hanya sampai nilai minimum yang sangat rendah, jauh di bawah nilai kontrak. Usulan: negosiasikan batas kompensasi minimal setara tiga bulan rata-rata transaksi. Ini tidak boleh dikirim langsung ke klien tanpa rangkuman bahasa awam.',
    createdAt: '2026-12-14',
    authorLabel: 'Advokat Mitra Demo',
    audience: 'internal',
  },
  {
    id: 'int-006',
    matterId: 'mtr-004',
    kind: 'strategi',
    title: 'Siapkan jalur gugatan bila somasi diabaikan',
    body: 'Mengingat nilai persoalan dan riwayat komunikasi, kemungkinan besar tanggapan tidak datang. Sisi baiknya: dasar tuntutan kuat dan bukti transfer jelas. Siapkan draft gugatan agar tidak kehilangan momentum setelah tenggat.',
    createdAt: '2026-12-09',
    authorLabel: 'Advokat Demo 2',
    audience: 'internal',
  },
  {
    id: 'int-007',
    matterId: 'mtr-004',
    kind: 'risiko',
    title: 'Sebagian bukti transfer tidak terbaca',
    body: 'Tiga dari tujuh bukti transfer tidak terbaca pada bagian nominal. Perlu disiapkan salinan yang lebih jelas dari bank atau bukti digital pengirim. Jika tidak lengkap, nilai klaim dapat diturunkan.',
    createdAt: '2026-12-09',
    authorLabel: 'Staf Demo 2',
    audience: 'internal',
  },
  {
    id: 'int-008',
    matterId: 'mtr-005',
    kind: 'koordinasi',
    title: 'Perlu advokat dengan kapasitas tersisa',
    body: 'Advokat Demo 3 sedang penuh. Arahkan penugasan ke Advokat Demo 2 agar tidak terjadi penumpukan. Simpan konfirmasi ini di internal saja; portal cukup menampilkan status "menunggu penugasan".',
    createdAt: '2026-12-16',
    authorLabel: 'Admin Pelayanan Demo 1',
    audience: 'internal',
  },
]

export const internalNotesByMatter = (matterId: string) =>
  internalNotes
    .filter((n) => n.matterId === matterId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

export const internalNoteKindLabel: Record<InternalNoteKind, string> = {
  strategi: 'Strategi',
  analisis: 'Analisis',
  koordinasi: 'Koordinasi',
  risiko: 'Risiko',
}
