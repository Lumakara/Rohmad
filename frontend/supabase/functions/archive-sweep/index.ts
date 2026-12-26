// supabase/functions/archive-sweep/index.ts  (Deno Edge Function)
//
// Deploy:  supabase functions deploy archive-sweep
// Secret:  supabase secrets set TELEGRAM_BOT_TOKEN=... TELEGRAM_CHAT_ID=...
//
// Dipanggil cron tiap jam (lihat catatan pg_cron di migrasi
// 20261226_retention_telemetry.sql). Memproses perkara yang selesai >= 3 hari
// lalu dan mengirim payload Telegram ultra-detail.
//
// Otorisasi: WAJIB service key. Tanpa itu 403 — endpoint ini tidak boleh bisa
// dipicu dari browser.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { esc, fmtTime, row, sendTelegram, sha256Hex } from '../_shared/telegram.ts'

interface ArchiveRow {
  queue_id: number
  matter_id: string
  reference: string
  status: string
  closed_at: string
  due_at: string
  client_ref: string | null
  advocate_name: string | null
  doc_count: number
  note_count: number
  invoice_refs: string[]
  payload_hash: string
}

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Gunakan POST' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) return json({ error: 'Konfigurasi server tidak lengkap' }, 500)

  // Hanya service key yang boleh memicu sweep.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  if (!token || token !== serviceKey) {
    return json({ error: 'Hanya service role yang boleh memicu archive-sweep' }, 403)
  }

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })

  const { data: rows, error } = await admin.rpc('due_matter_archives', { p_limit: 20 })
  if (error) return json({ error: error.message }, 500)

  const archives = (rows ?? []) as ArchiveRow[]
  if (!archives.length) return json({ processed: 0, sent: 0, failed: 0 }, 200)

  let sent = 0
  let failed = 0
  const results: { reference: string; ok: boolean; error: string | null; messageId: number | null }[] = []

  for (const a of archives) {
    const ageDays = Math.floor((Date.now() - new Date(a.closed_at).getTime()) / 86_400_000)

    // Hash payload penuh — bukti isi laporan tidak diubah setelah dikirim.
    const body = [
      row('Perkara', a.reference),
      row('Status akhir', a.status),
      row('Selesai', fmtTime(a.closed_at)),
      row('Umur arsip', `${ageDays} hari`),
      row('Referensi klien', a.client_ref ?? '—'),
      row('Advokat penanggung jawab', a.advocate_name ?? '—'),
      row('Dokumen terkait', a.doc_count),
      row('Catatan progres', a.note_count),
      row('Invoice', a.invoice_refs.length ? a.invoice_refs.join(', ') : '—'),
      row('Hash integritas perkara', a.payload_hash.slice(0, 32)),
    ].join('\n')

    const message =
      `<b>ARSIP RETENSI 3 HARI — SAPAHUKUM</b>\n` +
      `<i>Perkara selesai ${ageDays} hari lalu, metadata diarsipkan otomatis.</i>\n\n` +
      body +
      `\n\n<b>Jejak audit</b>: <code>audit_logs</code> entity <code>matters/${esc(a.reference)}</code>\n` +
      `<i>Tanpa isi dokumen. Dokumen asli klien dikirim lewat WhatsApp.</i>`

    const result = await sendTelegram(message)
    const payloadHash = await sha256Hex(message)

    await admin.rpc('mark_matter_archive', {
      p_queue_id: a.queue_id,
      p_ok: result.ok,
      p_error: result.error,
      p_telegram_msg_id: result.messageId,
      p_payload_hash: payloadHash,
    })

    // Arsip resmi di audit_logs, tertaut ke perkara.
    await admin.rpc('write_audit_log', {
      p_action: result.ok ? 'matter.archived' : 'matter.archive_failed',
      p_actor_label: 'archive-sweep',
      p_entity_table: 'matters',
      p_entity_id: a.reference,
      p_summary: result.ok
        ? `Metadata perkara diarsipkan & dilaporkan ke Telegram`
        : `Gagal mengirim arsip: ${result.error}`,
      p_payload: {
        queueId: a.queue_id, ageDays, telegramMessageId: result.messageId,
        payloadHash, invoiceRefs: a.invoice_refs, docCount: a.doc_count, noteCount: a.note_count,
      },
    })

    if (result.ok) sent++
    else failed++
    results.push({ reference: a.reference, ok: result.ok, error: result.error, messageId: result.messageId })
  }

  return json({ processed: archives.length, sent, failed, results }, 200)
})
