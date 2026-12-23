/**
 * Tema Light / Dark / System. Default Light (Editorial Cream).
 * Disimpan di localStorage, diterapkan lewat `data-theme` pada <html>.
 */

export type ThemeMode = 'light' | 'dark' | 'system'

const KEY = 'sapahukum:theme'

export function readTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === 'dark' || raw === 'light' || raw === 'system') return raw
  } catch {
    /* mode privat */
  }
  return 'light'
}

export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return mode
}

export function applyTheme(mode: ThemeMode): void {
  const resolved = resolveTheme(mode)
  document.documentElement.setAttribute('data-theme', resolved)
  document.documentElement.style.colorScheme = resolved
}

export function saveTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(KEY, mode)
  } catch {
    /* mode privat */
  }
  applyTheme(mode)
}

/** Ikuti perubahan tema sistem selama mode = system. */
export function watchSystemTheme(onChange: () => void): () => void {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

/** Terapkan tema tersimpan sedini mungkin (sebelum React mount). */
export function initTheme(): ThemeMode {
  const mode = readTheme()
  applyTheme(mode)
  return mode
}
