import type {
  ConsultationRequest,
  Client,
  Matter,
  Appointment,
  MessageRecord,
  ClientProgressNote,
  DocumentStatusRecord,
  PaymentRecord,
  AdminTask,
  ActivityItem,
  InvoiceRecord,
} from './types'

/* --------------------------------------------------------------------------
   Data operasional lokal.

   SEMUA array di bawah ini kosong. Sumber kebenaran adalah Supabase
   (lihat src/lib/adminOps.ts & src/lib/adminCrud.ts). Array ini hanya
   dipakai sebagai fallback saat Supabase belum dikonfigurasi atau query
   gagal — dan fallback itu sekarang kosong, sehingga UI menampilkan
   empty state yang jujur, bukan data contoh palsu.
   -------------------------------------------------------------------------- */

export const consultationRequests: ConsultationRequest[] = []

export const clients: Client[] = []

/**
 * Portal memakai sesi backend yang asli; baris `clients` dibuat otomatis
 * oleh `PortalController::data()` saat klien pertama kali membuka /profil.
 */
export const demoClientAccount = {
  email: '',
  passwordHint: '',
  clientId: '',
}

export const matters: Matter[] = []

export const appointments: Appointment[] = []

export const messages: MessageRecord[] = []

/** Catatan progres — HANYA yang boleh dilihat klien.
    Catatan internal ada di file terpisah: src/data/internal-notes.ts */
export const clientProgressNotes: ClientProgressNote[] = []

export const documentStatuses: DocumentStatusRecord[] = []

export const payments: PaymentRecord[] = []

export const adminTasks: AdminTask[] = []

export const activityFeed: ActivityItem[] = []

/* --------------------------------------------------------------------------
   Selector helpers
   -------------------------------------------------------------------------- */
export const mattersByClient = (clientId: string) =>
  matters.filter((m) => m.clientId === clientId)

export const matterById = (id: string) => matters.find((m) => m.id === id)

export const progressNotesByMatter = (matterId: string) =>
  clientProgressNotes
    .filter((n) => n.matterId === matterId && n.approval === 'disetujui')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

export const documentsByMatter = (matterId: string) =>
  documentStatuses.filter((d) => d.matterId === matterId)

export const paymentsByClient = (clientId: string) =>
  payments.filter((p) => p.clientId === clientId)

export const invoices: InvoiceRecord[] = []

export const invoicesByClient = (clientId: string) =>
  invoices.filter((i) => i.clientId === clientId)

export const appointmentsByClient = (clientId: string) =>
  appointments.filter((a) => a.clientId === clientId)

export const messagesByMatter = (matterId: string) =>
  messages.filter((m) => m.matterId === matterId)
