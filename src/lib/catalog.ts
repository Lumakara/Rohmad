/**
 * Katalog publik dari Supabase (services + articles).
 *
 * Cache di level modul: satu fetch per sesi, dipakai bersama semua halaman.
 * `serviceCategories` tetap statis — skema `services` hanya menyimpan
 * `category_id`, tidak ada tabel kategori. Ubah di src/data/services.ts.
 */
import { useEffect, useState } from 'react'
import type { Article, Service } from '../data/types'
import { fetchPublishedArticles, fetchPublishedServices, isSupabaseConfigured } from './supabase'
import { services as seedServices } from '../data/services'
import { articles as seedArticles } from '../data/articles'

/* Baris mentah PostgREST (snake_case). */
type ServiceRow = {
  slug: string
  title: string
  category_id: string
  tagline: string | null
  summary: string | null
  common_situations: string[] | null
  scope: string[] | null
  steps: Service['steps'] | null
  preparation: string[] | null
  price_from: number | null
  keywords: string[] | null
  popular: boolean
}

type ArticleRow = {
  slug: string
  title: string
  category: string
  excerpt: string | null
  body: Article['body'] | null
  author_name: string | null
  published_at: string | null
  reading_minutes: number | null
  keywords: string[] | null
}

const toService = (r: ServiceRow): Service => ({
  slug: r.slug,
  title: r.title,
  categoryId: r.category_id,
  tagline: r.tagline ?? '',
  summary: r.summary ?? '',
  commonSituations: r.common_situations ?? [],
  scope: r.scope ?? [],
  steps: r.steps ?? [],
  preparation: r.preparation ?? [],
  priceFrom: r.price_from,
  keywords: r.keywords ?? [],
  popular: r.popular,
})

const toArticle = (r: ArticleRow): Article => ({
  slug: r.slug,
  title: r.title,
  category: r.category,
  excerpt: r.excerpt ?? '',
  body: r.body ?? [],
  authorName: r.author_name ?? '',
  publishedAt: r.published_at ?? '',
  readingMinutes: r.reading_minutes ?? 3,
  keywords: r.keywords ?? [],
})

/* ponytail: tanpa Supabase, pakai seed lokal supaya dev offline tetap jalan. */
const fallback = !isSupabaseConfigured

let servicesCache: Promise<Service[]> | null = null
let articlesCache: Promise<Article[]> | null = null

export const loadServices = (): Promise<Service[]> => {
  if (fallback) return Promise.resolve(seedServices)
  servicesCache ??= fetchPublishedServices().then((rows) => (rows as ServiceRow[]).map(toService))
  return servicesCache
}

export const loadArticles = (): Promise<Article[]> => {
  if (fallback) return Promise.resolve(seedArticles)
  articlesCache ??= fetchPublishedArticles().then((rows) => (rows as ArticleRow[]).map(toArticle))
  return articlesCache
}

type Loadable<T> = { data: T[]; loading: boolean; error: string | null }

function useLoadable<T>(load: () => Promise<T[]>): Loadable<T> {
  const [state, setState] = useState<Loadable<T>>({ data: [], loading: true, error: null })

  useEffect(() => {
    let alive = true
    load()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((err: unknown) =>
        alive &&
        setState({ data: [], loading: false, error: err instanceof Error ? err.message : 'Gagal memuat data' }),
      )
    return () => {
      alive = false
    }
  }, [load])

  return state
}

export const useServices = () => useLoadable(loadServices)
export const useArticles = () => useLoadable(loadArticles)
