import { Check, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Alert, Badge, CardHead } from '../../components/ui'
import { useSession } from '../../context/SessionContext'
import {
  activityFeed,
  adminTasks,
  payments,
} from '../../data/operations'
import { internalNotes } from '../../data/internal-notes'
import { advocates } from '../../data/team'
import { appointmentStatusMap, consultationStatusMap, matterStatusMap, priorityMap } from '../../lib/status'
import { formatDate, formatIdr } from '../../lib/i18n'
import { adminPath } from '../../lib/adminRoutes'
import { AdminHead } from './shared'
import { MagicBento } from '../../components/admin/MagicBento'
import { checkDemoMode } from '../../lib/demo'
import { useAdminMatters, useAdminConsultations, useAdminAppointments } from '../../lib/adminOps'
import { useAdminClients } from '../../lib/adminCrud'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'

export default function AdminDashboard() {
  const { activeRole } = useSession()
  const { rows: matters, state: rtState } = useAdminMatters()
  const { rows: consultationRequests } = useAdminConsultations()
  const { rows: appointments } = useAdminAppointments()
  const { rows: clientRows } = useAdminClients()
  const [demo, setDemo] = useState<{ active: boolean; reason: string } | null>(null)

  useEffect(() => {
    checkDemoMode().then(setDemo)
  }, [])

  const activeMatters = matters.filter((m) => m.status !== 'selesai' && m.status !== 'dibatalkan')
  const newMatters = matters.filter((m) => m.status === 'baru')
  const openConsultations = consultationRequests.filter(
    (c) => c.status === 'baru' || c.status === 'menunggu-konfirmasi',
  )
  const pendingPayments = payments.filter(
    (p) => p.status === 'menunggu-verifikasi' || p.status === 'belum-dibayar' || p.status === 'sebagian',
  )
  const upcoming = appointments
    .filter((a) => a.status === 'terjadwal' || a.status === 'menunggu-konfirmasi')
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
  const availableAdvocates = advocates.filter((a) => a.availability === 'tersedia')

  const metrics = [
    { label: 'Perkara aktif', value: String(activeMatters.length), hint: `${newMatters.length} perkara baru menunggu penugasan` },
    { label: 'Permintaan konsultasi', value: String(openConsultations.length), hint: 'Baru & menunggu konfirmasi' },
    { label: 'Klien demo', value: String(clientRows.length), hint: 'Data fiktif prototype' },
    { label: 'Pembayaran perlu dicek', value: String(pendingPayments.length), hint: 'Verifikasi manual oleh staf' },
  ]

  const metricItems = metrics.map((m) => ({ id: m.label, ...m }))

  return (
    <>
      <AdminHead
        title="Ringkasan operasional"
        desc="Gambaran pekerjaan harian tim: konsultasi masuk, perkara berjalan, jadwal, dan pembayaran manual."
      >
      </AdminHead>

      {demo?.active && (
        <Alert tone="warn" title="Mode demo lokal">
          Dashboard menampilkan data simulasi karena tabel pelanggan belum tersedia ({demo.reason}). Gunakan SH-1001,
          SH-1002, atau SH-1003 untuk uji coba prototipe.
        </Alert>
      )}

      <MagicBento items={metricItems} />
      <div className="cluster" style={{ marginBottom: 'var(--s-4)' }}>
        <RealtimeBadge state={rtState} />
        <span className="inline-note">Perkara · konsultasi · jadwal · klien tersinkron dari Supabase.</span>
      </div>

      <div className="admin-columns">
        <div className="stack-lg">
          <div className="admin-table-card">
            <CardHead
              title="Perkara terbaru"
              desc="Status dan advokat penanggung jawab. Seluruh data simulasi."
              action={
                <Link className="btn btn-link btn-sm" to={adminPath('perkara')}>
                  Semua perkara
                </Link>
              }
            />
            <div className="table-wrap">
              <table className="data-table responsive">
                <thead>
                  <tr>
                    <th scope="col">Referensi</th>
                    <th scope="col">Perkara</th>
                    <th scope="col">Status</th>
                    <th scope="col">Advokat</th>
                  </tr>
                </thead>
                <tbody>
                  {matters.slice(0, 5).map((matter) => {
                    const status = matterStatusMap[matter.status]
                    const adv = advocates.find((a) => a.id === matter.advocateId)
                    const client = clientRows.find((c) => c.id === matter.clientId)
                    return (
                      <tr key={matter.id}>
                        <td data-label="Referensi">
                          <span className="cell-ref">{matter.reference}</span>
                        </td>
                        <td data-label="Perkara">
                          <strong>{matter.title}</strong>
                          <div className="cell-ref">{client?.displayName}</div>
                        </td>
                        <td data-label="Status">
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </td>
                        <td data-label="Advokat">{adv?.displayName ?? 'Belum ditugaskan'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="admin-table-card">
            <CardHead
              title="Permintaan konsultasi masuk"
              desc="Perlu ditinjau admin pelayanan."
              action={
                <Link className="btn btn-link btn-sm" to={adminPath('permintaan')}>
                  Semua permintaan
                </Link>
              }
            />
            <div className="table-wrap">
              <table className="data-table responsive">
                <thead>
                  <tr>
                    <th scope="col">Referensi</th>
                    <th scope="col">Pemohon</th>
                    <th scope="col">Saluran</th>
                    <th scope="col">Status</th>
                    <th scope="col">Masuk</th>
                  </tr>
                </thead>
                <tbody>
                  {consultationRequests.slice(0, 4).map((req) => {
                    const status = consultationStatusMap[req.status]
                    return (
                      <tr key={req.id}>
                        <td data-label="Referensi">
                          <span className="cell-ref">{req.reference}</span>
                        </td>
                        <td data-label="Pemohon">
                          <strong>{req.contactLabel}</strong>
                          <div className="cell-ref">{req.situation}</div>
                        </td>
                        <td data-label="Saluran" style={{ textTransform: 'capitalize' }}>
                          {req.contactChannel}
                        </td>
                        <td data-label="Status">
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </td>
                        <td data-label="Masuk">{formatDate(req.submittedAt)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <aside className="stack-sm">
          <div className="card">
            <CardHead title="Tugas hari ini" desc="Checklist simulasi." />
            <div className="card-body stack-sm">
              {adminTasks.map((task) => (
                <div className={`task-item${task.done ? ' is-done' : ''}`} key={task.id}>
                  <span aria-hidden="true">{task.done ? <Check size={14} /> : <Circle size={12} />}</span>
                  <div>
                    <div className="task-title">{task.title}</div>
                    <div className="task-meta">
                      {task.owner} · {task.dueLabel}
                    </div>
                  </div>
                  <Badge tone={priorityMap[task.priority].tone}>{priorityMap[task.priority].label}</Badge>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <CardHead title="Jadwal mendatang" desc="Konsultasi dan pertemuan." />
            <div className="card-body stack-sm">
              {upcoming.map((appt) => {
                const status = appointmentStatusMap[appt.status]
                return (
                  <div key={appt.id}>
                    <div className="kv-line" style={{ justifyContent: 'space-between' }}>
                      <strong>{formatDate(appt.scheduledAt)}</strong>
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </div>
                    <p className="inline-note">{appt.title}</p>
                    <p className="inline-note">
                      {appt.mode === 'online' ? 'Daring' : 'Di kantor'} · {appt.PIC}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="card">
            <CardHead
              title="Aktivitas terbaru"
              desc="Catatan operasional internal."
            />
            <div className="card-body">
              <div className="activity-list">
                {activityFeed.map((item) => (
                  <div className="activity-item" key={item.id}>
                    <span className={`activity-dot tone-${item.tone}`} aria-hidden="true" />
                    <div>
                      <strong>{item.actor}</strong> {item.action}{' '}
                      <span className="cell-ref">{item.target}</span>
                      <span className="activity-time">{item.at}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <CardHead title="Ringkasan cepat" desc="Untuk role simulasi aktif." />
            <div className="card-body stack-sm">
              <div className="kv-line" style={{ justifyContent: 'space-between' }}>
                <span>Advokat tersedia</span>
                <strong>
                  {availableAdvocates.length} / {advocates.length}
                </strong>
              </div>
              <div className="kv-line" style={{ justifyContent: 'space-between' }}>
                <span>Catatan internal aktif</span>
                <strong>{internalNotes.length}</strong>
              </div>
              <div className="kv-line" style={{ justifyContent: 'space-between' }}>
                <span>Nilai pembayaran ilustrasi</span>
                <strong>{formatIdr(payments.reduce((sum, p) => sum + p.amount, 0))}</strong>
              </div>
              <p className="inline-note">
                Role aktif: <strong>{activeRole}</strong>. Role hanya mengubah tampilan menu dan aksi.
                Catatan internal hanya tampil di area dashboard, tidak pernah di portal klien.
              </p>
              <Link className="btn btn-secondary btn-sm" to={adminPath('penugasan')}>
                Buka penugasan advokat
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}
