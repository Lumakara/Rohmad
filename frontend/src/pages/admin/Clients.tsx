/**
 * CRUD Klien (Putaran 20B).
 * - Tambah / edit / hapus lewat drawer.
 * - Hapus wajib konfirmasi drawer + cek keterkaitan tiket SH-XXXX aktif
 *   (diblokir bila tiket masih berjalan, dengan daftar kode terkait).
 * Sumber data: useAdminClients (Supabase + realtime, fallback lokal).
 */
import { useMemo, useState } from 'react'
import { Pencil, Plus, Trash2, TriangleAlert, Users } from 'lucide-react'
import { Badge, CardHead, EmptyState, Field } from '../../components/ui'
import { Drawer } from '../../components/admin/AdminWidgets'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'
import { useSession } from '../../context/SessionContext'
import { formatDate } from '../../lib/i18n'
import { linkedTickets, useAdminClients, type AdminClientRow } from '../../lib/adminCrud'
import { useTickets } from '../../lib/monitorData'
import { play } from '../../lib/sound'
import { AdminHead, RoleGate } from './shared'

/**
 * Referensi klien: RM + 4 digit acak, tidak memakai data pribadi dan tidak
 * bisa ditebak. Dijamin unik terhadap baris yang sudah ada.
 */
const makeReference = (taken: string[]) => {
  const used = new Set(taken)
  for (;;) {
    const ref = `RM${String(Math.floor(Math.random() * 9000) + 1000)}`
    if (!used.has(ref)) return ref
  }
}

const blank = (taken: string[]): AdminClientRow => ({
  id: `cli-new-${Date.now()}`,
  reference: makeReference(taken),
  displayName: '',
  type: 'individu',
  clientSince: new Date().toISOString().slice(0, 10),
  accountEmailLabel: '',
  activeMatters: 0,
})

export default function AdminClients() {
  const { pushToast } = useSession()
  const { rows, state, loading, lastError, save, remove } = useAdminClients()
  const { rows: tickets } = useTickets()
  const [query, setQuery] = useState('')
  const [type, setType] = useState<'semua' | AdminClientRow['type']>('semua')
  const [draft, setDraft] = useState<AdminClientRow | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<AdminClientRow | null>(null)
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((c) => {
      const matchType = type === 'semua' || c.type === type
      const matchQuery =
        !q ||
        c.displayName.toLowerCase().includes(q) ||
        c.reference.toLowerCase().includes(q) ||
        c.accountEmailLabel.toLowerCase().includes(q)
      return matchType && matchQuery
    })
  }, [rows, query, type])

  const openNew = () => {
    setDraft(blank(rows.map((r) => r.reference)))
    setIsNew(true)
    setError('')
  }

  const openEdit = (row: AdminClientRow) => {
    setDraft({ ...row })
    setIsNew(false)
    setError('')
  }

  const submit = async () => {
    if (!draft) return
    if (draft.displayName.trim().length < 3) return setError('Nama klien minimal 3 karakter.')
    if (!/^[A-Z]{2,6}-?[0-9A-Z]{4,12}$/i.test(draft.reference.trim()))
      return setError('Referensi harus berformat RM1234 (2–6 huruf diikuti 4–12 angka/huruf).')
    const res = await save(draft)
    if (!res.ok) return setError(res.error)
    play('success')
    pushToast('success', isNew ? 'Klien baru ditambahkan.' : 'Data klien diperbarui.')
    setDraft(null)
  }

  const onDelete = async () => {
    if (!confirmDelete) return
    const res = await remove(confirmDelete.id)
    if (!res.ok) {
      pushToast('danger', `Gagal menghapus: ${res.error}`)
      return
    }
    play('close')
    pushToast('success', `Klien ${confirmDelete.displayName} dihapus.`)
    setConfirmDelete(null)
  }

  const related = confirmDelete ? linkedTickets(confirmDelete, tickets) : []

  return (
    <>
      <AdminHead title="Klien" desc="Data klien dan keterkaitannya dengan perkara, jadwal, dan tiket layanan.">
        <button type="button" className="btn btn-cta btn-sm" onClick={openNew}>
          <Plus size={14} aria-hidden="true" /> Tambah klien
        </button>
      </AdminHead>

      <RoleGate roles={['super-admin', 'admin-layanan', 'advokat', 'staf-admin']} module="klien">
        <div className="admin-table-card">
          <CardHead
            title="Daftar klien"
            desc={`${filtered.length} dari ${rows.length} klien.`}
            action={<RealtimeBadge state={state} />}
          />
          {lastError ? (
            <p className="inline-note" role="note">
              Supabase tidak dapat dibaca ({lastError}); memakai data lokal.
            </p>
          ) : null}
          <div className="table-toolbar">
            <div className="grow">
              <label className="visually-hidden" htmlFor="cli-search">
                Cari klien
              </label>
              <input
                id="cli-search"
                className="input"
                type="search"
                placeholder="Cari nama, referensi, atau email placeholder…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div>
              <label className="visually-hidden" htmlFor="cli-type">
                Filter tipe klien
              </label>
              <select
                id="cli-type"
                className="select"
                value={type}
                onChange={(e) => setType(e.target.value as 'semua' | AdminClientRow['type'])}
              >
                <option value="semua">Semua tipe</option>
                <option value="individu">Individu</option>
                <option value="badan-usaha">Badan usaha</option>
              </select>
            </div>
          </div>

          {loading ? (
            <p className="inline-note">Memuat data klien…</p>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="Tidak ada klien yang cocok"
              body="Ubah kata kunci, filter tipe, atau tambahkan klien baru."
              action={
                <button type="button" className="btn btn-cta" onClick={openNew}>
                  Tambah klien
                </button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table responsive">
                <thead>
                  <tr>
                    <th scope="col">Referensi</th>
                    <th scope="col">Nama</th>
                    <th scope="col">Tipe</th>
                    <th scope="col">Klien sejak</th>
                    <th scope="col">Perkara aktif</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((client) => (
                    <tr key={client.id}>
                      <td data-label="Referensi">
                        <span className="cell-ref">{client.reference}</span>
                      </td>
                      <td data-label="Nama">
                        <strong>{client.displayName}</strong>
                        <div className="cell-ref">{client.accountEmailLabel || '—'}</div>
                      </td>
                      <td data-label="Tipe">
                        <Badge tone={client.type === 'badan-usaha' ? 'info' : 'off'}>
                          {client.type === 'badan-usaha' ? 'Badan usaha' : 'Individu'}
                        </Badge>
                      </td>
                      <td data-label="Klien sejak">{client.clientSince ? formatDate(client.clientSince) : '—'}</td>
                      <td data-label="Perkara aktif">{client.activeMatters}</td>
                      <td data-label="Aksi">
                        <div className="cell-actions">
                          <button
                            className="btn btn-secondary btn-sm"
                            type="button"
                            aria-label={`Edit ${client.displayName}`}
                            onClick={() => openEdit(client)}
                          >
                            <Pencil size={13} aria-hidden="true" /> Edit
                          </button>
                          <button
                            className="btn btn-secondary btn-sm is-danger-quiet"
                            type="button"
                            aria-label={`Hapus ${client.displayName}`}
                            onClick={() => setConfirmDelete(client)}
                          >
                            <Trash2 size={13} aria-hidden="true" /> Hapus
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

      {/* Drawer tambah / edit */}
      <Drawer
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={isNew ? 'Tambah klien' : 'Edit klien'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setDraft(null)}>
              Batal
            </button>
            <button type="button" className="btn btn-cta" onClick={() => void submit()}>
              Simpan
            </button>
          </>
        }
      >
        {draft ? (
          <div className="stack-lg">
            <Field id="cli-ref" label="Referensi" required error={error}>
              <input
                id="cli-ref"
                className="input"
                value={draft.reference}
                onChange={(e) => setDraft({ ...draft, reference: e.target.value.toUpperCase() })}
                placeholder="RM1234"
              />
            </Field>
            <Field id="cli-name" label="Nama klien" required>
              <input
                id="cli-name"
                className="input"
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                placeholder="Nama fiktif, bukan orang nyata"
              />
            </Field>
            <Field id="cli-email" label="Email/akun (placeholder)">
              <input
                id="cli-email"
                className="input"
                value={draft.accountEmailLabel}
                onChange={(e) => setDraft({ ...draft, accountEmailLabel: e.target.value })}
                placeholder="klien.demo@contoh.invalid"
              />
            </Field>
            <div className="form-row">
              <Field id="cli-kind" label="Tipe klien">
                <select
                  id="cli-kind"
                  className="select"
                  value={draft.type}
                  onChange={(e) => setDraft({ ...draft, type: e.target.value as AdminClientRow['type'] })}
                >
                  <option value="individu">Individu</option>
                  <option value="badan-usaha">Badan usaha</option>
                </select>
              </Field>
              <Field id="cli-since" label="Klien sejak">
                <input
                  id="cli-since"
                  className="input"
                  type="date"
                  value={draft.clientSince}
                  onChange={(e) => setDraft({ ...draft, clientSince: e.target.value })}
                />
              </Field>
            </div>
            <Field id="cli-matters" label="Perkara aktif (ilustrasi)">
              <input
                id="cli-matters"
                className="input"
                type="number"
                min={0}
                value={draft.activeMatters}
                onChange={(e) => setDraft({ ...draft, activeMatters: Number(e.target.value) || 0 })}
              />
            </Field>
          </div>
        ) : null}
      </Drawer>

      {/* Drawer konfirmasi hapus + cek tiket terkait */}
      <Drawer
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Hapus klien?"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmDelete(null)}>
              Batal
            </button>
            <button
              type="button"
              className="btn btn-cta"
              disabled={related.length > 0}
              onClick={() => void onDelete()}
            >
              Hapus permanen
            </button>
          </>
        }
      >
        {confirmDelete ? (
          <div className="stack-lg">
            <p>
              Klien <strong>{confirmDelete.displayName}</strong> ({confirmDelete.reference}) akan dihapus dari
              daftar. Tindakan ini tidak bisa dibatalkan.
            </p>
            {related.length > 0 ? (
              <div className="warning-strip" role="alert">
                <div>
                  <strong>
                    <TriangleAlert size={14} aria-hidden="true" /> Diblokir: tiket aktif masih terkait
                  </strong>
                  <p style={{ marginTop: 'var(--s-2)' }}>
                    Selesaikan atau lepaskan tiket berikut dulu:{' '}
                    {related.map((t) => (
                      <span key={t.customerCode} className="cell-ref" style={{ marginRight: 8 }}>
                        {t.customerCode}
                      </span>
                    ))}
                  </p>
                </div>
              </div>
            ) : (
              <p className="inline-note">
                <Users size={13} aria-hidden="true" /> Tidak ada tiket aktif terkait. Klien aman dihapus.
              </p>
            )}
          </div>
        ) : null}
      </Drawer>
    </>
  )
}
