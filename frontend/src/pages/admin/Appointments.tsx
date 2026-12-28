import { useState } from 'react'
import { Badge, CardHead, EmptyState, Field, Modal } from '../../components/ui'
import { useSession } from '../../context/SessionContext'
import { clients, matters } from '../../data/operations'
import { appointmentStatusMap } from '../../lib/status'
import { formatDateTime } from '../../lib/i18n'
import { isBlank } from '../../lib/validation'
import { useAdminAppointments } from '../../lib/adminOps'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'
import { AdminHead, RoleGate } from './shared'
import type { Appointment } from '../../data/types'

export default function AdminAppointments() {
  const { activeRole, pushToast } = useSession()
  const { rows, state, create, confirm } = useAdminAppointments()
  const [filter, setFilter] = useState<'semua' | Appointment['status']>('semua')
  const [modalOpen, setModalOpen] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    matterId: '',
    title: '',
    mode: 'online' as Appointment['mode'],
    scheduledAt: '',
    durationMinutes: '30',
  })

  const canEdit = activeRole === 'super-admin' || activeRole === 'admin-layanan' || activeRole === 'staf-admin'
  const filtered = rows.filter((a) => filter === 'semua' || a.status === filter)
  const sorted = [...filtered].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))

  const confirmAppointment = async (id: string) => {
    const res = await confirm(id)
    pushToast(res.ok ? 'success' : 'danger', res.ok ? 'Jadwal dikonfirmasi. Tidak ada undangan kalender yang dikirim.' : `Gagal: ${res.error}`)
  }

  const createAppointment = async () => {
    const next: Record<string, string> = {}
    if (!form.matterId) next.matterId = 'Pilih perkara terkait.'
    if (isBlank(form.title)) next.title = 'Judul pertemuan wajib diisi.'
    if (isBlank(form.scheduledAt)) next.scheduledAt = 'Tanggal dan jam wajib diisi.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const matter = matters.find((m) => m.id === form.matterId)
    if (!matter) return
    const res = await create({
      matterId: matter.id,
      clientId: matter.clientId,
      title: form.title.trim(),
      mode: form.mode,
      scheduledAt: form.scheduledAt,
      durationMinutes: Number(form.durationMinutes) || 30,
      locationLabel: form.mode === 'online' ? 'Pertemuan daring' : 'Ruang rapat kantor',
      status: 'menunggu-konfirmasi',
      PIC: 'Admin Pelayanan Demo 1',
    })
    if (!res.ok) {
      pushToast('danger', `Gagal menyimpan jadwal: ${res.error}`)
      return
    }
    setModalOpen(false)
    setForm({ matterId: '', title: '', mode: 'online', scheduledAt: '', durationMinutes: '30' })
    pushToast('success', `Jadwal ${res.data?.reference} ditambahkan.`)
  }

  return (
    <>
      <AdminHead
        title="Jadwal"
        desc="Kelola jadwal konsultasi dan pertemuan. Jadwal tersimpan ke dashboard, tidak terhubung ke kalender."
      >
        {canEdit ? (
          <button className="btn btn-primary btn-sm" type="button" onClick={() => setModalOpen(true)}>
            Tambah jadwal
          </button>
        ) : null}
      </AdminHead>

      <RoleGate roles={['super-admin', 'admin-layanan', 'advokat', 'staf-admin']} module="jadwal">
        <div className="admin-table-card">
          <CardHead
            title="Daftar jadwal"
            desc={`${sorted.length} dari ${rows.length} jadwal ditampilkan.`}
            action={<RealtimeBadge state={state} />}
          />
          <div className="table-toolbar">
            <div className="chip-row">
              {(['semua', 'terjadwal', 'menunggu-konfirmasi', 'selesai', 'dibatalkan'] as const).map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    className="chip"
                    aria-pressed={filter === status}
                    onClick={() => setFilter(status)}
                  >
                    {status === 'semua' ? 'Semua' : appointmentStatusMap[status].label}
                    <span className="chip-count">
                      {status === 'semua' ? rows.length : rows.filter((r) => r.status === status).length}
                    </span>
                  </button>
                ),
              )}
            </div>
          </div>

          {sorted.length === 0 ? (
            <EmptyState
              title="Tidak ada jadwal pada filter ini"
              body="Pilih filter lain atau tambahkan jadwal baru."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table responsive">
                <thead>
                  <tr>
                    <th scope="col">Referensi</th>
                    <th scope="col">Waktu</th>
                    <th scope="col">Pertemuan</th>
                    <th scope="col">Perkara / Klien</th>
                    <th scope="col">Status</th>
                    <th scope="col" />
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((appt) => {
                    const badge = appointmentStatusMap[appt.status]
                    const matter = matters.find((m) => m.id === appt.matterId)
                    const client = clients.find((c) => c.id === appt.clientId)
                    return (
                      <tr key={appt.id}>
                        <td data-label="Referensi">
                          <span className="cell-ref">{appt.reference}</span>
                        </td>
                        <td data-label="Waktu">
                          <strong>{formatDateTime(appt.scheduledAt)}</strong>
                          <div className="cell-ref">{appt.durationMinutes} menit</div>
                        </td>
                        <td data-label="Pertemuan">
                          <strong>{appt.title}</strong>
                          <div className="cell-ref">
                            {appt.mode === 'online' ? 'Daring' : 'Di kantor'} · {appt.locationLabel}
                          </div>
                        </td>
                        <td data-label="Perkara / Klien">
                          <span className="cell-ref">{matter?.reference}</span>
                          <div className="cell-ref">{client?.displayName}</div>
                        </td>
                        <td data-label="Status">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                        </td>
                        <td data-label="Aksi">
                          <div className="cell-actions">
                            {canEdit && appt.status === 'menunggu-konfirmasi' ? (
                              <button
                                className="btn btn-secondary btn-sm"
                                type="button"
                                onClick={() => confirmAppointment(appt.id)}
                              >
                                Konfirmasi
                              </button>
                            ) : (
                              <span className="cell-ref">{appt.PIC}</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Tambah jadwal"
          desc="Jadwal tersimpan ke dashboard dan tidak dikirim ke kalender."
          footer={
            <>
              <button className="btn btn-secondary" type="button" onClick={() => setModalOpen(false)}>
                Batal
              </button>
              <button className="btn btn-primary" type="button" onClick={createAppointment}>
                Simpan jadwal
              </button>
            </>
          }
        >
          <Field id="apt-matter" label="Perkara terkait" required error={errors.matterId}>
            <select
              id="apt-matter"
              className="select"
              value={form.matterId}
              onChange={(e) => setForm((f) => ({ ...f, matterId: e.target.value }))}
            >
              <option value="">Pilih perkara…</option>
              {matters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.reference} — {m.title}
                </option>
              ))}
            </select>
          </Field>
          <Field id="apt-title" label="Judul pertemuan" required error={errors.title}>
            <input
              id="apt-title"
              className="input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Contoh: Pembahasan dokumen tambahan"
            />
          </Field>
          <div className="form-row">
            <Field id="apt-mode" label="Mode pertemuan">
              <select
                id="apt-mode"
                className="select"
                value={form.mode}
                onChange={(e) => setForm((f) => ({ ...f, mode: e.target.value as Appointment['mode'] }))}
              >
                <option value="online">Daring</option>
                <option value="kantor">Di kantor</option>
              </select>
            </Field>
            <Field id="apt-duration" label="Durasi (menit)">
              <input
                id="apt-duration"
                className="input"
                type="number"
                min={15}
                step={15}
                value={form.durationMinutes}
                onChange={(e) => setForm((f) => ({ ...f, durationMinutes: e.target.value }))}
              />
            </Field>
          </div>
          <Field id="apt-date" label="Tanggal & jam" required error={errors.scheduledAt}>
            <input
              id="apt-date"
              className="input"
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
            />
          </Field>
        </Modal>
      </RoleGate>
    </>
  )
}
