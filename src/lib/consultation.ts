/**
 * Permintaan konsultasi dari pengunjung publik.
 *
 * Hanya INSERT, tanpa membaca balik: policy `consultation_requests public
 * insert` (supabase/migrations/20261224_consultation_public_insert.sql)
 * mengizinkan anon menulis satu baris berstatus 'baru'. Referensi dibuat acak
 * di sisi pemanggil dan unik lewat constraint tabel.
 *
 * ponytail: tanpa backend/proxy, satu-satunya isian bebas adalah contact_label
 * dan situation; panjang keduanya dibatasi constraint database. Kalau nanti
 * perlu moderasi otomatis, tambahkan Edge Function di depan tabel ini.
 */
import { supabase } from './supabase'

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
  if (!supabase) return { ok: false, error: 'Supabase belum dikonfigurasi pada build ini.' }

  /* contact_label menggabungkan nama + kontak; keduanya dipangkas agar tidak
     melewati batas kolom. timeframe ikut ke situation supaya tidak hilang. */
  const contactLabel = `${input.name.trim()} · ${input.contact.trim()}`.slice(0, 120)
  const situation = `${input.situation.trim()}\n\nTenggat yang diharapkan: ${input.timeframe || 'belum ditentukan'}`.slice(
    0,
    2000,
  )

  const { error } = await supabase.from('consultation_requests').insert({
    reference: input.reference,
    contact_label: contactLabel,
    contact_channel: input.channel,
    category_id: input.categoryId || 'hukum',
    situation,
    status: 'baru',
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true, reference: input.reference }
}
