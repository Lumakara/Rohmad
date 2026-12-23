/**
 * Tips hukum acak untuk pill notifikasi.
 * Ditulis dengan bahasa percakapan, bukan bahasa brosur. Semua isinya
 * informasi umum — bukan nasihat atas perkara tertentu.
 */
export interface LegalTip {
  id: string
  kind: 'Tips' | 'Istilah' | 'Trik' | 'Nasihat'
  text: string
}

export const legalTips: LegalTip[] = [
  {
    id: 'tip-01',
    kind: 'Tips',
    text: 'Simpan semua percakapan soal kesepakatan — termasuk chat. Tanggal dan isinya sering lebih berguna daripada ingatan.',
  },
  {
    id: 'tip-02',
    kind: 'Istilah',
    text: 'Somasi bukan gugatan. Somasi itu peringatan tertulis; gugatan baru diajukan ke pengadilan.',
  },
  {
    id: 'tip-03',
    kind: 'Trik',
    text: 'Sebelum tanda tangan kontrak, baca pasal soal pemutusan dan denda. Bagian itu yang paling sering bikin rugi.',
  },
  {
    id: 'tip-04',
    kind: 'Nasihat',
    text: 'Jangan buru-buru balas surat dari pihak lain. Minta waktu, baca ulang, lalu konsultasikan.',
  },
  {
    id: 'tip-05',
    kind: 'Istilah',
    text: 'Wanprestasi artinya salah satu pihak tidak memenuhi janji di perjanjian. Bukan berarti sudah pidana.',
  },
  {
    id: 'tip-06',
    kind: 'Tips',
    text: 'Kalau menyewa rumah atau ruko, foto kondisi awal barang dan simpan bukti transfer. Sengketa sewa sering soal ini.',
  },
  {
    id: 'tip-07',
    kind: 'Trik',
    text: 'Catat tanggal kejadian dalam satu garis waktu sederhana. Kronologi yang rapi memotong separuh waktu konsultasi.',
  },
  {
    id: 'tip-08',
    kind: 'Nasihat',
    text: 'Tidak semua masalah perlu pengadilan. Mediasi lebih murah, lebih cepat, dan tidak merusak hubungan usaha.',
  },
  {
    id: 'tip-09',
    kind: 'Istilah',
    text: 'Ahli waris tidak otomatis berarti pembagian langsung jalan. Perlu penetapan agar bank dan BPN mau memproses.',
  },
  {
    id: 'tip-10',
    kind: 'Tips',
    text: 'Untuk urusan tanah, cek sertifikat dulu sebelum bayar apa pun. Satu lembar hasil cek bisa menyelamatkan uang puluhan juta.',
  },
  {
    id: 'tip-11',
    kind: 'Trik',
    text: 'Saat dihubungi penyidik, Anda berhak didampingi advokat. Minta jadwal ulang bila belum siap — itu bukan sikap tidak kooperatif.',
  },
  {
    id: 'tip-12',
    kind: 'Nasihat',
    text: 'Jangan kirim dokumen asli lewat aplikasi pesan. Cukup salinan, dan beri tanda air "khusus keperluan X".',
  },
  {
    id: 'tip-13',
    kind: 'Istilah',
    text: 'Harta bersama dalam perkawinan bukan berarti semua harta otomatis dibagi dua. Asal-usul harta tetap dihitung.',
  },
  {
    id: 'tip-14',
    kind: 'Tips',
    text: 'Perusahaan kecil sering lupa: perjanjian kerja lisan sah, tetapi jadi sulit dibuktikan saat ada masalah.',
  },
  {
    id: 'tip-15',
    kind: 'Trik',
    text: 'Tulis satu paragraf ringkas tentang masalah Anda sebelum konsultasi. Kalau bisa diringkas, biasanya sudah setengah jalan.',
  },
]
