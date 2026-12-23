import type { LucideIconName } from './icons'
import type { RoleId } from '../data/types'

/**
 * Menu internal per role — HANYA simulasi tampilan.
 * docs/08-ROLE-PERMISSIONS.md: pada produksi, izin wajib ditegakkan di server.
 * Menyembunyikan menu bukan kontrol keamanan.
 */
export interface AdminNavItem {
  to: string
  label: string
  /** nama ikon lucide-react */
  icon: LucideIconName
  roles: RoleId[]
}

export interface AdminNavGroup {
  label: string
  items: AdminNavItem[]
}

const all: RoleId[] = ['super-admin', 'admin-layanan', 'advokat', 'staf-admin']

export const adminNavGroups: AdminNavGroup[] = [
  {
    label: 'Ringkasan',
    items: [{ to: '/admin/monitoring', label: 'Dashboard', icon: 'LayoutDashboard', roles: all }],
  },
  {
    label: 'Pelayanan',
    items: [
      {
        to: '/admin/permintaan',
        label: 'Permintaan Konsultasi',
        icon: 'Inbox',
        roles: ['super-admin', 'admin-layanan', 'advokat', 'staf-admin'],
      },
      {
        to: '/admin/klien',
        label: 'Klien',
        icon: 'Users',
        roles: ['super-admin', 'admin-layanan', 'advokat', 'staf-admin'],
      },
      {
        to: '/admin/perkara',
        label: 'Perkara & Layanan',
        icon: 'Briefcase',
        roles: all,
      },
      {
        to: '/admin/penugasan',
        label: 'Penugasan Advokat',
        icon: 'ArrowRightLeft',
        roles: ['super-admin', 'admin-layanan'],
      },
    ],
  },
  {
    label: 'Operasional',
    items: [
      { to: '/admin/jadwal', label: 'Jadwal', icon: 'CalendarDays', roles: all },
      {
        to: '/admin/pembayaran',
        label: 'Pembayaran Manual',
        icon: 'CreditCard',
        roles: ['super-admin', 'admin-layanan', 'staf-admin', 'advokat'],
      },
    ],
  },
  {
    label: 'Pengelolaan',
    items: [
      {
        to: '/admin/konten',
        label: 'Konten Publik',
        icon: 'Newspaper',
        roles: ['super-admin', 'admin-layanan', 'advokat'],
      },
      { to: '/admin/tim', label: 'Tim & Pengguna', icon: 'UsersRound', roles: ['super-admin'] },
      {
        to: '/admin/monitoring',
        label: 'Monitoring',
        icon: 'Activity',
        roles: ['super-admin', 'admin-layanan'],
      },
      { to: '/admin/pengaturan', label: 'Pengaturan', icon: 'Settings', roles: ['super-admin'] },
    ],
  },
]

export const navGroupsForRole = (role: RoleId) =>
  adminNavGroups
    .map((group) => ({ ...group, items: group.items.filter((i) => i.roles.includes(role)) }))
    .filter((group) => group.items.length > 0)

/** Modul yang boleh ditulis (bukan hanya dilihat) per role. */
const writeMatrix: Record<RoleId, string[]> = {
  'super-admin': ['permintaan', 'klien', 'perkara', 'penugasan', 'jadwal', 'pembayaran', 'konten', 'tim', 'pengaturan'],
  'admin-layanan': ['permintaan', 'klien', 'perkara', 'penugasan', 'jadwal', 'pembayaran', 'konten'],
  advokat: ['perkara', 'jadwal'],
  'staf-admin': ['jadwal', 'pembayaran'],
}

export const canWrite = (role: RoleId, module: string) =>
  writeMatrix[role].includes(module)

/** Advokat + staf tidak boleh melihat catatan strategi internal. */
export const canReadInternalNotes = (role: RoleId) =>
  role === 'super-admin' || role === 'admin-layanan' || role === 'advokat'
