/**
 * Validasi form prototype (client-side saja).
 * Tidak ada pengiriman data ke mana pun — docs/16-SECURITY-PRIVACY.md.
 */
export type Errors = Record<string, string>

export const isBlank = (value: string) => value.trim().length === 0

export const minLen = (value: string, n: number) => value.trim().length >= n

export const maxLen = (value: string, n: number) => value.trim().length <= n

export const looksLikeContactLabel = (value: string) => {
  const v = value.trim()
  if (v.length < 6) return false
  // nomor telepon/HP atau email — hanya untuk memberi peringatan placeholder
  return /^[+\d][\d\s()-]{6,}$/.test(v) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
}

export const hasSensitiveHint = (value: string) => {
  const v = value.toLowerCase()
  const needles = [
    'nik',
    'nomor rekening',
    'no rek',
    'password',
    'kata sandi',
    'otp',
    'kode otp',
    'paspor',
    'npwp',
  ]
  return needles.some((needle) => v.includes(needle))
}

/** Referensi demo deterministik untuk konfirmasi simulasi. */
export const demoReference = (prefix: string, seed: number) =>
  `${prefix}-${String(seed).padStart(3, '0')}`
