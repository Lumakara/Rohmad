/**
 * Foto kartu layanan & artikel — aset lokal kantor (/media/galeri-*).
 * Semua berkas ada di frontend/public/media, tidak bergantung CDN pihak ketiga.
 * Dipisah dari `data/*` agar tipe domain tidak bergantung pada URL gambar.
 */

const local = (name: string) => `/media/${name}`

export const servicePhoto: Record<string, string> = {
  'konsultasi-perceraian': local('galeri-ruang-konsultasi.jpg'),
  'penetapan-ahli-waris': local('galeri-perpustakaan-hukum.jpg'),
  'sengketa-utang-piutang': local('galeri-arsip-hukum.jpg'),
  'pendampingan-pemeriksaan-pidana': local('galeri-ruang-sidang.jpg'),
  'pendirian-badan-usaha': local('galeri-lobi-kantor.jpg'),
  'telaah-kontrak-bisnis': local('galeri-ruang-kerja.jpg'),
  'sengketa-tanah': local('galeri-gedung-kantor.jpg'),
  'pendampingan-somasi': local('galeri-dokumen-notaris.jpg'),
}

export const servicePhotoFallback = local('galeri-lobi-kantor.jpg')

export const articlePhoto: Record<string, string> = {
  'memahami-somasi-sebelum-berperkara': local('galeri-dokumen-notaris.jpg'),
  'memilih-jalur-perceraian': local('galeri-ruang-konsultasi.jpg'),
  'tiga-klausul-kontrak-bisnis-yang-sering-terlewat': local('galeri-ruang-kerja.jpg'),
  'apa-saja-yang-perlu-disiapkan-untuk-konsultasi-pertama': local('galeri-perpustakaan-hukum.jpg'),
  'membaca-status-dokumen-di-portal-klien': local('galeri-arsip-hukum.jpg'),
  'hak-yang-perlu-diketahui-saat-menerima-panggilan-pemeriksaan': local('galeri-ruang-sidang.jpg'),
  'mengenali-istilah-hukum-yang-sering-muncul': local('galeri-lobi-kantor.jpg'),
}

export const articlePhotoFallback = local('galeri-ruang-kerja.jpg')
