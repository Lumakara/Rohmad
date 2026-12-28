// supabase/functions/_shared/cors.ts
//
// CORS ketat: hanya origin resmi + dev lokal yang eksplisit. Origin lain
// mendapat 403 sebelum body dibaca, jadi kuota dan API key tidak bisa dipakai
// dari domain orang lain.

export const ALLOWED_ORIGINS = [
  'https://masgib.rohmad.my.id',
  'https://www.masgib.rohmad.my.id',
  // Vercel: produksi + preview (pola tetap, bukan wildcard domain liar).
  'https://rohmad.vercel.app',
  // Dev lokal eksplisit.
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:1234',
  'http://127.0.0.1:1234',
  // Tunnel dev (cloudflared/ngrok) — hanya bila memang dipakai untuk pratinjau.
  'https://rohmad.trycloudflare.com',
]

export const corsHeaders = (origin: string | null) => {
  const allowed = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-idempotency-key',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

export const isOriginAllowed = (origin: string | null) =>
  Boolean(origin && ALLOWED_ORIGINS.includes(origin))

export const jsonResponse = (
  body: unknown,
  status: number,
  origin: string | null,
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  })

/** 403 untuk origin yang tidak diizinkan, atau preflight yang sah. */
export const handlePreflightOrReject = (req: Request): Response | null => {
  const origin = req.headers.get('origin')
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: isOriginAllowed(origin) ? 204 : 403, headers: corsHeaders(origin) })
  }
  if (!isOriginAllowed(origin)) {
    return jsonResponse({ error: 'Origin tidak diizinkan' }, 403, origin)
  }
  return null
}
