import type { Testimonial, DemoMetric } from './types'

/**
 * SEMUA entri di sini adalah simulasi.
 * docs/14-MOCK-DATA.md: jangan menyajikan testimoni fiktif sebagai testimoni asli.
 * Label simulasi wajib tampil di setiap tempat data ini dirender.
 */
export const testimonials: Testimonial[] = [
  {
    id: 'tst-01',
    authorLabel: 'Klien Demo A',
    context: 'Konsultasi hukum umum',
    quote:
      'Penjelasannya sederhana dan tidak membuat saya merasa bodoh karena tidak paham istilah hukum. Saya jadi tahu langkah berikutnya.',
    isSimulation: true,
  },
  {
    id: 'tst-02',
    authorLabel: 'Klien Demo B',
    context: 'Telaah kontrak bisnis',
    quote:
      'Catatan risikonya jelas dan bisa langsung dipakai saat negosiasi dengan mitra. Waktu telaahnya juga masuk akal.',
    isSimulation: true,
  },
  {
    id: 'tst-03',
    authorLabel: 'Klien Demo C',
    context: 'Pendampingan sengketa',
    quote:
      'Yang paling membantu adalah portalnya. Saya tidak perlu terus bertanya karena status dan jadwalnya terlihat.',
    isSimulation: true,
  },
]

export const publicStats: DemoMetric[] = [
  {
    label: 'Konsultasi awal diterima',
    value: '1.240',
    delta: 'Simulasi',
    hint: 'Angka ilustrasi untuk prototype, bukan data operasional.',
  },
  {
    label: 'Bidang layanan',
    value: '6',
    delta: 'Simulasi',
    hint: 'Kategori layanan pada katalog prototype.',
  },
  {
    label: 'Rata-rata respons awal',
    value: '< 1 hari kerja',
    delta: 'Simulasi',
    hint: 'Target internal yang ditampilkan sebagai ilustrasi.',
  },
  {
    label: 'Kepuasan klien',
    value: '4,8 / 5',
    delta: 'Simulasi',
    hint: 'Data simulasi; bukan hasil survei nyata.',
  },
]
