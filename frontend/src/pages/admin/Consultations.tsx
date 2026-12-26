import { useMemo, useState } from 'react'
import { Badge, CardHead, EmptyState, Field, Modal } from '../../components/ui'
import { useSession } from '../../context/SessionContext'
import { clients } from '../../data/operations'
import { serviceCategories } from '../../data/services'
import { consultationStatusMap } from '../../lib/status'
import { formatDate } from '../../lib/i18n'
import { AdminHead, RoleGate } from './shared'
import { useAdminConsultations } from '../../lib/adminOps'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'
import type { ConsultationRequest, ConsultationStatus } from '../../data/types'

const statusFilters: (ConsultationStatus | 'semua')[] = [
  'semua',
  'baru',
  'menunggu-konfirmasi',
  'terjadwal',
  'selesai',
  'dibatalkan',
]

export default function AdminConsultations() {
  const { pushToast } = useSession()
  const { rows, state, save } = useAdminConsultations()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ConsultationStatus | 'semua'>('semua')
  const [selected, setSelected] = useState<ConsultationRequest | null>(null)
  const [nextStatus, setNextStatus] = useState<ConsultationStatus>('baru')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      const matchStatus = status === 'semua' || r.status === status
      const matchQuery =
        !q ||
        r.reference.toLowerCase().includes(q) ||
        r.contactLabel.toLowerCase().includes(q) ||
        r.situation.toLowerCase().includes(q)
      return matchStatus && matchQuery
    })
  }, [rows, query, status])

  const openDetail = (row: ConsultationRequest) => {
    setSelected(row)
    setNextStatus(row.status)
  }

  const saveStatus = async () => {
    if (!selected) return
    const res = await save(selected.id, nextStatus)
    if (res.ok) {
      pushToast('success', `Status ${selected.reference} diubah menjadi ${consultationStatusMap[nextStatus].label}.`)
      setSelected(null)
    } else {
      pushToast('danger', `Gagal menyimpan status: ${res.error}`)
    }
  }

  const categoryName = (id: string) => serviceCategories.find((c) => c.id === id)?.name ?? id

  return (
    <>
      <AdminHead
        title="Permintaan konsultasi"
        desc="Tinjau pertanyaan awal dari calon klien, lalu tentukan tindak lanjut. Status tersimpan ke dashboard."
      >
      </AdminHead>

      <RoleGate roles={['super-admin', 'admin-layanan', 'advokat', 'staf-admin']} module="permintaan">
        <div className="admin-table-card">
          <CardHead
            title="Daftar permintaan"
            desc={`${filtered.length} dari ${rows.length} permintaan ditampilkan.`}
            action={<RealtimeBadge state={state} />}
          />
          <div className="table-toolbar">
            <div className="grow">
              <label className="visually-hidden" htmlFor="cns-search">
                Cari permintaan konsultasi
              </label>
              <input
                id="cns-search"
                className="input"
                type="search"
                placeholder="Cari referensi, pemohon, atau situasi…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div>
              <label className="visually-hidden" htmlFor="cns-status">
                Filter status
              </label>
              <select
                id="cns-status"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as ConsultationStatus | 'semua')}
              >
                {statusFilters.map((s) => (
                  <option key={s} value={s}>
                    {s === 'semua' ? 'Semua status' : consultationStatusMap[s].label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {filtered.length === 0 ? (
            <EmptyState
              title="Tidak ada permintaan yang cocok"
              body="Ubah kata kunci atau filter status untuk melihat permintaan lain."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table responsive">
                <thead>
                  <tr>
                    <th scope="col">Referensi</th>
                    <th scope="col">Pemohon</th>
                    <th scope="col">Kategori</th>
                    <th scope="col">Saluran</th>
                    <th scope="col">Status</th>
                    <th scope="col">Masuk</th>
                    <th scope="col" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => {
                    const badge = consultationStatusMap[row.status]
                    return (
                      <tr key={row.id}>
                        <td data-label="Referensi">
                          <span className="cell-ref">{row.reference}</span>
                        </td>
                        <td data-label="Pemohon">
                          <strong>{row.contactLabel}</strong>
                          <div className="cell-ref">{row.situation}</div>
                        </td>
                        <td data-label="Kategori">{categoryName(row.categoryId)}</td>
                        <td data-label="Saluran" style={{ textTransform: 'capitalize' }}>
                          {row.contactChannel}
                        </td>
                        <td data-label="Status">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                        </td>
                        <td data-label="Masuk">{formatDate(row.submittedAt)}</td>
                        <td data-label="Aksi">
                          <div className="cell-actions">
                            <button className="btn btn-secondary btn-sm" type="button" onClick={() => openDetail(row)}>
                              Detail
                            </button>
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
          open={Boolean(selected)}
          onClose={() => setSelected(null)}
          title={selected ? `Permintaan ${selected.reference}` : ''}
          desc={selected ? `${selected.contactLabel} · masuk ${formatDate(selected.submittedAt)}` : undefined}
          footer={
            <>
              <button className="btn btn-secondary" type="button" onClick={() => setSelected(null)}>
                Batal
              </button>
              <button className="btn btn-primary" type="button" onClick={saveStatus}>
                Simpan status
              </button>
            </>
          }
        >
          {selected ? (
            <>
              <dl className="detail-list">
                <div>
                  <dt>Kategori kebutuhan</dt>
                  <dd>{categoryName(selected.categoryId)}</dd>
                </div>
                <div>
                  <dt>Saluran awal</dt>
                  <dd style={{ textTransform: 'capitalize' }}>{selected.contactChannel}</dd>
                </div>
                <div>
                  <dt>Ringkasan situasi</dt>
                  <dd>{selected.situation}</dd>
                </div>
                <div>
                  <dt>Jumlah klien demo terdaftar (ilustrasi)</dt>
                  <dd>{clients.length}</dd>
                </div>
              </dl>
              <div style={{ marginTop: 'var(--s-5)' }}>
                <Field
                  id="cns-next"
                  label="Ubah status tindak lanjut"
                  hint="Perubahan status tersimpan ke dashboard dan tidak mengirim notifikasi."
                >
                  <select
                    id="cns-next"
                    className="select"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ConsultationStatus)}
                  >
                    {statusFilters
                      .filter((s): s is ConsultationStatus => s !== 'semua')
                      .map((s) => (
                        <option key={s} value={s}>
                          {consultationStatusMap[s].label}
                        </option>
                      ))}
                  </select>
                </Field>
              </div>
            </>
          ) : null}
        </Modal>
      </RoleGate>
    </>
  )
}
