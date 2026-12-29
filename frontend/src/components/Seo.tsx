/**
 * SEO per-route minimalis tanpa dependensi.
 *
 * SPA murni: mengubah <title>, meta description, canonical, OG/Twitter, dan
 * JSON-LD di klien setelah mount. Crawler modern mengeksekusi JS, tetapi
 * ini tetap lever sisi-klien — bukan pengganti prerender/SSR.
 *
 * ponytail: cukup untuk route publik saat ini. Ganti ke prerender saat
 * butuh HTML mentah yang sudah berisi metadata per URL untuk crawler tanpa JS.
 */
import { useEffect } from 'react'
import { SITE_URL as SITE, BRAND } from '../lib/site'

export type SeoInput = {
  title?: string
  description?: string
  path?: string
  image?: string
  type?: 'website' | 'article'
  noindex?: boolean
  jsonLd?: Record<string, unknown> | Record<string, unknown>[]
}

const upsertMeta = (name: string, content: string, attr: 'name' | 'property' = 'name') => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

const upsertLink = (rel: string, href: string) => {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

const setJsonLd = (data: SeoInput['jsonLd']) => {
  if (data === undefined) return
  document.head.querySelectorAll('script[data-seo-jsonld]').forEach((n) => n.remove())
  const arr = Array.isArray(data) ? data : [data]
  for (const item of arr) {
    const s = document.createElement('script')
    s.type = 'application/ld+json'
    s.setAttribute('data-seo-jsonld', '1')
    s.textContent = JSON.stringify(item)
    document.head.appendChild(s)
  }
}

/** Efek murni ke <head>. Dipanggil dari effect, bukan hook. */
const applySeo = ({
  title,
  description,
  path = '/',
  image,
  type = 'website',
  noindex,
  jsonLd,
}: SeoInput) => {
  const fullTitle = title ? `${title} — ${BRAND}` : `${BRAND} — Layanan Hukum yang Jelas dan Terarah`
  const desc =
    description ??
    'Rohmad — kantor hukum yang menghubungkan calon klien dengan layanan hukum yang jelas, terarah, dan transparan.'
  const url = `${SITE}${path.startsWith('/') ? path : `/${path}`}`
  document.title = fullTitle
  upsertMeta('description', desc)
  upsertMeta('robots', noindex ? 'noindex, nofollow' : 'index, follow')
  upsertMeta('og:title', fullTitle, 'property')
  upsertMeta('og:description', desc, 'property')
  upsertMeta('og:url', url, 'property')
  upsertMeta('og:type', type === 'article' ? 'article' : 'website', 'property')
  upsertMeta('twitter:card', 'summary_large_image')
  upsertMeta('twitter:title', fullTitle)
  upsertMeta('twitter:description', desc)
  if (image) {
    upsertMeta('og:image', image, 'property')
    upsertMeta('twitter:image', image)
  }
  if (noindex) document.head.querySelector('link[rel="canonical"]')?.remove()
  else upsertLink('canonical', url)
  setJsonLd(jsonLd)
}

/* Effect anak jalan sebelum effect induk (PublicLayout). Layout memakai
   <SeoFallback>, jadi penanda ini mencegah layout menimpa title/canonical halaman. */
let claimed = false

export function Seo(props: SeoInput) {
  const { title, description, path, image, type, noindex, jsonLd } = props
  useEffect(() => {
    claimed = true
    applySeo(props)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, path, image, type, noindex, jsonLd])
  return null
}

/** Fallback untuk route publik tanpa <Seo> sendiri (kebijakan, login, 404, dll). */
export function SeoFallback(props: Omit<SeoInput, 'path' | 'jsonLd'>) {
  const { title, description, noindex } = props
  useEffect(() => {
    if (claimed) return
    claimed = true
    applySeo({ ...props, path: window.location.pathname })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, noindex])
  return null
}

/** Reset penanda tiap ganti route — Seo halaman baru akan mengklaim ulang. */
export function resetSeoClaim() {
  claimed = false
}

export const siteUrl = SITE
