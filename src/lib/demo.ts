/**
 * Semua nama, nomor perkara, kontak, alamat, jadwal, pembayaran, testimoni, dan
 * statistik pada prototype ini fiktif. Jangan pernah menampilkan data pribadi
 * atau perkara nyata (docs/16-SECURITY-PRIVACY.md).
 */

import { useEffect, useState } from 'react'

const STORAGE_KEY = 'sapahukum:demo-mode'

/**
 * Wilayah demo aktif? Prototype tanpa backend selalu demo; nilai bisa
 * di-override lewat localStorage untuk pengujian.
 */
export async function checkDemoMode(): Promise<{ active: boolean; reason: string }> {
  let override: string | null = null
  try {
    override = localStorage.getItem(STORAGE_KEY)
  } catch {
    /* mode privat */
  }
  if (override === 'off') return { active: false, reason: 'Dimatikan manual untuk pengujian.' }
  return { active: true, reason: 'Prototype dengan data contoh lokal.' }
}

/** Hook baca-saja: status demo sekali muat, tanpa efek samping. */
export function useDemoMode(): { active: boolean; reason: string } | null {
  const [state, setState] = useState<{ active: boolean; reason: string } | null>(null)
  useEffect(() => {
    let alive = true
    void checkDemoMode().then((value) => {
      if (alive) setState(value)
    })
    return () => {
      alive = false
    }
  }, [])
  return state
}
