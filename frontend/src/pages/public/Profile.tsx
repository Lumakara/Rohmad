import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useSession } from '../../context/SessionContext'
import {
  clients as demoClients,
  matters as demoMatters,
  appointments as demoAppointments,
  messages as demoMessages,
  clientProgressNotes as demoNotes,
  documentStatuses as demoDocuments,
} from '../../data/operations'
import type { Client, DocumentStatusRecord, ClientProgressNote, MessageRecord } from '../../data/types'
import { useClientPortal } from '../../lib/clientPortal'
import { matterStatusMap, docStatusMap, appointmentStatusMap } from '../../lib/status'
import { formatDate, formatDateShort } from '../../lib/i18n'
import { Badge, Alert, Tabs, Modal, DetailList, EmptyState } from '../../components/ui'
import MatterTimeline from '../../components/MatterTimeline'
import { downloadInvoicePng, printThermal } from '../../lib/invoice'
import type { InvoiceDraft } from '../../lib/invoice'
import { useDemoMode } from '../../lib/demo'
import {
  LogOut,
  Eye,
} from 'lucide-react'

type TabId = 'ringkasan' | 'perkara' | 'tagihan' | 'dokumen' | 'akun'

export default function Profile() {
  const { clientId, signOutClient, myInvoices: demoInvoices, userId, user } = useSession()
  const navigate = useNavigate()
  const demo = useDemoMode()
  const portal = useClientPortal(user, userId)

  /* Satu jalur render untuk dua sumber:
     - live: baris Supabase milik akun (RLS `* self read`), realtime.
     - demo: data mock lokal, hanya bila Supabase tidak terkonfigurasi. */
  const live = portal.mode === 'live' && portal.profile !== null

  const client: Client | null = live
    ? portal.profile
    : (demoClients.find((c) => c.id === clientId) ?? null)
  const clientMatters = live
    ? portal.matters
    : demoMatters.filter((m) => m.clientId === clientId)
  const clientAppointments = live
    ? portal.appointments
    : demoAppointments.filter((a) => a.clientId === clientId)
  const clientDocs: DocumentStatusRecord[] = live
    ? portal.documents.map((d) => ({
        id: d.id,
        matterId: d.matterId,
        label: d.label,
        status: d.status,
        note: d.note,
        updatedAt: d.updatedAt,
      }))
    : demoDocuments.filter((d) => clientMatters.some((m) => m.id === d.matterId))
  const myInvoices = live
    ? portal.invoices.map((inv) => ({
        id: inv.id,
        reference: inv.reference,
        clientId: client?.id ?? '',
        clientName: inv.clientName,
        matterRef: inv.matterRef,
        amount: inv.amount,
        status: inv.status,
        issuedAt: inv.issuedAt,
      }))
    : demoInvoices
  const clientProgressNotes: ClientProgressNote[] = live
    ? portal.notes.map((n) => ({
        id: n.id,
        matterId: n.matterId,
        title: n.title,
        body: n.body,
        authorLabel: n.authorLabel,
        createdAt: n.createdAt,
        approval: 'disetujui' as const,
      }))
    : demoNotes
  const messages: MessageRecord[] = live
    ? portal.messages.map((m) => ({
        id: m.id,
        matterId: m.matterId,
        from: m.sender === 'klien' ? ('klien' as const) : ('sapahukum' as const),
        channel: m.channel,
        subject: m.subject,
        body: m.body,
        sentAt: m.sentAt,
        visibility: 'klien' as const,
      }))
    : demoMessages

  const [tab, setTab] = useState<TabId>('ringkasan')
  const [matterModal, setMatterModal] = useState<string | null>(null)
  const [invoiceModal, setInvoiceModal] = useState<string | null>(null)
  const [scheduleModal, setScheduleModal] = useState<string | null>(null)
  const [logoutModal, setLogoutModal] = useState(false)

  if (!userId) return <Navigate to="/masuk" replace />

  if (!client) {
    if (portal.loading) return null
    return (
      <EmptyState
        title="Profil belum tersedia"
        body={
          portal.error
            ? portal.error
            : 'Data profil sedang disiapkan. Coba muat ulang halaman.'
        }
      />
    )
  }

  const selectedMatter = clientMatters.find((m) => m.id === matterModal)
  const selectedInvoice = myInvoices.find((inv) => inv.id === invoiceModal)
  const selectedSchedule = clientAppointments.find((a) => a.id === scheduleModal)

  const handleLogout = () => {
    signOutClient()
    setLogoutModal(false)
    navigate('/masuk')
  }

  const handleDownloadInvoice = async (inv: (typeof myInvoices)[number]) => {
    const matter = clientMatters.find((m) => m.reference === inv.matterRef)
    const draft: InvoiceDraft = {
      store: 'SapaHukum',
      reference: inv.reference,
      clientName: inv.clientName,
      status: inv.status === 'paid' ? 'paid' : inv.status === 'expired' ? 'expired' : 'pending',
      amount: inv.amount,
      items: [{ label: matter?.title ?? 'Layanan hukum', qty: 1, price: inv.amount }],
      imageUrl: '',
      issuedAt: inv.issuedAt,
    }
    await downloadInvoicePng({ imageUrl: null, draft })
  }

  const handlePrintInvoice = (inv: (typeof myInvoices)[number]) => {
    const matter = clientMatters.find((m) => m.reference === inv.matterRef)
    const draft: InvoiceDraft = {
      store: 'SapaHukum',
      reference: inv.reference,
      clientName: inv.clientName,
      status: inv.status === 'paid' ? 'paid' : inv.status === 'expired' ? 'expired' : 'pending',
      amount: inv.amount,
      items: [{ label: matter?.title ?? 'Layanan hukum', qty: 1, price: inv.amount }],
      imageUrl: '',
      issuedAt: inv.issuedAt,
    }
    printThermal({ imageUrl: null, draft, widthMm: 80, store: 'SapaHukum' })
  }

  const tabItems = [
    { id: 'ringkasan' as const, label: 'Ringkasan', count: clientMatters.length },
    { id: 'perkara' as const, label: 'Perkara Saya', count: clientMatters.length },
    { id: 'tagihan' as const, label: 'Tagihan & Pembayaran', count: myInvoices.length },
    { id: 'dokumen' as const, label: 'Dokumen & Jadwal', count: clientDocs.length + clientAppointments.length },
    { id: 'akun' as const, label: 'Pengaturan Akun' },
  ]

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Profil Anda</span>
          <h1 style={{ marginTop: 'var(--s-2)' }}>Halo, {client.displayName}</h1>
          <p className="inline-note">
            Halaman ini hanya untuk Anda. Semua data di sini adalah contoh untuk uji coba tampilan,
            bukan data pribadi nyata.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-quiet btn-sm"
          onClick={() => setLogoutModal(true)}
          aria-label="Keluar dari profil"
        >
          <LogOut size={16} aria-hidden="true" /> Keluar
        </button>
      </div>

      {demo?.active ? (
        <div className="demo-strip" role="note">
          <span className="demo-tag">Demo</span>
          <span>Prototype dengan data contoh lokal. Tidak ada data nyata.</span>
        </div>
      ) : null}

      <Tabs items={tabItems} value={tab} onChange={setTab} label="Tab profil klien" />

      {tab === 'ringkasan' ? (
        <section className="stack-lg" aria-labelledby="tab-ringkasan">
          <div className="card card-pad">
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--s-3)' }}>Ringkasan akun</h2>
            <DetailList
              items={[
                { label: 'Nama', value: client.displayName },
                { label: 'Referensi klien', value: <span className="mono">{client.reference}</span> },
                { label: 'Tipe', value: client.type === 'badan-usaha' ? 'Badan usaha' : 'Individu' },
                { label: 'Klien sejak', value: formatDate(client.clientSince) },
                { label: 'Perkara aktif', value: client.activeMatters },
                { label: 'Tagihan terbuka', value: myInvoices.filter((i) => i.status === 'pending').length },
              ]}
            />
          </div>

          {clientMatters.length > 0 ? (
            <div className="card card-pad">
              <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--s-3)' }}>Perkara terbaru</h2>
              <div className="list-plain">
                {clientMatters.slice(0, 3).map((m) => {
                  const st = matterStatusMap[m.status]
                  return (
                    <li key={m.id} style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong>{m.title}</strong>
                        <div className="inline-note" style={{ marginTop: 2 }}>
                          {m.reference} · {m.lastUpdate}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 'var(--s-2)', alignItems: 'center' }}>
                        <Badge tone={st.tone}>{st.label}</Badge>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setMatterModal(m.id)}
                          aria-label={`Lihat detail ${m.title}`}
                        >
                          <Eye size={14} aria-hidden="true" /> Detail
                        </button>
                      </div>
                    </li>
                  )
                })}
              </div>
            </div>
          ) : (
            <EmptyState title="Belum ada perkara" body="Perkara Anda akan muncul di sini setelah konsultasi terdaftar." />
          )}
        </section>
      ) : null}

      {tab === 'perkara' ? (
        <section className="stack-lg" aria-labelledby="tab-perkara">
          {clientMatters.length === 0 ? (
            <EmptyState title="Belum ada perkara" body="Perkara Anda akan muncul di sini setelah konsultasi terdaftar." />
          ) : (
            clientMatters.map((m) => (
              <div key={m.id} className="card card-pad" style={{ marginBottom: 'var(--s-5)' }}>
                <MatterTimeline
                  matter={m}
                  invoiceSlot={
                    myInvoices.find((inv) => inv.matterRef === m.reference) ? (
                      <div style={{ marginTop: 'var(--s-4)' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            const inv = myInvoices.find((i) => i.matterRef === m.reference)
                            if (inv) setInvoiceModal(inv.id)
                          }}
                        >
                          <Eye size={14} aria-hidden="true" /> Lihat tagihan
                        </button>
                      </div>
                    ) : null
                  }
                />
                <div style={{ marginTop: 'var(--s-4)', display: 'flex', gap: 'var(--s-3)', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setMatterModal(m.id)}
                  >
                    <Eye size={14} aria-hidden="true" /> Detail ringkas
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      ) : null}

      {tab === 'tagihan' ? (
        <section className="stack-lg" aria-labelledby="tab-tagihan">
          {myInvoices.length === 0 ? (
            <EmptyState title="Belum ada tagihan" body="Tagihan akan muncul di sini setelah tahap layanan ditetapkan." />
          ) : (
            <div className="list-plain">
              {myInvoices.map((inv) => {
                const st =
                  inv.status === 'paid'
                    ? { label: 'Lunas', tone: 'done' as const }
                    : inv.status === 'expired'
                      ? { label: 'Kedaluwarsa', tone: 'off' as const }
                      : { label: 'Menunggu Pembayaran', tone: 'wait' as const }
                return (
                  <li key={inv.id} style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                    <div>
                      <strong>{inv.reference}</strong>
                      <div className="inline-note" style={{ marginTop: 2 }}>
                        {inv.matterRef} · Diterbitkan {formatDateShort(inv.issuedAt)}
                      </div>
                      <div style={{ marginTop: 4, fontSize: 'var(--text-md)', fontWeight: 600 }}>
                        Rp {inv.amount.toLocaleString('id-ID')}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--s-2)', alignItems: 'center', flexWrap: 'wrap' }}>
                      <Badge tone={st.tone}>{st.label}</Badge>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setInvoiceModal(inv.id)}
                      >
                        <Eye size={14} aria-hidden="true" /> Detail
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleDownloadInvoice(inv)}
                      >
                        Unduh PNG
                      </button>
                      <button
                        type="button"
                        className="btn btn-quiet btn-sm"
                        onClick={() => handlePrintInvoice(inv)}
                      >
                        Cetak thermal
                      </button>
                    </div>
                  </li>
                )
              })}
            </div>
          )}
          <Alert tone="info" title="Penting">
            Nominal yang ditampilkan adalah ilustrasi. Biaya akhir ditentukan setelah konsultasi dan
            penilaian kompleksitas. Nominal tidak bersifat final.
          </Alert>
        </section>
      ) : null}

      {tab === 'dokumen' ? (
        <section className="stack-lg" aria-labelledby="tab-dokumen">
          <div className="card card-pad">
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--s-3)' }}>Status dokumen</h2>
            {clientDocs.length === 0 ? (
              <EmptyState title="Belum ada dokumen" body="Status dokumen akan muncul di sini." />
            ) : (
              <div className="list-plain">
                {clientDocs.map((d) => {
                  const st = docStatusMap[d.status]
                  return (
                    <li key={d.id} style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong>{d.label}</strong>
                        <div className="inline-note" style={{ marginTop: 2 }}>{d.note}</div>
                        <div className="inline-note">Diperbarui {formatDateShort(d.updatedAt)}</div>
                      </div>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </li>
                  )
                })}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--s-3)' }}>Jadwal</h2>
            {clientAppointments.length === 0 ? (
              <EmptyState title="Belum ada jadwal" body="Jadwal pertemuan akan muncul di sini." />
            ) : (
              <div className="list-plain">
                {clientAppointments.map((a) => {
                  const st = appointmentStatusMap[a.status] ?? { label: a.status, tone: 'off' as const }
                  return (
                    <li key={a.id} style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                      <div>
                        <strong>{a.title}</strong>
                        <div className="inline-note" style={{ marginTop: 2 }}>
                          {a.mode === 'online' ? 'Daring' : 'Kantor'} · {formatDateShort(a.scheduledAt.slice(0, 10))}{' '}
                          {a.scheduledAt.slice(11, 16)}
                        </div>
                        <div className="inline-note">{a.locationLabel}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 'var(--s-2)', alignItems: 'center' }}>
                        <Badge tone={st.tone}>{st.label}</Badge>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setScheduleModal(a.id)}
                        >
                          <Eye size={14} aria-hidden="true" /> Detail
                        </button>
                      </div>
                    </li>
                  )
                })}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--s-3)' }}>Riwayat komunikasi</h2>
            <div className="list-plain">
              {messages
                .filter((m) => clientMatters.some((mt) => mt.id === m.matterId))
                .map((m) => (
                  <li key={m.id}>
                    <div>
                      <strong>{m.subject}</strong>
                      <div className="inline-note" style={{ marginTop: 2 }}>
                        {m.from === 'klien' ? 'Anda' : 'SapaHukum'} · {m.channel} · {formatDateShort(m.sentAt)}
                      </div>
                      <p style={{ marginTop: 4, fontSize: 'var(--text-sm)', color: 'var(--ink-soft)' }}>{m.body}</p>
                    </div>
                  </li>
                ))}
            </div>
          </div>
        </section>
      ) : null}

      {tab === 'akun' ? (
        <section className="stack-lg" aria-labelledby="tab-akun">
          <div className="card card-pad">
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--s-3)' }}>Informasi akun</h2>
            <DetailList
              items={[
                { label: 'Nama', value: client.displayName },
                { label: 'Referensi klien', value: <span className="mono">{client.reference}</span> },
                { label: 'Tipe', value: client.type === 'badan-usaha' ? 'Badan usaha' : 'Individu' },
                { label: 'Email (label)', value: client.accountEmailLabel },
                { label: 'Klien sejak', value: formatDate(client.clientSince) },
              ]}
            />
          </div>
          <Alert tone="info" title="Penting">
            Ini adalah halaman contoh untuk uji coba tampilan. Data di sini tidak disimpan dan tidak
            bisa diubah. Untuk data asli, hubungi admin kantor hukum Anda.
          </Alert>
          <div className="cluster" style={{ justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setLogoutModal(true)}
            >
              <LogOut size={16} aria-hidden="true" /> Keluar dari profil
            </button>
          </div>
        </section>
      ) : null}

      {/* Modal: Detail Perkara */}
      <Modal
        open={!!selectedMatter}
        onClose={() => setMatterModal(null)}
        title={selectedMatter ? selectedMatter.title : ''}
        desc={selectedMatter ? selectedMatter.reference : ''}
      >
        {selectedMatter ? (
          <>
            <DetailList
              items={[
                { label: 'Status', value: <Badge tone={matterStatusMap[selectedMatter.status].tone}>{matterStatusMap[selectedMatter.status].label}</Badge> },
                { label: 'Dibuka sejak', value: formatDate(selectedMatter.openedAt) },
                { label: 'Pembaruan terakhir', value: selectedMatter.lastUpdate },
                { label: 'Langkah berikutnya', value: selectedMatter.nextStep },
                { label: 'Progres', value: `${selectedMatter.progressPercent}%` },
              ]}
            />
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-soft)', lineHeight: 1.7 }}>
              {selectedMatter.clientVisibleSummary}
            </p>
            <div className="list-plain" style={{ marginTop: 'var(--s-3)' }}>
              {clientProgressNotes
                .filter((n) => n.matterId === selectedMatter.id && n.approval === 'disetujui')
                .map((n) => (
                  <li key={n.id}>
                    <div>
                      <strong>{n.title}</strong>
                      <div className="inline-note">{n.authorLabel} · {formatDateShort(n.createdAt)}</div>
                      <p style={{ marginTop: 4, fontSize: 'var(--text-sm)', color: 'var(--ink-soft)' }}>{n.body}</p>
                    </div>
                  </li>
                ))}
            </div>
          </>
        ) : null}
      </Modal>

      {/* Modal: Detail Tagihan */}
      <Modal
        open={!!selectedInvoice}
        onClose={() => setInvoiceModal(null)}
        title={selectedInvoice ? selectedInvoice.reference : ''}
        desc={selectedInvoice ? `Tagihan untuk ${selectedInvoice.matterRef}` : ''}
        footer={
          selectedInvoice ? (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleDownloadInvoice(selectedInvoice)}
              >
                Unduh PNG
              </button>
              <button
                type="button"
                className="btn btn-quiet btn-sm"
                onClick={() => handlePrintInvoice(selectedInvoice)}
              >
                Cetak thermal
              </button>
            </>
          ) : null
        }
      >
        {selectedInvoice ? (
          <DetailList
            items={[
              { label: 'Referensi', value: <span className="mono">{selectedInvoice.reference}</span> },
              { label: 'Klien', value: selectedInvoice.clientName },
              { label: 'Perkara', value: selectedInvoice.matterRef },
              { label: 'Nominal', value: `Rp ${selectedInvoice.amount.toLocaleString('id-ID')}` },
              {
                label: 'Status',
                value: (
                  <Badge
                    tone={
                      selectedInvoice.status === 'paid'
                        ? 'done'
                        : selectedInvoice.status === 'expired'
                          ? 'off'
                          : 'wait'
                    }
                  >
                    {selectedInvoice.status === 'paid'
                      ? 'Lunas'
                      : selectedInvoice.status === 'expired'
                        ? 'Kedaluwarsa'
                        : 'Menunggu Pembayaran'}
                  </Badge>
                ),
              },
              { label: 'Diterbitkan', value: formatDate(selectedInvoice.issuedAt) },
            ]}
          />
        ) : null}
        <Alert tone="info" title="Penting">
          Nominal yang ditampilkan adalah ilustrasi. Biaya akhir ditentukan setelah konsultasi dan
          penilaian kompleksitas.
        </Alert>
      </Modal>

      {/* Modal: Detail Jadwal/Dokumen */}
      <Modal
        open={!!selectedSchedule}
        onClose={() => setScheduleModal(null)}
        title={selectedSchedule ? selectedSchedule.title : ''}
        desc={selectedSchedule ? selectedSchedule.reference : ''}
      >
        {selectedSchedule ? (
          <DetailList
            items={[
              { label: 'Mode', value: selectedSchedule.mode === 'online' ? 'Daring' : 'Kantor' },
              { label: 'Waktu', value: `${formatDate(selectedSchedule.scheduledAt.slice(0, 10))} ${selectedSchedule.scheduledAt.slice(11, 16)}` },
              { label: 'Durasi', value: `${selectedSchedule.durationMinutes} menit` },
              { label: 'Lokasi', value: selectedSchedule.locationLabel },
              { label: 'Status', value: <Badge tone={(appointmentStatusMap[selectedSchedule.status] ?? { tone: 'off' }).tone}>{(appointmentStatusMap[selectedSchedule.status] ?? { label: selectedSchedule.status }).label}</Badge> },
              { label: 'PIC', value: selectedSchedule.PIC },
            ]}
          />
        ) : null}
      </Modal>

      {/* Modal: Konfirmasi Keluar Akun */}
      <Modal
        open={logoutModal}
        onClose={() => setLogoutModal(false)}
        title="Keluar dari profil?"
        desc="Anda akan keluar dari sesi demo. Data contoh tidak tersimpan."
        footer={
          <>
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => setLogoutModal(false)}>
              Batal
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
              <LogOut size={14} aria-hidden="true" /> Keluar
            </button>
          </>
        }
      >
        <Alert tone="warn" title="Perhatian">
          Ini adalah prototype. Keluar hanya mengubah tampilan simulasi, bukan keamanan sungguhan.
        </Alert>
      </Modal>
    </>
  )
}
