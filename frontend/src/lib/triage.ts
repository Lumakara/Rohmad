import type { LucideIcon } from 'lucide-react'
import {
  Building2,
  FileText,
  Landmark,
  Scale,
  ScrollText,
  ShieldAlert,
} from 'lucide-react'
import { services } from '../data/services'

/** Label singkat kategori layanan untuk navigasi cepat & filter. */
export const categoryShort: Record<string, string> = {
  hukum: 'Hukum',
  perdata: 'Perdata',
  pidana: 'Pidana',
  bisnis: 'Bisnis',
  properti: 'Properti',
  administrasi: 'Administrasi',
}

export const categoryIcon: Record<string, LucideIcon> = {
  hukum: Scale,
  perdata: ScrollText,
  pidana: ShieldAlert,
  bisnis: Building2,
  properti: Landmark,
  administrasi: FileText,
}

export const urgencyOptions = [
  { id: 'segera', label: 'Segera (24 jam)' },
  { id: 'minggu-ini', label: 'Minggu ini' },
  { id: 'rencana', label: 'Masih merencanakan' },
]

/** Tujuan navigasi aksi cepat: layanan pertama pada kategori terpilih. */
export const urgencyTarget = (categoryId: string, urgency: string) => {
  if (!categoryId) return '/layanan'
  const match = services.find((s) => s.categoryId === categoryId)
  return match
    ? `/layanan/${match.slug}?urgensi=${urgency}`
    : `/layanan?kategori=${categoryId}`
}
