// Konfigurasi domain kanonikal. Diubah via env VITE_SITE_URL saat deploy
// ke domain produksi final (mis. https://rohmad.web.id).
export const SITE_URL = (import.meta.env.VITE_SITE_URL ?? 'https://masgib.rohmad.my.id').replace(/\/$/, '')
export const BRAND = 'Rohmad'
export const SITE_NAME = 'Rohmad — Kantor Hukum'
