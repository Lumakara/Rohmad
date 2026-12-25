/**
 * Route dashboard internal — slug dan section key acak supaya tidak bisa
 * ditebak. Rotasi dengan mengubah ADMIN_BASE + SECTION_KEY lalu deploy ulang.
 * Ini obfuscation, bukan kontrol akses: otorisasi tetap wajib di server.
 */
export const ADMIN_BASE = '/p7Qk2vX9aF'

export const SECTION_KEY = {
  dashboard: 'x7k2q',
  permintaan: 'm4n8t',
  klien: 'k1e9s',
  perkara: 'p3r7a',
  penugasan: 't2g6n',
  jadwal: 'j5d8w',
  pembayaran: 'b6y3r',
  konten: 'c9n4t',
  tim: 't7m1u',
  monitoring: 'o8n5m',
  pengaturan: 'g4n2r',
} as const

export type SectionSlug = keyof typeof SECTION_KEY

/** Path modul: `${ADMIN_BASE}?s=<key>`. Dashboard = root tanpa query. */
export const adminPath = (slug: SectionSlug): string =>
  slug === 'dashboard' ? ADMIN_BASE : `${ADMIN_BASE}?s=${SECTION_KEY[slug]}`

/** key → slug, untuk membaca ?s= dari URL. */
export const slugFromKey = (key: string | null): SectionSlug | null =>
  (Object.entries(SECTION_KEY).find(([, v]) => v === key)?.[0] as SectionSlug | undefined) ?? null
