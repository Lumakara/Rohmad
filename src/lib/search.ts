import type { Service } from '../data/types'
import { serviceCategories } from '../data/services'

/**
 * Pencarian berbasis bahasa sehari-hari (docs/02-PRD.md §3).
 * Istilah hukum maupun keluhan awam sama-sama dicocokkan:
 * judul, ringkasan, keyword layanan, dan keyword kategori.
 */
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const categoryKeywords = new Map<string, string[]>(
  serviceCategories.map((c) => [c.id, c.keywords.map(normalize)]),
)

/** Skor kecocokan sederhana: makin banyak token cocok, makin tinggi. */
const scoreOf = (service: Service, tokens: string[]) => {
  if (tokens.length === 0) return 0
  const haystack = normalize(
    [
      service.title,
      service.tagline,
      service.summary,
      ...service.keywords,
      ...(categoryKeywords.get(service.categoryId) ?? []),
    ].join(' '),
  )
  let score = 0
  for (const token of tokens) {
    if (token.length < 2) continue
    if (haystack.includes(token)) score += 2
    if (normalize(service.title).includes(token)) score += 3
  }
  return score
}

export const searchServices = (
  query: string,
  categoryId: string | null | undefined,
  pool: Service[],
): Service[] => {
  const tokens = normalize(query).split(' ').filter(Boolean)
  const scoped = categoryId ? pool.filter((s) => s.categoryId === categoryId) : pool

  if (tokens.length === 0) return scoped

  return scoped
    .map((service) => ({ service, score: scoreOf(service, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.service.title.localeCompare(b.service.title))
    .map((entry) => entry.service)
}

/** Saran istilah sehari-hari untuk placeholder & chip pencarian. */
export const searchSuggestions = [
  'perceraian',
  'hak asuh anak',
  'warisan',
  'utang belum dibayar',
  'somasi',
  'sengketa tanah',
  'telaah kontrak',
  'didenda perusahaan',
]
