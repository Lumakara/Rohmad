/**
 * Tipe domain SapaHukum.
 * Catatan: `ClientProgressNote` dan `InternalNote` SENGAJA dideklarasikan
 * sebagai tipe terpisah di file berbeda (lihat src/data/internal-notes.ts).
 * Jangan pernah digabung menjadi satu array lalu disaring di komponen.
 */

export type RoleId = 'super-admin' | 'admin-layanan' | 'advokat' | 'staf-admin'

export type MatterStatus =
  | 'baru'
  | 'menunggu-konfirmasi'
  | 'terjadwal'
  | 'dalam-penanganan'
  | 'menunggu-informasi'
  | 'selesai'
  | 'dibatalkan'

export type ConsultationStatus =
  | 'baru'
  | 'menunggu-konfirmasi'
  | 'terjadwal'
  | 'selesai'
  | 'dibatalkan'

export type DocStatus = 'belum-diunggah' | 'menunggu-verifikasi' | 'terverifikasi' | 'perlu-perbaikan'

export type PaymentStatus = 'belum-dibayar' | 'menunggu-verifikasi' | 'terverifikasi' | 'sebagian'

export interface ServiceCategory {
  id: string
  name: string
  summary: string
  /** istilah sehari-hari yang dipakai pencarian */
  keywords: string[]
}

export interface Service {
  slug: string
  title: string
  categoryId: string
  tagline: string
  summary: string
  /** Situasi umum yang relevan, ditulis dengan bahasa awam */
  commonSituations: string[]
  /** Ruang lingkup umum — bukan janji hasil */
  scope: string[]
  /** Tahapan umum pelayanan */
  steps: { title: string; detail: string }[]
  /** Hal yang perlu disiapkan secara umum (bukan dokumen sensitif) */
  preparation: string[]
  /** Nominal ilustrasi; null = sembunyikan nominal */
  priceFrom: number | null
  keywords: string[]
  popular?: boolean
}

export interface Advocate {
  id: string
  displayName: string
  initials: string
  /** Placeholder sampai profil resmi diberikan */
  focus: string
  bio: string
  isPlaceholder: true
  availability: 'tersedia' | 'penuh' | 'tidak-bertugas'
  activeMatters: number
}

export interface StaffMember {
  id: string
  displayName: string
  initials: string
  role: string
}

export interface Article {
  slug: string
  title: string
  category: string
  excerpt: string
  body: { heading?: string; paragraphs: string[] }[]
  authorName: string
  publishedAt: string
  readingMinutes: number
  keywords: string[]
}

export interface Testimonial {
  id: string
  /** "Klien Demo A" — bukan nama orang */
  authorLabel: string
  context: string
  quote: string
  isSimulation: true
}

export interface ConsultationRequest {
  id: string
  reference: string
  contactLabel: string
  contactChannel: 'formulir' | 'whatsapp' | 'booking'
  categoryId: string
  situation: string
  status: ConsultationStatus
  submittedAt: string
  assignedTo: string | null
}

export interface Client {
  id: string
  reference: string
  displayName: string
  type: 'individu' | 'badan-usaha'
  clientSince: string
  accountEmailLabel: string
  activeMatters: number
}

export interface Matter {
  id: string
  reference: string
  clientId: string
  serviceSlug: string
  title: string
  status: MatterStatus
  advocateId: string | null
  openedAt: string
  lastUpdate: string
  nextStep: string
  /** Ringkasan progres yang SUDAH disetujui untuk klien */
  clientVisibleSummary: string
  registrationStatus: ConsultationStatus
  progressPercent: number
}

export interface Appointment {
  id: string
  reference: string
  matterId: string
  clientId: string
  title: string
  mode: 'online' | 'kantor'
  scheduledAt: string
  durationMinutes: number
  locationLabel: string
  status: 'terjadwal' | 'menunggu-konfirmasi' | 'selesai' | 'dibatalkan'
  PIC: string
}

export interface MessageRecord {
  id: string
  matterId: string
  from: 'klien' | 'sapahukum'
  channel: 'portal' | 'whatsapp' | 'email'
  subject: string
  body: string
  sentAt: string
  /** Visibilitas eksplisit — pesan internal tidak pernah diberi 'klien' */
  visibility: 'klien'
}

/**
 * Catatan progres yang boleh dilihat klien.
 * Terpisah total dari InternalNote (src/data/internal-notes.ts).
 */
export interface ClientProgressNote {
  id: string
  matterId: string
  title: string
  body: string
  createdAt: string
  authorLabel: string
  approval: 'disetujui' | 'menunggu-persetujuan'
}

export interface DocumentStatusRecord {
  id: string
  matterId: string
  label: string
  status: DocStatus
  note: string
  updatedAt: string
}

export interface PaymentRecord {
  id: string
  reference: string
  matterId: string
  clientId: string
  /** Label tahap, bukan harga final */
  label: string
  amount: number
  status: PaymentStatus
  dueLabel: string
  methodLabel: string
  isSimulation: true
}

/** Invoice QR klien: ringkasan ter-masking untuk portal/status. */
export interface InvoiceRecord {
  id: string
  reference: string
  clientId: string
  clientName: string
  matterRef: string
  amount: number
  status: 'pending' | 'paid' | 'expired'
  issuedAt: string
}

export interface DemoMetric {
  label: string
  value: string
  delta: string
  hint: string
}

export interface TeamMemberRole {
  id: RoleId
  label: string
  description: string
  landingPath: string
}

export interface AdminTask {
  id: string
  title: string
  dueLabel: string
  owner: string
  priority: 'tinggi' | 'sedang' | 'rendah'
  done: boolean
}

export interface ActivityItem {
  id: string
  actor: string
  action: string
  target: string
  at: string
  tone: 'info' | 'done' | 'wait' | 'brand'
}
