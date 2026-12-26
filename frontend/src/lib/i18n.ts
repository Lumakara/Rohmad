/**
 * Struktur i18n minimalis tanpa dependensi.
 * docs/02-PRD.md §10: Indonesia default, siap i18n, auto-detect ditunda.
 * Teks UI dikumpulkan di sini per locale. Untuk menambah bahasa,
 * tambahkan objek locale baru dan perluas `LocaleId`.
 */

export const locales = ['id'] as const
export type LocaleId = (typeof locales)[number]

export const defaultLocale: LocaleId = 'id'

export interface Dictionary {
  nav: {
    home: string
    services: string
    about: string
    team: string
    insights: string
    contact: string
    demo: string
    login: string
    consult: string
  }
  common: {
    demoTag: string
    readMore: string
    back: string
    all: string
    search: string
    loading: string
    emptyTitle: string
    emptyBody: string
    errorTitle: string
    retry: string
    priceFrom: string
    priceNote: string
    required: string
    optional: string
    save: string
    cancel: string
    close: string
    confirm: string
    simulated: string
  }
  footer: {
    disclaimer: string
    noRealData: string
  }
}

export const dictionaries: Record<LocaleId, Dictionary> = {
  id: {
    nav: {
      home: 'Beranda',
      services: 'Layanan Hukum',
      about: 'Tentang SapaHukum',
      team: 'Tim Kami',
      insights: 'Wawasan Hukum',
      contact: 'Kontak',
      demo: 'Monitoring Demo',
      login: 'Masuk',
      consult: 'Konsultasi',
    },
    common: {
      demoTag: 'Demo — data simulasi',
      readMore: 'Baca selengkapnya',
      back: 'Kembali',
      all: 'Semua',
      search: 'Cari',
      loading: 'Memuat…',
      emptyTitle: 'Belum ada hasil',
      emptyBody: 'Coba kata kunci lain atau pilih kategori yang berbeda.',
      errorTitle: 'Terjadi kendala',
      retry: 'Coba lagi',
      priceFrom: 'Harga mulai dari',
      priceNote:
        'Nominal ilustrasi. Biaya akhir ditentukan setelah konsultasi dan penilaian kompleksitas.',
      required: 'wajib',
      optional: 'opsional',
      save: 'Simpan',
      cancel: 'Batal',
      close: 'Tutup',
      confirm: 'Konfirmasi',
      simulated: 'Simulasi',
    },
    footer: {
      disclaimer:
        'Seluruh isi website ini adalah prototype dengan data simulasi. Tidak ada data klien atau perkara nyata.',
      noRealData:
        'Konsultasi awal bukan jaminan penerimaan perkara maupun hasil tertentu.',
    },
  },
}

export const t = dictionaries[defaultLocale]

export const formatIdr = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)

export const formatDate = (iso: string) => {
  const d = new Date(iso.length <= 10 ? `${iso}T00:00:00` : iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d)
}

export const formatDateShort = (iso: string) => {
  const d = new Date(iso.length <= 10 ? `${iso}T00:00:00` : iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

export const formatDateTime = (iso: string) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}
