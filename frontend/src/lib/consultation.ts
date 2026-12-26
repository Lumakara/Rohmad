/**
 * Permintaan konsultasi dari pengunjung publik → POST /api/consultation-requests
 * (backend Laravel, role gate di sisi server; klien/anon boleh kirim).
 *
 * Fallback: bila VITE_API_URL kosong, kembalikan { ok:false, error } agar UI
 * tetap melaporkan jujur alih-alih diam-diam gagal.
 */
import { apiCreateConsultation } from './api'

export interface ConsultationInput {
  reference: string
  name: string
  contact: string
  channel: 'formulir' | 'whatsapp' | 'booking'
  categoryId: string
  situation: string
  timeframe: string
}

export type SubmitResult = { ok: true; reference: string } | { ok: false; error: string }

export async function submitConsultation(input: ConsultationInput): Promise<SubmitResult> {
  const contactLabel = `${input.name.trim()} · ${input.contact.trim()}`.slice(0, 120)
  const situation = `${input.situation.trim()}\n\nTenggat yang diharapkan: ${input.timeframe || 'belum ditentukan'}`.slice(0, 2000)

  const res = await apiCreateConsultation({
    contact_channel: input.channel,
    message: `${contactLabel}\nKategori: ${input.categoryId}\n${situation}`,
  })

  if (!res.ok) return { ok: false, error: res.error }
  return { ok: true, reference: input.reference }
}
