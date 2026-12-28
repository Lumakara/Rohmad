/**
 * Live progres publik: tarik ringkasan perkara dari backend Laravel dan
 * segarkan berkala (polling). Tanpa autentikasi — endpoint /api/public/matters
 * hanya mengembalikan field non-sensitif.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiFetch, isApiConfigured } from './api'
import type { MatterStatus } from '../data/types'

export interface LiveMatter {
  reference: string
  status: MatterStatus
  progressPercent: number
  nextStep: string
  lastUpdate: string | null
}

interface PublicMattersResponse {
  data: LiveMatter[]
  total: number
  generatedAt: string
}

export type LiveState = 'loading' | 'live' | 'offline'

const POLL_MS = 15000

export function useLiveMatters(pollMs = POLL_MS) {
  const [rows, setRows] = useState<LiveMatter[]>([])
  const [state, setState] = useState<LiveState>('loading')
  const [lastError, setLastError] = useState<string | null>(null)
  const [syncedAt, setSyncedAt] = useState<string | null>(null)
  const mounted = useRef(true)

  const load = useCallback(async () => {
    if (!isApiConfigured()) {
      if (mounted.current) {
        setState('offline')
        setLastError('Backend API belum dikonfigurasi (VITE_API_URL kosong).')
      }
      return
    }
    const res = await apiFetch<PublicMattersResponse>('/public/matters')
    if (!mounted.current) return
    if (res.ok) {
      const payload = res.data as unknown as PublicMattersResponse | null
      setRows(Array.isArray(payload?.data) ? payload.data : [])
      setState('live')
      setLastError(null)
      setSyncedAt(new Date().toISOString())
    } else {
      setState('offline')
      setLastError(res.error)
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    /* Defer ke macrotask: hindari setState sinkron di body effect. */
    const first = window.setTimeout(() => void load(), 0)
    const timer = window.setInterval(() => void load(), pollMs)
    return () => {
      mounted.current = false
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [load, pollMs])

  return { rows, state, lastError, syncedAt, refresh: load }
}
