import type { Service } from '../data/types'

/** Estimasi durasi ilustratif per kategori (bukan janji waktu penyelesaian). */
const durationByCategory: Record<string, string> = {
  hukum: '1–3 bulan',
  perdata: '1–4 bulan',
  pidana: '2 minggu–2 bulan',
  bisnis: '1–6 minggu',
  properti: '2–8 minggu',
  administrasi: '3 hari–3 minggu',
}

export const estimateDuration = (service: Service) =>
  durationByCategory[service.categoryId] ?? 'Menunggu telaah'
