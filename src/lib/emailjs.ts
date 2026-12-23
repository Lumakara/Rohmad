/**
 * Klien EmailJS untuk formulir kontak.
 *
 * Konfigurasi lewat env (Vite):
 *  - VITE_EMAILJS_SERVICE_ID
 *  - VITE_EMAILJS_TEMPLATE_ID
 *  - VITE_EMAILJS_PUBLIC_KEY
 *
 * Bila env kosong, formulir menampilkan status jujur "belum dikonfigurasi"
 * dan tidak mencoba mengirim apa pun. Lihat README bagian Setup Manual.
 */
import emailjs from '@emailjs/browser'

const SERVICE_ID = (import.meta.env.VITE_EMAILJS_SERVICE_ID ?? '').trim()
const TEMPLATE_ID = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID ?? '').trim()
const PUBLIC_KEY = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY ?? '').trim()

export const isEmailJsConfigured = Boolean(SERVICE_ID && TEMPLATE_ID && PUBLIC_KEY)

/** Alasan status: dipakai UI untuk pesan yang jelas, bukan crash. */
export function emailJsStatus(): { ready: boolean; message: string } {
  if (isEmailJsConfigured) {
    return { ready: true, message: 'Email siap dikirim melalui EmailJS.' }
  }
  const missing = [
    !SERVICE_ID && 'VITE_EMAILJS_SERVICE_ID',
    !TEMPLATE_ID && 'VITE_EMAILJS_TEMPLATE_ID',
    !PUBLIC_KEY && 'VITE_EMAILJS_PUBLIC_KEY',
  ].filter(Boolean)
  return {
    ready: false,
    message: `EmailJS belum dikonfigurasi (${missing.join(', ')} kosong). Isi .env lalu muat ulang halaman.`,
  }
}

export interface ContactPayload {
  name: string
  email: string
  category: string
  subject: string
  message: string
}

export async function sendContactEmail(
  payload: ContactPayload,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isEmailJsConfigured) return { ok: false, error: emailJsStatus().message }
  try {
    await emailjs.send(
      SERVICE_ID,
      TEMPLATE_ID,
      {
        from_name: payload.name,
        from_email: payload.email,
        category: payload.category,
        subject: payload.subject,
        message: payload.message,
        reply_to: payload.email,
      },
      { publicKey: PUBLIC_KEY },
    )
    return { ok: true }
  } catch (err) {
    const detail =
      err && typeof err === 'object' && 'text' in err
        ? String((err as { text?: unknown }).text ?? '')
        : err instanceof Error
          ? err.message
          : ''
    return {
      ok: false,
      error: detail
        ? `Email gagal dikirim: ${detail}`
        : 'Email gagal dikirim. Periksa koneksi lalu coba lagi.',
    }
  }
}
