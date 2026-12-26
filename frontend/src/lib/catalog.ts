/**
 * Katalog publik: layanan dari API Laravel (/api/services).
 *
 * Fallback seed lokal bila VITE_API_URL kosong (dev offline).
 * Cache di level modul: satu fetch per sesi, dipakai bersama semua halaman.
 */
import { useEffect, useState } from 'react'
import type { Service } from '../data/types'
import { apiServices, isApiConfigured } from './api'
import { services as seedServices } from '../data/services'

/* Service dari backend (camelCase JSON) → Service tipe frontend. */
const toService = (r: {
  slug: string
  title: string
  category: string
  description: string | null
  priceFrom: string | null
  popular: boolean
}): Service => ({
  slug: r.slug,
  title: r.title,
  categoryId: r.category,
  tagline: r.description ?? '',
  summary: r.description ?? '',
  commonSituations: [],
  scope: [],
  steps: [],
  preparation: [],
  priceFrom: r.priceFrom ? Number(r.priceFrom) : null,
  keywords: [],
  popular: r.popular,
})

/* ponytail: tanpa backend, pakai seed lokal supaya dev offline tetap jalan. */
const fallback = !isApiConfigured()

let servicesCache: Promise<Service[]> | null = null

export const loadServices = (): Promise<Service[]> => {
  if (fallback) return Promise.resolve(seedServices)
  servicesCache ??= apiServices().then((r) =>
    r.ok ? r.data.data.map(toService) : Promise.reject(new Error(r.error)),
  )
  return servicesCache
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
