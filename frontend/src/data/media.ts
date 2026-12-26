/**
 * Foto stok untuk kartu layanan & artikel.
 * Semua URL pihak ketiga (Unsplash CDN, lisensi bebas pakai) — bukan aset milik klien.
 * Dipisah dari `data/*` agar tipe domain tidak bergantung pada URL gambar.
 */

const u = (id: string, w = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`

export const servicePhoto: Record<string, string> = {
  'konsultasi-perceraian': u('photo-1450101499163-c8848c66ca85'),
  'penetapan-ahli-waris': u('photo-1454165804606-c3d57bc86b40'),
  'sengketa-utang-piutang': u('photo-1554224155-6726b3ff858f'),
  'pendampingan-pemeriksaan-pidana': u('photo-1589829545856-d10d557cf95f'),
  'pendirian-badan-usaha': u('photo-1497366216548-37526070297c'),
  'telaah-kontrak-bisnis': u('photo-1521791136064-7986c2920216'),
  'sengketa-tanah': u('photo-1560518883-ce09059eeffa'),
  'pendampingan-somasi': u('photo-1505664194779-8beaceb93744'),
}

export const servicePhotoFallback = u('photo-1526304640581-d334cdbbf45e')

export const articlePhoto: Record<string, string> = {
  'memahami-somasi-sebelum-berperkara': u('photo-1505664194779-8beaceb93744'),
  'memilih-jalur-perceraian': u('photo-1450101499163-c8848c66ca85'),
  'tiga-klausul-kontrak-bisnis-yang-sering-terlewat': u('photo-1521791136064-7986c2920216'),
  'apa-saja-yang-perlu-disiapkan-untuk-konsultasi-pertama': u('photo-1454165804606-c3d57bc86b40'),
  'membaca-status-dokumen-di-portal-klien': u('photo-1554469384-e58fac16e23a'),
  'hak-yang-perlu-diketahui-saat-menerima-panggilan-pemeriksaan': u('photo-1589829545856-d10d557cf95f'),
  'mengenali-istilah-hukum-yang-sering-muncul': u('photo-1551836022-d5d88e9218df'),
}

export const articlePhotoFallback = u('photo-1521737604893-d14cc237f11d')
