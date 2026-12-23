/**
 * Neoxr Invoice Maker + QR + cetak thermal + unduh PNG (Putaran 20B).
 *
 * Prinsip keamanan:
 * - API key Neoxr TIDAK pernah masuk bundle produksi. Jalur utama adalah Edge
 *   Function `invoice-proxy` (secret di server). Fallback dev lokal hanya
 *   memakai `VITE_NEOXR_API_KEY` bila memang di-set saat `npm run dev`.
 * - Bila proxy gagal / CORS / timeout: kartu invoice lokal darurat dirender
 *   di kanvas, jadi alur admin tidak pernah buntu.
 */
import QRCode from 'qrcode'
import { functionsEndpoint } from './supabase'

export interface InvoiceItem {
  label: string
  qty: number
  price: number
}

export interface InvoiceDraft {
  store: string
  reference: string
  clientName: string
  status: 'pending' | 'paid' | 'expired'
  amount: number
  items: InvoiceItem[]
  imageUrl: string
  issuedAt: string
}

export interface MadeInvoice {
  source: 'proxy' | 'dev-direct' | 'local'
  imageUrl: string | null
  note: string
}

const STATUS_LABEL = { pending: 'Pending', paid: 'Lunas', expired: 'Kedaluwarsa' } as const
export const invoiceStatusText = STATUS_LABEL

/* ------------------------------ Format WIB ------------------------------- */

/** Bagian waktu WIB (Asia/Jakarta) dari sebuah tanggal. */
export function wibParts(date: Date) {
  const fmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]))
  return {
    date: `${parts.day}-${parts.month}-${parts.year}`,
    time: `${parts.hour}-${parts.minute}`,
  }
}

/** Nama file: <Nama-Client>_<Tgl-Bln-Waktu>_<Status-Pembayaran>.png */
export function invoiceFileName(clientName: string, status: InvoiceDraft['status'], at = new Date()) {
  const safe = clientName
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48) || 'Klien'
  const { date, time } = wibParts(at)
  return `${safe}_${date}_${time}_${STATUS_LABEL[status]}.png`
}

/* --------------------------------- QR ------------------------------------ */

export async function makeQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, { margin: 1, width: 320, color: { dark: '#0F3D3A', light: '#FFFFFF' } })
}

/** QR default (preview) bila belum ada URL QR dari server. */
export async function defaultQrPreview(reference: string) {
  return makeQrDataUrl(`SAPA-HUKUM:INVOICE:${reference}`)
}

/* -------------------------- Neoxr Invoice Maker --------------------------- */

const NEOXR_INVOICE = 'https://api.neoxr.eu/api/invoice-maker'

function neoxrParams(draft: InvoiceDraft, apiKey: string) {
  const items = draft.items.map((i) => `${i.label} x${i.qty} = ${i.price * i.qty}`).join('; ')
  return {
    store: draft.store,
    invoice: draft.reference,
    date: draft.issuedAt,
    status: STATUS_LABEL[draft.status],
    image: draft.imageUrl,
    items,
    total: String(draft.amount),
    apikey: apiKey,
  }
}

/** Ekstrak URL gambar dari respons Neoxr yang bentuknya bervariasi. */
function pickImage(data: unknown, depth = 0): string | null {
  if (depth > 4 || data == null) return null
  if (typeof data === 'string') return /^https?:\/\/\S+\.(png|jpe?g|webp)(\?\S*)?$/i.test(data) ? data : null
  if (Array.isArray(data)) {
    for (const item of data) {
      const hit = pickImage(item, depth + 1)
      if (hit) return hit
    }
    return null
  }
  if (typeof data === 'object') {
    const o = data as Record<string, unknown>
    for (const key of ['image', 'url', 'result', 'data', 'file', 'buffer']) {
      const hit = pickImage(o[key], depth + 1)
      if (hit) return hit
    }
  }
  return null
}

/**
 * Buat invoice. Urutan jalur:
 * 1. Edge Function `invoice-proxy` (key di server).
 * 2. Dev lokal: panggil Neoxr langsung dengan VITE_NEOXR_API_KEY (hanya dev).
 * 3. Kartu lokal darurat (kanvas) bila gagal/CORS/timeout.
 */
export async function makeInvoice(draft: InvoiceDraft): Promise<MadeInvoice> {
  const endpoint = functionsEndpoint()

  if (endpoint) {
    try {
      const res = await fetch(`${endpoint}/invoice-proxy`, {
        method: 'POST',
        signal: AbortSignal.timeout(20_000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store: draft.store,
          invoice: draft.reference,
          date: draft.issuedAt,
          status: STATUS_LABEL[draft.status],
          image: draft.imageUrl,
          items: draft.items,
          total: draft.amount,
        }),
      })
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as unknown
        const url = pickImage(data)
        if (url) return { source: 'proxy', imageUrl: url, note: 'Invoice dibuat lewat proxy server.' }
      }
    } catch {
      /* lanjut ke fallback */
    }
  }

  const devKey = (import.meta.env.VITE_NEOXR_API_KEY ?? '').trim()
  if (devKey) {
    try {
      const params = new URLSearchParams(neoxrParams(draft, devKey))
      const res = await fetch(`${NEOXR_INVOICE}?${params.toString()}`, {
        signal: AbortSignal.timeout(20_000),
      })
      const data = (await res.json().catch(() => null)) as unknown
      const url = pickImage(data)
      if (url) return { source: 'dev-direct', imageUrl: url, note: 'Invoice dibuat langsung (dev lokal).' }
    } catch {
      /* lanjut ke fallback */
    }
  }

  return {
    source: 'local',
    imageUrl: await renderInvoiceCard(draft),
    note: 'Proxy & Neoxr tidak tersedia (CORS/timeout). Kartu invoice lokal darurat dipakai.',
  }
}

/* ------------------------- Kartu invoice lokal --------------------------- */

/** Render kartu invoice ke data URL PNG (fallback darurat, tanpa dependensi). */
export async function renderInvoiceCard(draft: InvoiceDraft): Promise<string> {
  const W = 720
  const lineH = 34
  const H = 300 + draft.items.length * lineH
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const ink = '#0F3D3A'
  const bordo = '#6C151E'
  const cream = '#FDF8F3'

  ctx.fillStyle = cream
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, W, 96)
  ctx.fillStyle = cream
  ctx.font = '600 26px system-ui, sans-serif'
  ctx.fillText(draft.store, 32, 42)
  ctx.font = '14px system-ui, sans-serif'
  ctx.fillText('INVOICE (SIMULASI)', 32, 70)

  ctx.fillStyle = ink
  ctx.font = '600 20px system-ui, sans-serif'
  ctx.fillText(draft.reference, 32, 136)
  ctx.font = '14px system-ui, sans-serif'
  ctx.fillText(`Klien: ${draft.clientName}`, 32, 162)
  ctx.fillText(`Tanggal: ${draft.issuedAt}`, 32, 184)
  ctx.fillStyle = bordo
  ctx.fillText(`Status: ${STATUS_LABEL[draft.status]}`, 32, 206)

  ctx.fillStyle = ink
  let y = 244
  for (const item of draft.items) {
    ctx.font = '14px system-ui, sans-serif'
    ctx.fillText(`${item.label} x${item.qty}`, 32, y)
    ctx.fillText(`Rp${(item.price * item.qty).toLocaleString('id-ID')}`, W - 200, y)
    y += lineH
  }

  ctx.strokeStyle = ink
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(32, y + 4)
  ctx.lineTo(W - 32, y + 4)
  ctx.stroke()
  ctx.font = '700 20px system-ui, sans-serif'
  ctx.fillText('TOTAL', 32, y + 40)
  ctx.fillText(`Rp${draft.amount.toLocaleString('id-ID')}`, W - 200, y + 40)
  ctx.font = '12px system-ui, sans-serif'
  ctx.fillStyle = bordo
  ctx.fillText('Nominal ilustrasi. Bukan harga final.', 32, y + 68)

  return canvas.toDataURL('image/png')
}

/* ------------------------------ Unduh PNG -------------------------------- */

/** Unduh gambar invoice sebagai PNG; fallback ke kartu lokal bila CORS. */
export async function downloadInvoicePng(opts: {
  imageUrl: string | null
  draft: InvoiceDraft
  at?: Date
}): Promise<{ ok: boolean; fileName: string; fallback: boolean }> {
  const fileName = invoiceFileName(opts.draft.clientName, opts.draft.status, opts.at)
  const save = (blob: Blob) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  }
  if (opts.imageUrl) {
    try {
      const res = await fetch(opts.imageUrl, { signal: AbortSignal.timeout(15_000) })
      if (res.ok) {
        save(await res.blob())
        return { ok: true, fileName, fallback: false }
      }
    } catch {
      /* CORS / jaringan: lanjut ke kartu lokal */
    }
  }
  const local = await renderInvoiceCard(opts.draft)
  const blob = await (await fetch(local)).blob()
  save(blob)
  return { ok: true, fileName, fallback: true }
}

/* ------------------------------ Print thermal ----------------------------- */

/**
 * Cetak thermal 58mm / 80mm via popup bersih (tanpa sidebar/navigasi).
 * @media print di popup hanya menyisakan invoice.
 */
export function printThermal(opts: {
  imageUrl: string | null
  draft: InvoiceDraft
  widthMm: 58 | 80
  store?: string
}) {
  const win = window.open('', '_blank', 'width=420,height=640')
  if (!win) return false
  const rows = opts.draft.items
    .map(
      (i) =>
        `<tr><td>${escapeHtml(i.label)} x${i.qty}</td><td class="num">Rp${(i.price * i.qty).toLocaleString('id-ID')}</td></tr>`,
    )
    .join('')
  const img = opts.imageUrl
    ? `<img class="inv-img" src="${escapeHtml(opts.imageUrl)}" alt="Invoice" />`
    : ''
  win.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8" />
<title>${escapeHtml(opts.draft.reference)}</title>
<style>
  @page { size: ${opts.widthMm}mm auto; margin: 2mm; }
  body { margin: 0; font: 11px/1.4 ui-monospace, monospace; color: #000; }
  .wrap { width: ${opts.widthMm === 58 ? 52 : 74}mm; margin: 0 auto; }
  h1 { font-size: 12px; margin: 0 0 2mm; }
  .muted { opacity: .75; }
  table { width: 100%; border-collapse: collapse; margin: 1mm 0; }
  td { padding: .6mm 0; vertical-align: top; }
  .num { text-align: right; white-space: nowrap; }
  .total { border-top: 1px dashed #000; font-weight: 700; }
  .inv-img { width: 100%; height: auto; display: block; margin-bottom: 1mm; }
  hr { border: 0; border-top: 1px dashed #000; margin: 1.4mm 0; }
  @media print { .no-print { display: none; } }
</style></head><body><div class="wrap">
<h1>${escapeHtml(opts.store ?? opts.draft.store)}</h1>
<div class="muted">${escapeHtml(opts.draft.reference)}</div>
<div class="muted">${escapeHtml(opts.draft.clientName)} · ${escapeHtml(opts.draft.issuedAt)}</div>
<div class="muted">Status: ${STATUS_LABEL[opts.draft.status]}</div>
<hr />${img}
<table>${rows}<tr class="total"><td>Total</td><td class="num">Rp${opts.draft.amount.toLocaleString('id-ID')}</td></tr></table>
<hr /><div class="muted">Nominal ilustrasi, bukan harga final.<br/>Terima kasih.</div>
<div class="no-print" style="margin-top:3mm"><button onclick="window.print()">Cetak</button></div>
</div></body></html>`)
  win.document.close()
  win.focus()
  return true
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)
}

/* ------------------------------ Upload cover ------------------------------ */

/** Unggah gambar ke bucket `sapahukum-media`; fallback data URL lokal. */
export async function uploadMedia(file: File, folder: string) {
  const { supabase } = await import('./supabase')
  if (!supabase) {
    return { ok: true as const, url: await fileToDataUrl(file), note: 'Data URL lokal (tanpa Supabase).' }
  }
  const path = `${folder}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`
  const { error } = await supabase.storage.from('sapahukum-media').upload(path, file, { upsert: false })
  if (error) {
    return { ok: true as const, url: await fileToDataUrl(file), note: `Upload gagal (${error.message}); memakai data URL lokal.` }
  }
  const { data } = supabase.storage.from('sapahukum-media').getPublicUrl(path)
  return { ok: true as const, url: data.publicUrl, note: 'Gambar tersimpan di sapahukum-media.' }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.readAsDataURL(file)
  })
}
