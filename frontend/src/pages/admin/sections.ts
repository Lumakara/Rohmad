/**
 * Daftar modul dashboard internal. SATU rute ADMIN_BASE dengan section aktif
 * di query `?s=<key acak>`. Tidak ada lagi pathname /admin/<section> —
 * jadi berapa banyak modul juga tidak bisa ditebak dari URL.
 * ID modul bukan slug URL: slug hanya di ?s=.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { adminPath, type SectionSlug } from '../../lib/adminRoutes'

export interface AdminSection {
  id: SectionSlug
  label: string
  path: string
  Component: LazyExoticComponent<ComponentType>
}

export const adminSections: AdminSection[] = [
  { id: 'dashboard', label: 'Dashboard', path: adminPath('dashboard'), Component: lazy(() => import('./Dashboard')) },
  { id: 'permintaan', label: 'Permintaan Konsultasi', path: adminPath('permintaan'), Component: lazy(() => import('./Consultations')) },
  { id: 'klien', label: 'Klien', path: adminPath('klien'), Component: lazy(() => import('./Clients')) },
  { id: 'perkara', label: 'Perkara & Layanan', path: adminPath('perkara'), Component: lazy(() => import('./Matters')) },
  { id: 'penugasan', label: 'Penugasan Advokat', path: adminPath('penugasan'), Component: lazy(() => import('./Assignments')) },
  { id: 'jadwal', label: 'Jadwal', path: adminPath('jadwal'), Component: lazy(() => import('./Appointments')) },
  { id: 'pembayaran', label: 'Pembayaran Manual', path: adminPath('pembayaran'), Component: lazy(() => import('./Payments')) },
  { id: 'konten', label: 'Konten Publik', path: adminPath('konten'), Component: lazy(() => import('./Content')) },
  { id: 'tim', label: 'Tim & Pengguna', path: adminPath('tim'), Component: lazy(() => import('./Team')) },
  { id: 'monitoring', label: 'Monitoring', path: adminPath('monitoring'), Component: lazy(() => import('./Monitoring')) },
  { id: 'pengaturan', label: 'Pengaturan', path: adminPath('pengaturan'), Component: lazy(() => import('./Settings')) },
]

export const DEFAULT_SECTION: SectionSlug = 'dashboard'

export const sectionById = (slug: SectionSlug | null): AdminSection =>
  adminSections.find((s) => s.id === slug) ?? adminSections[0]
