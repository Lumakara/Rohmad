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

const SITE = 'https://masgib.rohmad.my.id'
const BRAND = 'Rohmad'

export type SeoInput = {
  title?: string
  description?: string
  path?: string
  image?: string
  type?: 'website' | 'article'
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
  document.head.querySelectorAll('script[data-seo-jsonld]').forEach((n) => n.remove())
  if (!data) return
  const arr = Array.isArray(data) ? data : [data]
  for (const item of arr) {
    const s = document.createElement('script')
    s.type = 'application/ld+json'
    s.setAttribute('data-seo-jsonld', '1')
    s.textContent = JSON.stringify(item)
    document.head.appendChild(s)
  }
}

export function Seo({ title, description, path = '/', image, type = 'website', jsonLd }: SeoInput) {
  useEffect(() => {
    const fullTitle = title ? `${title} — ${BRAND}` : `${BRAND} — Layanan Hukum yang Jelas dan Terarah`
    const desc =
      description ??
      'Rohmad — kantor hukum yang menghubungkan calon klien dengan layanan hukum yang jelas, terarah, dan transparan.'
    const url = `${SITE}${path.startsWith('/') ? path : `/${path}`}`
    document.title = fullTitle
    upsertMeta('description', desc)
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
    upsertLink('canonical', url)
    setJsonLd(jsonLd)
  }, [title, description, path, image, type, jsonLd])
  return null
}

export const ORGANIZATION_LD = {
  '@context': 'https://schema.org',
  '@type': 'LegalService',
  name: 'Rohmad — Kantor Hukum',
  alternateName: 'Rohmad',
  url: `${SITE}/`,
  legalName: 'Rohmad — Kantor Hukum',
  description:
    'Kantor hukum yang menghubungkan calon klien dengan layanan hukum yang jelas, terarah, dan transparan.',
  areaServed: 'ID',
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+62-858-1379-6900',
    email: 'humanbyy19@gmail.com',
    contactType: 'customer service',
    areaServed: 'ID',
    availableLanguage: 'Indonesian',
  },
  sameAs: [
    'https://instagram.com/rohmad.law',
    'https://www.tiktok.com/@rohmad.law',
    'https://www.linkedin.com/company/rohmad-law',
  ],
}

/**
 * Catatan: telepon & email diambil dari data kontak situs (`pages/public/Contact.tsx`).
 * `sameAs` belum terverifikasi — ganti setelah pemilik konfirmasi akun resmi.
 */

export const siteUrl = SITE
