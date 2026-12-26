/**
 * Data klien demo untuk halaman publik & panel admin.
 * Semua nilai fiktif (AGENTS.md aturan 5) dan hanya data contoh.
 */

export type TicketCategory = 'Hukum' | 'Perdata' | 'Pidana' | 'Bisnis' | 'Properti' | 'Administrasi'
export type TicketStatus = 'Menunggu' | 'Diproses' | 'Review' | 'Selesai'
export type TicketPriority = 'Tinggi' | 'Sedang' | 'Rendah'

export interface DemoTicket {
  id: string
  /** Format SH-XXXX */
  customerCode: string
  clientName: string
  category: TicketCategory
  status: TicketStatus
  priority: TicketPriority
  assignedTo: string | null
  notes: string
  createdAt: string
  updatedAt: string
}

export const ticketCategories: TicketCategory[] = [
  'Hukum',
  'Perdata',
  'Pidana',
  'Bisnis',
  'Properti',
  'Administrasi',
]

export const ticketStatuses: TicketStatus[] = ['Menunggu', 'Diproses', 'Review', 'Selesai']
export const ticketPriorities: TicketPriority[] = ['Tinggi', 'Sedang', 'Rendah']

export const demoTickets: DemoTicket[] = [
  {
    id: 'tkt-001',
    customerCode: 'SH-1001',
    clientName: 'Klien Demo A',
    category: 'Hukum',
    status: 'Diproses',
    priority: 'Tinggi',
    assignedTo: 'Advokat Demo 1',
    notes: 'Ringkasan kebutuhan: pemetaan kronologi perceraian.',
    createdAt: '2026-12-14T09:10:00',
    updatedAt: '2026-12-16T10:00:00',
  },
  {
    id: 'tkt-002',
    customerCode: 'SH-1002',
    clientName: 'Klien Demo B',
    category: 'Perdata',
    status: 'Menunggu',
    priority: 'Sedang',
    assignedTo: null,
    notes: 'Sengketa utang piutang usaha, dokumen belum lengkap.',
    createdAt: '2026-12-15T13:25:00',
    updatedAt: '2026-12-15T13:25:00',
  },
  {
    id: 'tkt-003',
    customerCode: 'SH-1003',
    clientName: 'Klien Demo C',
    category: 'Bisnis',
    status: 'Selesai',
    priority: 'Rendah',
    assignedTo: 'Advokat Mitra Demo',
    notes: 'Telaah kontrak distribusi selesai, hasil dikirim melalui portal.',
    createdAt: '2026-12-02T08:40:00',
    updatedAt: '2026-12-12T16:05:00',
  },
  {
    id: 'tkt-004',
    customerCode: 'SH-1004',
    clientName: 'Pemohon Demo 4',
    category: 'Properti',
    status: 'Menunggu',
    priority: 'Tinggi',
    assignedTo: null,
    notes: 'Batas tanah bergeser, perlu penjelasan langkah awal.',
    createdAt: '2026-12-16T11:00:00',
    updatedAt: '2026-12-16T11:00:00',
  },
  {
    id: 'tkt-005',
    customerCode: 'SH-1005',
    clientName: 'Pemohon Demo 5',
    category: 'Pidana',
    status: 'Diproses',
    priority: 'Sedang',
    assignedTo: 'Advokat Demo 3',
    notes: 'Panggilan pemeriksaan sebagai saksi, pendampingan awal.',
    createdAt: '2026-12-10T15:30:00',
    updatedAt: '2026-12-17T09:20:00',
  },
  {
    id: 'tkt-006',
    customerCode: 'SH-1006',
    clientName: 'Klien Demo D',
    category: 'Administrasi',
    status: 'Selesai',
    priority: 'Rendah',
    assignedTo: 'Staf Demo 1',
    notes: 'Somasi pertama terkirim, bukti pengiriman tercatat.',
    createdAt: '2026-11-28T10:15:00',
    updatedAt: '2026-12-05T14:40:00',
  },
]

/** Kode pelanggan contoh → referensi perkara demo (dipakai halaman Cek Status). */
export const customerCodeToMatterRef: Record<string, string> = {
  'SH-0001': 'DEMO-RHM-001',
  'SH-0002': 'DEMO-RHM-002',
  'SH-0003': 'DEMO-RHM-003',
  'SH-0004': 'DEMO-RHM-004',
  'SH-0005': 'DEMO-RHM-005',
}

/** Config AI publik: tidak pernah berisi API key. Key hanya ada di server. */
export interface PublicAiConfig {
  primaryProvider: string
  fallbackProvider: string
  isActive: boolean
  timeoutMs: number
  /** true bila VITE_SUPABASE_URL tersedia sehingga proxy bisa dipanggil. */
  proxyReady: boolean
}

export const publicAiDefaults: PublicAiConfig = {
  primaryProvider: 'Gemini Chat (Neoxr)',
  fallbackProvider: 'Chat GPT-3 (Neoxr)',
  isActive: true,
  timeoutMs: 20000,
  proxyReady: false,
}
