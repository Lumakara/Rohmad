/**
 * Section "Permintaan" gabungan: permintaan konsultasi + tiket layanan.
 * Sumber data: GET /admin/requests (kolom `kind` = 'konsultasi' | 'tiket').
 */
import { useMemo, useState } from 'react'
import { Badge, CardHead, EmptyState, Field, Modal } from '../../components/ui'
import { AdminHead, RoleGate } from './shared'
import { useAdminRequests } from '../../lib/adminCrud'
import { apiAdminTicketsUpdate, apiAdminTicketsDelete, apiAdminConsultationsUpdate, apiAdminConsultationsDelete } from '../../lib/api'
import type { AdminRequestRow } from '../../lib/adminCrud'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'

const kindLabel: Record<AdminRequestRow['kind'], string> = {
  konsultasi: 'Konsultasi',
  tiket: 'Tiket',
}

type Tone = 'new' | 'wait' | 'progress' | 'info' | 'done' | 'off' | 'danger' | 'brand'

const statusTone: Record<string, Tone> = {
  baru: 'info',
  'menunggu-konfirmasi': 'wait',
  terjadwal: 'progress',
  selesai: 'done',
  dibatalkan: 'off',
  Menunggu: 'info',
  Diproses: 'progress',
  Review: 'info',
  Selesai: 'done',
}

const kindFilters = ['semua', 'konsultasi', 'tiket'] as const

export default function AdminPermintaan() {
  const { rows, loading, lastError, refresh } = useAdminRequests()
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<(typeof kindFilters)[number]>('semua')
  const [openRow, setOpenRow] = useState<AdminRequestRow | null>(null)
  const [newStatus, setNewStatus] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<AdminRequestRow | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      const matchKind = kind === 'semua' || r.kind === kind
      const matchQuery =
        !q ||
        r.reference.toLowerCase().includes(q) ||
        r.clientName.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q)
      return matchKind && matchQuery
    })
  }, [rows, query, kind])

  const openEdit = (row: AdminRequestRow) => {
    setOpenRow(row)
    setNewStatus(row.status)
    setConfirmDelete(null)
  }

  const openDelete = (row: AdminRequestRow) => {
    setConfirmDelete(row)
    setOpenRow(null)
  }

  const saveStatus = async () => {
    if (!openRow) return
    try {
      if (openRow.kind === 'konsultasi') {
        await apiAdminConsultationsUpdate(Number(openRow.id), { status: newStatus })
      } else {
        await apiAdminTicketsUpdate(Number(openRow.id), { status: newStatus })
      }
      setOpenRow(null)
      void refresh()
    } catch (e) {
      alert('Gagal menyimpan status: ' + (e instanceof Error ? e.message : String(e)))
    }
  }

  const doDelete = async () => {
    if (!confirmDelete) return
    try {
      if (confirmDelete.kind === 'konsultasi') {
        await apiAdminConsultationsDelete(Number(confirmDelete.id))
      } else {
        await apiAdminTicketsDelete(Number(confirmDelete.id))
      }
      setConfirmDelete(null)
      void refresh()
    } catch (e) {
      alert('Gagal menghapus: ' + (e instanceof Error ? e.message : String(e)))
    }
  }

  return (
    <>
      <AdminHead title="Permintaan" desc="Gabungan permintaan konsultasi dan tiket layanan. Satu daftar, satu tindak lanjut." />
      <RoleGate roles={['super-admin', 'admin-layanan', 'advokat', 'staf-admin']} module="permintaan">
        <div className="admin-table-card">
          <CardHead
            title="Daftar permintaan"
            desc={`${filtered.length} dari ${rows.length} permintaan ditampilkan.`}
            action={<RealtimeBadge state={lastError ? 'demo' : 'live'} />}
          />
          <div className="table-toolbar">
            <div className="grow">
              <label className="visually-hidden" htmlFor="req-search">Cari permintaan</label>
              <input
                id="req-search"
                className="input"
                type="search"
                placeholder="Cari referensi, pemohon, atau subjek…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div>
              <label className="visually-hidden" htmlFor="req-kind">Filter jenis</label>
              <select
                id="req-kind"
                className="select"
                value={kind}
                onChange={(e) => setKind(e.target.value as (typeof kindFilters)[number])}
              >
                {kindFilters.map((k) => (
                  <option key={k} value={k}>
                    {k === 'semua' ? 'Semua jenis' : kindLabel[k]}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn btn-secondary btn-sm" type="button" onClick={() => void refresh()}>
              Muat ulang
            </button>
          </div>

          {loading ? (
            <EmptyState title="Memuat…" body="Mengambil permintaan dari backend." />
          ) : lastError ? (
            <EmptyState title="Gagal memuat permintaan" body={lastError} />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="Tidak ada permintaan yang cocok"
              body="Ubah kata kunci atau filter jenis untuk melihat permintaan lain."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table responsive">
                <thead>
                  <tr>
                    <th scope="col">Referensi</th>
                    <th scope="col">Jenis</th>
                    <th scope="col">Pemohon</th>
                    <th scope="col">Subjek</th>
                    <th scope="col">Saluran</th>
                    <th scope="col">Status</th>
                    <th scope="col">Masuk</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr key={`${row.kind}-${row.id}`}>
                      <td data-label="Referensi"><span className="cell-ref">{row.reference}</span></td>
                      <td data-label="Jenis">{kindLabel[row.kind]}</td>
                      <td data-label="Pemohon"><strong>{row.clientName}</strong></td>
                      <td data-label="Subjek">{row.subject}</td>
                      <td data-label="Saluran" style={{ textTransform: 'capitalize' }}>{row.contactChannel}</td>
                      <td data-label="Status">
                        <Badge tone={statusTone[row.status] ?? 'neutral'}>{row.status}</Badge>
                      </td>
                      <td data-label="Masuk">{row.createdAt ? new Date(row.createdAt).toLocaleDateString('id-ID') : '—'}</td>
                      <td data-label="Aksi">
                        <div className="btn-group">
                          <button className="btn btn-secondary btn-sm" type="button" onClick={() => openEdit(row)}>
                            Ubah status
                          </button>
                          <button className="btn btn-danger btn-sm" type="button" onClick={() => openDelete(row)}>
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </RoleGate>

      {openRow && (
        <Modal open={!!openRow} onClose={() => setOpenRow(null)} title={`Ubah status ${kindLabel[openRow.kind]}`} desc={openRow.reference}>
          <Field id="permintaan-status" label="Status baru" required>
            <select
              id="permintaan-status"
              className="input"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              <option value="baru">Baru</option>
              <option value="menunggu-konfirmasi">Menunggu Konfirmasi</option>
              <option value="terjadwal">Terjadwal</option>
              <option value="selesai">Selesai</option>
              <option value="dibatalkan">Dibatalkan</option>
            </select>
          </Field>
          <>
            <button className="btn btn-secondary" type="button" onClick={() => setOpenRow(null)}>
              Batal
            </button>
            <button className="btn btn-primary" type="button" onClick={saveStatus}>
              Simpan status
            </button>
          </>
        </Modal>
      )}

      {confirmDelete && (
        <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Hapus permintaan" desc={`Yakin hapus ${kindLabel[confirmDelete.kind]} "${confirmDelete.reference}"?`}>
          <>
            <button className="btn btn-secondary" type="button" onClick={() => setConfirmDelete(null)}>
              Batal
            </button>
            <button className="btn btn-danger" type="button" onClick={doDelete}>
              Hapus permanen
            </button>
          </>
        </Modal>
      )}
    </>
  )
}
