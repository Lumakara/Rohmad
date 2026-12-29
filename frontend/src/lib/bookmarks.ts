/**
 * Artikel tersimpan (bookmark) — state memori modul bersama untuk
 * halaman Daftar Artikel dan Detail Artikel.
 * Tidak ada persistensi browser; bookmark reset per sesi tab.
 */

let saved: string[] = []
const listeners = new Set<() => void>()

export const getSaved = (): string[] => saved

export const isSaved = (slug: string): boolean => saved.includes(slug)

export function toggleSaved(slug: string): string[] {
  saved = saved.includes(slug) ? saved.filter((s) => s !== slug) : [...saved, slug]
  for (const fn of listeners) fn()
  return saved
}

export const subscribeSaved = (fn: () => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
