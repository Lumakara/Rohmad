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
   Permintaan konsultasi
   -------------------------------------------------------------------------- */
export const consultationRequests: ConsultationRequest[] = [
  {
    id: 'cns-001',
    reference: 'DEMO-KON-001',
    contactLabel: 'Pemohon Demo 1',
    contactChannel: 'formulir',
    categoryId: 'hukum',
    situation: 'Ingin memahami langkah awal perceraian dan hak asuh anak.',
    status: 'baru',
    submittedAt: '2026-12-15',
    assignedTo: null,
  },
  {
    id: 'cns-002',
    reference: 'DEMO-KON-002',
    contactLabel: 'Pemohon Demo 2',
    contactChannel: 'whatsapp',
    categoryId: 'perdata',
    situation: 'Utang piutang usaha belum dibayar selama delapan bulan.',
    status: 'menunggu-konfirmasi',
    submittedAt: '2026-12-14',
    assignedTo: 'stf-01',
  },
  {
    id: 'cns-003',
    reference: 'DEMO-KON-003',
    contactLabel: 'Pemohon Demo 3',
    contactChannel: 'booking',
    categoryId: 'bisnis',
    situation: 'Akan menandatangani kontrak kerja sama dan ingin telaah klausul.',
    status: 'terjadwal',
    submittedAt: '2026-12-12',
    assignedTo: 'stf-01',
  },
  {
    id: 'cns-004',
    reference: 'DEMO-KON-004',
    contactLabel: 'Pemohon Demo 4',
    contactChannel: 'formulir',
    categoryId: 'properti',
    situation: 'Batas tanah bergeser dan pihak tetangga mengklaim sebagian bidang.',
    status: 'baru',
    submittedAt: '2026-12-16',
    assignedTo: null,
  },
  {
    id: 'cns-005',
    reference: 'DEMO-KON-005',
    contactLabel: 'Pemohon Demo 5',
    contactChannel: 'formulir',
    categoryId: 'pidana',
    situation: 'Menerima panggilan pemeriksaan sebagai saksi dan belum paham prosesnya.',
    status: 'selesai',
    submittedAt: '2026-12-02',
    assignedTo: 'stf-02',
  },
  {
    id: 'cns-006',
    reference: 'DEMO-KON-006',
    contactLabel: 'Pemohon Demo 6',
    contactChannel: 'whatsapp',
    categoryId: 'administrasi',
    situation: 'Perlu somasi kepada pihak yang tidak memenuhi kewajiban.',
    status: 'dibatalkan',
    submittedAt: '2026-11-28',
    assignedTo: null,
  },
]

/* --------------------------------------------------------------------------
   Klien demo
   -------------------------------------------------------------------------- */
export const clients: Client[] = [
  {
    id: 'cli-001',
    reference: 'DEMO-KLIEN-001',
    displayName: 'Klien Demo A',
    type: 'individu',
    clientSince: '2026-08-14',
    accountEmailLabel: 'klien.demo.a@contoh.invalid',
    activeMatters: 2,
  },
  {
    id: 'cli-002',
    reference: 'DEMO-KLIEN-002',
    displayName: 'Klien Demo B',
    type: 'badan-usaha',
    clientSince: '2026-09-03',
    accountEmailLabel: 'klien.demo.b@contoh.invalid',
    activeMatters: 1,
  },
  {
    id: 'cli-003',
    reference: 'DEMO-KLIEN-003',
    displayName: 'Klien Demo C',
    type: 'individu',
    clientSince: '2026-10-21',
    accountEmailLabel: 'klien.demo.c@contoh.invalid',
    activeMatters: 1,
  },
]

/** Akun demo untuk login simulatif portal klien */
export const demoClientAccount = {
  email: 'klien.demo.a@contoh.invalid',
  passwordHint: 'demo1234',
  clientId: 'cli-001',
}

/* --------------------------------------------------------------------------
   Perkara / layanan
   -------------------------------------------------------------------------- */
export const matters: Matter[] = [
  {
    id: 'mtr-001',
    reference: 'DEMO-RHM-001',
    clientId: 'cli-001',
    serviceSlug: 'konsultasi-perceraian',
    title: 'Konsultasi perceraian & hak asuh anak',
    status: 'dalam-penanganan',
    advocateId: 'adv-01',
    openedAt: '2026-09-02',
    lastUpdate: '2026-12-14',
    nextStep: 'Menunggu kelengkapan salinan buku nikah sebelum penyusunan kerangka permohonan.',
    clientVisibleSummary:
      'Kronologi telah dipetakan dan jalur hukum sudah ditentukan bersama. Saat ini tim menunggu satu dokumen pelengkap sebelum menyusun kerangka permohonan.',
    registrationStatus: 'selesai',
    progressPercent: 55,
  },
  {
    id: 'mtr-002',
    reference: 'DEMO-RHM-002',
    clientId: 'cli-001',
    serviceSlug: 'penetapan-ahli-waris',
    title: 'Penetapan ahli waris keluarga',
    status: 'menunggu-informasi',
    advocateId: 'adv-01',
    openedAt: '2026-11-10',
    lastUpdate: '2026-12-11',
    nextStep: 'Menunggu daftar harta warisan secara umum dari klien.',
    clientVisibleSummary:
      'Pemetaan ahli waris sudah selesai. Tim memerlukan daftar harta warisan secara umum untuk melanjutkan tahap berikutnya.',
    registrationStatus: 'selesai',
    progressPercent: 30,
  },
  {
    id: 'mtr-003',
    reference: 'DEMO-RHM-003',
    clientId: 'cli-002',
    serviceSlug: 'telaah-kontrak-bisnis',
    title: 'Telaah kontrak kerja sama distribusi',
    status: 'terjadwal',
    advocateId: 'adv-04',
    openedAt: '2026-12-01',
    lastUpdate: '2026-12-15',
    nextStep: 'Sesi pembahasan hasil telaah pada 22 Desember 2026.',
    clientVisibleSummary:
      'Draft kontrak sudah diterima dan sedang ditelaah. Sesi pembahasan hasil telaah telah dijadwalkan.',
    registrationStatus: 'selesai',
    progressPercent: 40,
  },
  {
    id: 'mtr-004',
    reference: 'DEMO-RHM-004',
    clientId: 'cli-003',
    serviceSlug: 'sengketa-utang-piutang',
    title: 'Sengketa utang piutang usaha',
    status: 'dalam-penanganan',
    advocateId: 'adv-02',
    openedAt: '2026-10-28',
    lastUpdate: '2026-12-13',
    nextStep: 'Menunggu tanggapan pihak lawan atas somasi yang telah dikirim.',
    clientVisibleSummary:
      'Somasi telah dikirim dan tercatat. Tim memantau tenggat tanggapan sebelum menentukan langkah berikutnya.',
    registrationStatus: 'selesai',
    progressPercent: 65,
  },
  {
    id: 'mtr-005',
    reference: 'DEMO-RHM-005',
    clientId: 'cli-003',
    serviceSlug: 'pendampingan-somasi',
    title: 'Penyusunan somasi kedua',
    status: 'baru',
    advocateId: null,
    openedAt: '2026-12-16',
    lastUpdate: '2026-12-16',
    nextStep: 'Menunggu penugasan advokat oleh admin pelayanan.',
    clientVisibleSummary:
      'Pendaftaran diterima. Tim sedang meninjau kebutuhan dan akan menugaskan advokat yang sesuai.',
    registrationStatus: 'menunggu-konfirmasi',
    progressPercent: 10,
  },
]

/* --------------------------------------------------------------------------
   Jadwal
   -------------------------------------------------------------------------- */
export const appointments: Appointment[] = [
  {
    id: 'apt-001',
    reference: 'DEMO-JDW-001',
    matterId: 'mtr-001',
    clientId: 'cli-001',
    title: 'Pembahasan kelengkapan dokumen',
    mode: 'online',
    scheduledAt: '2026-12-19T10:00:00',
    durationMinutes: 45,
    locationLabel: 'Pertemuan daring (simulasi)',
    status: 'terjadwal',
    PIC: 'Admin Pelayanan Demo 1',
  },
  {
    id: 'apt-002',
    reference: 'DEMO-JDW-002',
    matterId: 'mtr-003',
    clientId: 'cli-002',
    title: 'Sesi pembahasan hasil telaah kontrak',
    mode: 'kantor',
    scheduledAt: '2026-12-22T14:00:00',
    durationMinutes: 60,
    locationLabel: 'Ruang rapat kantor (alamat placeholder)',
    status: 'terjadwal',
    PIC: 'Advokat Mitra Demo',
  },
  {
    id: 'apt-003',
    reference: 'DEMO-JDW-003',
    matterId: 'mtr-002',
    clientId: 'cli-001',
    title: 'Klarifikasi daftar harta warisan',
    mode: 'online',
    scheduledAt: '2026-12-18T09:30:00',
    durationMinutes: 30,
    locationLabel: 'Pertemuan daring (simulasi)',
    status: 'menunggu-konfirmasi',
    PIC: 'Admin Pelayanan Demo 1',
  },
  {
    id: 'apt-004',
    reference: 'DEMO-JDW-004',
    matterId: 'mtr-004',
    clientId: 'cli-003',
    title: 'Pemantauan tenggat tanggapan somasi',
    mode: 'online',
    scheduledAt: '2026-12-10T11:00:00',
    durationMinutes: 30,
    locationLabel: 'Pertemuan daring (simulasi)',
    status: 'selesai',
    PIC: 'Advokat Demo 2',
  },
]

/* --------------------------------------------------------------------------
   Riwayat komunikasi (semua klien-visible)
   -------------------------------------------------------------------------- */
export const messages: MessageRecord[] = [
  {
    id: 'msg-001',
    matterId: 'mtr-001',
    from: 'sapahukum',
    channel: 'portal',
    subject: 'Ringkasan hasil konsultasi awal',
    body: 'Terima kasih atas waktunya. Kami lampirkan ringkasan poin yang telah dibahas dan daftar dokumen yang perlu disiapkan. Silakan periksa pada menu Dokumen.',
    sentAt: '2026-09-05',
    visibility: 'klien',
  },
  {
    id: 'msg-002',
    matterId: 'mtr-001',
    from: 'klien',
    channel: 'portal',
    subject: 'Pertanyaan dokumen',
    body: 'Apakah salinan buku nikah perlu dilegalisir sebelum diserahkan?',
    sentAt: '2026-12-12',
    visibility: 'klien',
  },
  {
    id: 'msg-003',
    matterId: 'mtr-001',
    from: 'sapahukum',
    channel: 'portal',
    subject: 'Re: Pertanyaan dokumen',
    body: 'Untuk tahap ini salinan biasa sudah cukup. Legalisasi hanya diperlukan bila diminta pengadilan pada tahap berikutnya.',
    sentAt: '2026-12-13',
    visibility: 'klien',
  },
  {
    id: 'msg-004',
    matterId: 'mtr-002',
    from: 'sapahukum',
    channel: 'whatsapp',
    subject: 'Permintaan daftar harta',
    body: 'Untuk melanjutkan, kami memerlukan daftar harta warisan secara umum. Cukup jenis dan perkiraan lokasi, tanpa nilai rinci.',
    sentAt: '2026-12-11',
    visibility: 'klien',
  },
  {
    id: 'msg-005',
    matterId: 'mtr-003',
    from: 'sapahukum',
    channel: 'email',
    subject: 'Konfirmasi jadwal pembahasan',
    body: 'Sesi pembahasan hasil telaah dijadwalkan 22 Desember 2026 pukul 14.00. Mohon konfirmasi kehadiran.',
    sentAt: '2026-12-15',
    visibility: 'klien',
  },
  {
    id: 'msg-006',
    matterId: 'mtr-004',
    from: 'sapahukum',
    channel: 'portal',
    subject: 'Bukti pengiriman somasi',
    body: 'Somasi telah dikirim dan tercatat pada 6 Desember 2026. Tenggat tanggapan adalah 20 Desember 2026.',
    sentAt: '2026-12-06',
    visibility: 'klien',
  },
]

/* --------------------------------------------------------------------------
   Catatan progres — HANYA yang boleh dilihat klien.
   Catatan internal ada di file terpisah: src/data/internal-notes.ts
   -------------------------------------------------------------------------- */
export const clientProgressNotes: ClientProgressNote[] = [
  {
    id: 'cpn-001',
    matterId: 'mtr-001',
    title: 'Kronologi selesai dipetakan',
    body: 'Tim telah menyusun kronologi berdasarkan informasi yang Anda berikan. Jalur hukum yang berlaku sudah ditentukan dan dijelaskan pada sesi konsultasi.',
    createdAt: '2026-09-20',
    authorLabel: 'Advokat Demo 1',
    approval: 'disetujui',
  },
  {
    id: 'cpn-002',
    matterId: 'mtr-001',
    title: 'Dokumen utama diterima',
    body: 'Salinan kartu keluarga dan akta kelahiran anak telah diterima dan diverifikasi. Satu dokumen masih menunggu kelengkapan.',
    createdAt: '2026-11-18',
    authorLabel: 'Admin Pelayanan Demo 1',
    approval: 'disetujui',
  },
  {
    id: 'cpn-003',
    matterId: 'mtr-001',
    title: 'Penyusunan kerangka permohonan',
    body: 'Kerangka permohonan sedang disusun. Tahap ini tidak memerlukan tindakan dari Anda.',
    createdAt: '2026-12-14',
    authorLabel: 'Advokat Demo 1',
    approval: 'disetujui',
  },
  {
    id: 'cpn-004',
    matterId: 'mtr-002',
    title: 'Pemetaan ahli waris selesai',
    body: 'Struktur keluarga dan hubungan hukumnya telah dipetakan berdasarkan dokumen yang tersedia.',
    createdAt: '2026-11-24',
    authorLabel: 'Advokat Demo 1',
    approval: 'disetujui',
  },
  {
    id: 'cpn-005',
    matterId: 'mtr-003',
    title: 'Draft kontrak diterima',
    body: 'Draft kontrak telah diterima dan masuk antrean telaah. Hasil telaah akan dibahas pada sesi terjadwal.',
    createdAt: '2026-12-05',
    authorLabel: 'Advokat Mitra Demo',
    approval: 'disetujui',
  },
  {
    id: 'cpn-006',
    matterId: 'mtr-004',
    title: 'Somasi terkirim',
    body: 'Somasi telah dikirim dan bukti pengiriman tercatat. Tim memantau tenggat tanggapan dari pihak lawan.',
    createdAt: '2026-12-06',
    authorLabel: 'Advokat Demo 2',
    approval: 'disetujui',
  },
  {
    id: 'cpn-007',
    matterId: 'mtr-004',
    title: 'Pemantauan tenggat berjalan',
    body: 'Belum ada tanggapan diterima. Tim akan menghubungi Anda setelah tenggat berakhir untuk menentukan langkah berikutnya.',
    createdAt: '2026-12-13',
    authorLabel: 'Advokat Demo 2',
    approval: 'disetujui',
  },
]

/* --------------------------------------------------------------------------
   Status dokumen — tanpa file, status saja
   -------------------------------------------------------------------------- */
export const documentStatuses: DocumentStatusRecord[] = [
  {
    id: 'doc-001',
    matterId: 'mtr-001',
    label: 'Kartu keluarga',
    status: 'terverifikasi',
    note: 'Sudah sesuai dan tidak perlu tindakan.',
    updatedAt: '2026-11-18',
  },
  {
    id: 'doc-002',
    matterId: 'mtr-001',
    label: 'Akta kelahiran anak',
    status: 'terverifikasi',
    note: 'Sudah sesuai dan tidak perlu tindakan.',
    updatedAt: '2026-11-18',
  },
  {
    id: 'doc-003',
    matterId: 'mtr-001',
    label: 'Salinan buku nikah',
    status: 'menunggu-verifikasi',
    note: 'Sedang diperiksa kelengkapannya.',
    updatedAt: '2026-12-12',
  },
  {
    id: 'doc-004',
    matterId: 'mtr-002',
    label: 'Akta kematian',
    status: 'terverifikasi',
    note: 'Sudah sesuai dan tidak perlu tindakan.',
    updatedAt: '2026-11-20',
  },
  {
    id: 'doc-005',
    matterId: 'mtr-002',
    label: 'Daftar harta warisan (ringkas)',
    status: 'belum-diunggah',
    note: 'Diperlukan untuk melanjutkan tahap berikutnya.',
    updatedAt: '2026-12-11',
  },
  {
    id: 'doc-006',
    matterId: 'mtr-003',
    label: 'Draft kontrak kerja sama',
    status: 'terverifikasi',
    note: 'Sudah diterima dan masuk antrean telaah.',
    updatedAt: '2026-12-05',
  },
  {
    id: 'doc-007',
    matterId: 'mtr-004',
    label: 'Perjanjian tertulis',
    status: 'terverifikasi',
    note: 'Sudah sesuai dan tidak perlu tindakan.',
    updatedAt: '2026-11-02',
  },
  {
    id: 'doc-008',
    matterId: 'mtr-004',
    label: 'Bukti transfer pembayaran',
    status: 'perlu-perbaikan',
    note: 'Sebagian bukti tidak terbaca. Mohon disiapkan salinan yang lebih jelas.',
    updatedAt: '2026-12-09',
  },
]

/* --------------------------------------------------------------------------
   Pembayaran manual — nominal ILUSTRASI, bukan harga final
   -------------------------------------------------------------------------- */
export const payments: PaymentRecord[] = [
  {
    id: 'pay-001',
    reference: 'DEMO-INV-001',
    matterId: 'mtr-001',
    clientId: 'cli-001',
    label: 'Tahap konsultasi & pemetaan',
    amount: 750000,
    status: 'terverifikasi',
    dueLabel: 'Dibayar 5 September 2026',
    methodLabel: 'Transfer manual (contoh)',
    isSimulation: true,
  },
  {
    id: 'pay-002',
    reference: 'DEMO-INV-002',
    matterId: 'mtr-001',
    clientId: 'cli-001',
    label: 'Tahap penyusunan dokumen',
    amount: 1250000,
    status: 'menunggu-verifikasi',
    dueLabel: 'Bukti dikirim 12 Desember 2026',
    methodLabel: 'Transfer manual (contoh)',
    isSimulation: true,
  },
  {
    id: 'pay-003',
    reference: 'DEMO-INV-003',
    matterId: 'mtr-002',
    clientId: 'cli-001',
    label: 'Tahap pemetaan ahli waris',
    amount: 600000,
    status: 'terverifikasi',
    dueLabel: 'Dibayar 12 November 2026',
    methodLabel: 'Transfer manual (contoh)',
    isSimulation: true,
  },
  {
    id: 'pay-004',
    reference: 'DEMO-INV-004',
    matterId: 'mtr-003',
    clientId: 'cli-002',
    label: 'Tahap telaah kontrak',
    amount: 1500000,
    status: 'belum-dibayar',
    dueLabel: 'Jatuh tempo 26 Desember 2026',
    methodLabel: 'Transfer manual (contoh)',
    isSimulation: true,
  },
  {
    id: 'pay-005',
    reference: 'DEMO-INV-005',
    matterId: 'mtr-004',
    clientId: 'cli-003',
    label: 'Tahap somasi',
    amount: 700000,
    status: 'sebagian',
    dueLabel: 'Sebagian dibayar 1 Desember 2026',
    methodLabel: 'Transfer manual (contoh)',
    isSimulation: true,
  },
]

/* --------------------------------------------------------------------------
   Dashboard internal: tugas & aktivitas
   -------------------------------------------------------------------------- */
export const adminTasks: AdminTask[] = [
  {
    id: 'tsk-001',
    title: 'Tinjau permintaan konsultasi DEMO-KON-001',
    dueLabel: 'Hari ini',
    owner: 'Admin Pelayanan Demo 1',
    priority: 'tinggi',
    done: false,
  },
  {
    id: 'tsk-002',
    title: 'Tugaskan advokat untuk DEMO-RHM-005',
    dueLabel: 'Hari ini',
    owner: 'Admin Pelayanan Demo 1',
    priority: 'tinggi',
    done: false,
  },
  {
    id: 'tsk-003',
    title: 'Verifikasi bukti transfer DEMO-INV-002',
    dueLabel: 'Besok',
    owner: 'Staf Demo 2',
    priority: 'sedang',
    done: false,
  },
  {
    id: 'tsk-004',
    title: 'Konfirmasi jadwal DEMO-JDW-003',
    dueLabel: 'Besok',
    owner: 'Staf Demo 1',
    priority: 'sedang',
    done: false,
  },
  {
    id: 'tsk-005',
    title: 'Publikasikan catatan progres menunggu persetujuan',
    dueLabel: 'Minggu ini',
    owner: 'Advokat Demo 1',
    priority: 'sedang',
    done: false,
  },
  {
    id: 'tsk-006',
    title: 'Perbarui status verifikasi dokumen DEMO-RHM-001',
    dueLabel: 'Selesai',
    owner: 'Staf Demo 2',
    priority: 'rendah',
    done: true,
  },
]

export const activityFeed: ActivityItem[] = [
  {
    id: 'act-001',
    actor: 'Advokat Demo 1',
    action: 'memperbarui catatan progres',
    target: 'DEMO-RHM-001',
    at: '2026-12-14 16:20',
    tone: 'done',
  },
  {
    id: 'act-002',
    actor: 'Staf Demo 2',
    action: 'mengubah status dokumen',
    target: 'DEMO-RHM-004',
    at: '2026-12-13 11:05',
    tone: 'wait',
  },
  {
    id: 'act-003',
    actor: 'Admin Pelayanan Demo 1',
    action: 'menjadwalkan pertemuan',
    target: 'DEMO-JDW-001',
    at: '2026-12-12 09:40',
    tone: 'info',
  },
  {
    id: 'act-004',
    actor: 'Klien Demo B',
    action: 'mengirim pesan melalui portal',
    target: 'DEMO-RHM-003',
    at: '2026-12-11 14:12',
    tone: 'brand',
  },
  {
    id: 'act-005',
    actor: 'Sistem Demo',
    action: 'menerima permintaan konsultasi',
    target: 'DEMO-KON-004',
    at: '2026-12-16 08:02',
    tone: 'info',
  },
]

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

/** Invoice QR demo milik klien (portal hanya menampilkan miliknya sendiri). */
export const invoices: InvoiceRecord[] = [
  {
    id: 'inv-001',
    reference: 'INV-2026-0001',
    clientId: 'cli-001',
    clientName: 'Klien Demo',
    matterRef: 'DEMO-RHM-001',
    amount: 750000,
    status: 'paid',
    issuedAt: '2026-09-05',
  },
  {
    id: 'inv-002',
    reference: 'INV-2026-0002',
    clientId: 'cli-001',
    clientName: 'Klien Demo',
    matterRef: 'DEMO-RHM-001',
    amount: 1250000,
    status: 'pending',
    issuedAt: '2026-12-12',
  },
]

export const invoicesByClient = (clientId: string) =>
  invoices.filter((i) => i.clientId === clientId)

export const appointmentsByClient = (clientId: string) =>
  appointments.filter((a) => a.clientId === clientId)

export const messagesByMatter = (matterId: string) =>
  messages.filter((m) => m.matterId === matterId)
