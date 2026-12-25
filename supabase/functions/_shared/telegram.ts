// supabase/functions/_shared/telegram.ts
//
// Pengiriman pesan Telegram Bot + helper hash. Dipakai `archive-sweep` dan
// `error-telemetry`.
//
// Secret wajib: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID (boleh lebih dari satu,
// dipisah koma). Bila tidak diset, fungsi mengembalikan ok=false tanpa
// melempar — pemanggil mencatatnya sebagai kegagalan yang terlihat.

export interface TelegramResult {
  ok: boolean
  messageId: number | null
  error: string | null
}

/** Escape HTML untuk parse_mode=HTML. */
const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

export async function sendTelegram(html: string): Promise<TelegramResult> {
  const token = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? ''
  const chatIds = (Deno.env.get('TELEGRAM_CHAT_ID') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  if (!token || !chatIds.length) {
    return { ok: false, messageId: null, error: 'TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID belum diset' }
  }

  let lastError: string | null = null
  let lastMessageId: number | null = null

  for (const chatId of chatIds) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        signal: AbortSignal.timeout(15_000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: html.slice(0, 4000),
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        result?: { message_id?: number }
        description?: string
      }
      if (res.ok && data.ok) {
        lastMessageId = data.result?.message_id ?? null
      } else {
        lastError = data.description ?? `HTTP ${res.status}`
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Gagal menghubungi Telegram'
    }
  }

  return lastMessageId ? { ok: true, messageId: lastMessageId, error: null }
                       : { ok: false, messageId: null, error: lastError }
}

export const sha256Hex = async (input: string): Promise<string> => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const fmtTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toISOString().replace('T', ' ').slice(0, 19) + ' UTC' : '—'

/** Satu baris rapi untuk payload Telegram. */
export const row = (label: string, value: unknown) =>
  `<b>${esc(label)}</b>: <code>${esc(value ?? '—')}</code>`

export { esc }
