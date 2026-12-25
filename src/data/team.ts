import type { Advocate, StaffMember, TeamMemberRole } from './types'
import { adminPath } from '../lib/adminRoutes'

/**
 * PLACEHOLDER — tidak ada nama advokat asli.
 * docs/03-PRODUCT-DECISIONS.md: identitas & data tim belum diserahkan.
 * Ganti seluruh entri ini setelah pemilik produk memberikan profil resmi
 * (lihat docs/19-OPEN-QUESTIONS.md poin 3).
 */
export const advocates: Advocate[] = [
  {
    id: 'adv-01',
    displayName: 'Advokat Demo 1',
    initials: 'AD',
    focus: 'Hukum & waris',
    bio: 'Placeholder profil. Ringkasan pengalaman, pendidikan, dan bidang praktik diisi setelah data resmi diberikan.',
    isPlaceholder: true,
    availability: 'tersedia',
    activeMatters: 3,
  },
  {
    id: 'adv-02',
    displayName: 'Advokat Demo 2',
    initials: 'AD',
    focus: 'Perdata & sengketa kontrak',
    bio: 'Placeholder profil. Ringkasan pengalaman, pendidikan, dan bidang praktik diisi setelah data resmi diberikan.',
    isPlaceholder: true,
    availability: 'tersedia',
    activeMatters: 4,
  },
  {
    id: 'adv-03',
    displayName: 'Advokat Demo 3',
    initials: 'AD',
    focus: 'Pidana & bantuan hukum',
    bio: 'Placeholder profil. Ringkasan pengalaman, pendidikan, dan bidang praktik diisi setelah data resmi diberikan.',
    isPlaceholder: true,
    availability: 'penuh',
    activeMatters: 6,
  },
  {
    id: 'adv-04',
    displayName: 'Advokat Mitra Demo',
    initials: 'AM',
    focus: 'Bisnis & legalitas perusahaan',
    bio: 'Placeholder profil advokat mitra. Ketersediaan dan kompetensi wajib dikonfirmasi admin sebelum dipublikasikan.',
    isPlaceholder: true,
    availability: 'tersedia',
    activeMatters: 2,
  },
]

export const staffMembers: StaffMember[] = [
  { id: 'stf-01', displayName: 'Staf Demo 1', initials: 'SD', role: 'Admin Pelayanan' },
  { id: 'stf-02', displayName: 'Staf Demo 2', initials: 'SD', role: 'Staf Administrasi' },
]

export const demoRoles: TeamMemberRole[] = [
  {
    id: 'super-admin',
    label: 'Super Admin',
    description: 'Mengelola konfigurasi dan akses seluruh modul.',
    landingPath: adminPath('dashboard'),
  },
  {
    id: 'admin-layanan',
    label: 'Admin Pelayanan',
    description: 'Menangani konsultasi, klien, alur layanan, dan penugasan advokat.',
    landingPath: adminPath('permintaan'),
  },
  {
    id: 'advokat',
    label: 'Advokat',
    description: 'Menangani perkara yang ditugaskan dan memperbarui progres klien.',
    landingPath: adminPath('perkara'),
  },
  {
    id: 'staf-admin',
    label: 'Staf Administrasi',
    description: 'Mengelola jadwal, administrasi, dan pembayaran manual.',
    landingPath: adminPath('jadwal'),
  },
]

export const advocateById = (id: string | null) =>
  id ? advocates.find((a) => a.id === id) : undefined
