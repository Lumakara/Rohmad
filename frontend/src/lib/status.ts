import type {
  MatterStatus,
  ConsultationStatus,
  DocStatus,
  PaymentStatus,
} from '../data/types'

export type BadgeTone = 'new' | 'wait' | 'progress' | 'info' | 'done' | 'off' | 'danger' | 'brand'

/**
 * Label status tunggal & konsisten (docs/10-UX-GUIDELINES.md).
 * Setiap status selalu tampil sebagai teks + warna, tidak warna saja.
 * Ikon/penanda diambil dari bentuk titik (badge) — bukan satu-satunya pembeda.
 */
export const matterStatusMap: Record<MatterStatus, { label: string; tone: BadgeTone }> = {
  baru: { label: 'Baru', tone: 'new' },
  'menunggu-konfirmasi': { label: 'Menunggu Konfirmasi', tone: 'wait' },
  terjadwal: { label: 'Terjadwal', tone: 'info' },
  'dalam-penanganan': { label: 'Dalam Penanganan', tone: 'progress' },
  'menunggu-informasi': { label: 'Menunggu Informasi', tone: 'wait' },
  selesai: { label: 'Selesai', tone: 'done' },
  dibatalkan: { label: 'Dibatalkan', tone: 'off' },
}

export const consultationStatusMap: Record<
  ConsultationStatus,
  { label: string; tone: BadgeTone }
> = {
  baru: { label: 'Baru', tone: 'new' },
  'menunggu-konfirmasi': { label: 'Menunggu Konfirmasi', tone: 'wait' },
  terjadwal: { label: 'Terjadwal', tone: 'info' },
  selesai: { label: 'Selesai', tone: 'done' },
  dibatalkan: { label: 'Dibatalkan', tone: 'off' },
}

export const docStatusMap: Record<DocStatus, { label: string; tone: BadgeTone }> = {
  'belum-diunggah': { label: 'Belum diserahkan', tone: 'off' },
  'menunggu-verifikasi': { label: 'Menunggu Verifikasi', tone: 'wait' },
  terverifikasi: { label: 'Terverifikasi', tone: 'done' },
  'perlu-perbaikan': { label: 'Perlu Perbaikan', tone: 'danger' },
}

export const paymentStatusMap: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  'belum-dibayar': { label: 'Belum Dibayar', tone: 'off' },
  'menunggu-verifikasi': { label: 'Menunggu Verifikasi', tone: 'wait' },
  terverifikasi: { label: 'Terverifikasi', tone: 'done' },
  sebagian: { label: 'Dibayar Sebagian', tone: 'progress' },
}

export const appointmentStatusMap: Record<
  string,
  { label: string; tone: BadgeTone }
> = {
  terjadwal: { label: 'Terjadwal', tone: 'info' },
  'menunggu-konfirmasi': { label: 'Menunggu Konfirmasi', tone: 'wait' },
  selesai: { label: 'Selesai', tone: 'done' },
  dibatalkan: { label: 'Dibatalkan', tone: 'off' },
}

export const priorityMap: Record<string, { label: string; tone: BadgeTone }> = {
  tinggi: { label: 'Prioritas Tinggi', tone: 'danger' },
  sedang: { label: 'Prioritas Sedang', tone: 'wait' },
  rendah: { label: 'Prioritas Rendah', tone: 'off' },
}

export const noteKindTone: Record<string, BadgeTone> = {
  strategi: 'brand',
  analisis: 'info',
  koordinasi: 'wait',
  risiko: 'danger',
}
