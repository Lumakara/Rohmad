// supabase/functions/invoice-proxy/index.ts  (Deno Edge Function)
//
// Deploy:  supabase functions deploy invoice-proxy
// Secret:  supabase secrets set NEOXR_API_KEY=...
//
// Tujuan: satu-satunya tempat API key Neoxr untuk Invoice Maker. Browser
// hanya mengirim data invoice; key tidak pernah masuk bundle frontend.
// Respons diteruskan apa adanya (JSON) agar UI bisa mengekstrak URL gambar.

const NEOXR_INVOICE = 'https://api.neoxr.eu/api/invoice-maker'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })

interface Body {
  store?: unknown
  invoice?: unknown
  date?: unknown
  status?: unknown
  image?: unknown
  items?: unknown
  total?: unknown
}

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '')

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung' }, 405)

  const apiKey = Deno.env.get('NEOXR_API_KEY') ?? ''
  if (!apiKey) return json({ error: 'NEOXR_API_KEY belum diatur di server.' }, 503)

  let body: Body
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Body bukan JSON' }, 400)
  }

  const items = Array.isArray(body.items)
    ? body.items
        .slice(0, 20)
        .map((i: { label?: unknown; qty?: unknown; price?: unknown }) => ({
          label: str(i?.label, 80),
          qty: Math.max(1, Math.min(99, Number(i?.qty) || 1)),
          price: Math.max(0, Number(i?.price) || 0),
        }))
    : []
  const itemsText = items.map((i) => `${i.label} x${i.qty} = ${i.price * i.qty}`).join('; ')

  const params = new URLSearchParams({
    store: str(body.store, 120) || 'SapaHukum',
    invoice: str(body.invoice, 80),
    date: str(body.date, 40),
    status: str(body.status, 20),
    image: str(body.image, 500),
    items: itemsText,
    total: String(Math.max(0, Number(body.total) || 0)),
    apikey: apiKey,
  })

  try {
    const res = await fetch(`${NEOXR_INVOICE}?${params.toString()}`, {
      signal: AbortSignal.timeout(20_000),
      headers: { accept: 'application/json' },
    })
    const text = await res.text()
    return new Response(text, {
      status: res.status,
      headers: { ...cors, 'Content-Type': res.headers.get('content-type') ?? 'application/json' },
    })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Gagal menghubungi Neoxr' }, 502)
  }
})
