/**
 * Tim & pengguna (Putaran 20B).
 * - CRUD advokat: spesialisasi 7 kategori layanan, kapasitas tiket,
 *   status aktif, avatar (URL / unggah ke rohmad-media).
 * - Kapasitas advokat dari tiket aktif + audit log tetap dipertahankan.
 */
import { useState } from 'react'
import { ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, CardHead, Field } from '../../components/ui'
import { Drawer } from '../../components/admin/AdminWidgets'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'
import { useSession } from '../../context/SessionContext'
import { demoRoles, staffMembers } from '../../data/team'
import { serviceCategories } from '../../data/services'
import { canWrite, navGroupsForRole } from '../../lib/roles'
import { useAudit, useTickets } from '../../lib/monitorData'
import { useAdminAdvocates, type AdminAdvocateRow } from '../../lib/adminCrud'
import { uploadMedia } from '../../lib/invoice'
import { play } from '../../lib/sound'
import { formatDate } from '../../lib/i18n'
import { AdminHead, RoleGate } from './shared'

/** Kapasitas advokat: beban tiket aktif per advokat + reassign cepat. */
function CapacityPanel() {
  const { rows, updateTicket } = useTickets()
  const { rows: advRows } = useAdminAdvocates()
  const { pushToast } = useSession()
  const capacity = advRows.map((a) => {
    const active = rows.filter((t) => t.assignedTo === a.displayName && t.status !== 'Selesai')
    const max = Math.max(1, a.capacity)
    return { adv: a, active, load: Math.round((active.length / max) * 100), max }
  })
  return (
    <div className="card">
      <CardHead title="Kapasitas advokat" desc="Beban tiket aktif dibanding kapasitas tiap advokat." />
      <div className="card-body capacity-list">
        {capacity.length === 0 ? <p className="inline-note">Belum ada advokat.</p> : null}
        {capacity.map(({ adv, active, load, max }) => (
          <div className="capacity-row" key={adv.id}>
            <span>
              <strong style={{ color: 'var(--ink)' }}>{adv.displayName}</strong>
              <br />
              {active.length}/{max} aktif · {adv.specialization || 'umum'}
            </span>
            <span className="capacity-bar" aria-label={`Beban ${load}%`}>
              <span style={{ width: `${Math.min(100, load)}%` }} data-full={load >= 100} />
            </span>
            <span>{load}%</span>
            {active[0] ? (
              <button
                type="button"
                className="btn-link"
                style={{ gridColumn: '1 / -1', justifySelf: 'start' }}
                onClick={async () => {
                  const res = await updateTicket(active[0].id, { assignedTo: null }, 'admin') as { ok: boolean; error?: string }
                  pushToast(res.ok ? 'success' : 'danger', res.ok ? `${active[0].customerCode} dilepas dari ${adv.displayName}.` : `Gagal: ${res.error}`)
                }}
              >
                Lepas {active[0].customerCode}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Audit log perubahan tiket, kill-switch AI, dsb. */
function AuditLogPanel() {
  const { entries } = useAudit()
  return (
    <div className="admin-table-card">
      <CardHead title="Audit log" desc="Perubahan status/toggle AI yang tercatat di browser ini." />
      <div className="table-wrap">
        <table className="data-table responsive">
          <thead>
            <tr>
              <th scope="col">Waktu</th>
              <th scope="col">Aktor</th>
              <th scope="col">Aksi</th>
              <th scope="col">Detail</th>
            </tr>
          </thead>
          <tbody>
            {entries.slice(0, 15).map((a) => (
              <tr key={a.id}>
                <td data-label="Waktu">{new Date(a.at).toLocaleString('id-ID')}</td>
                <td data-label="Aktor">{a.actor}</td>
                <td data-label="Aksi">
                  <Badge tone="brand">{a.action}</Badge>
                </td>
                <td data-label="Detail" className="cell-ref">
                  {a.detail.slice(0, 100)}
                </td>
              </tr>
            ))}
            {!entries.length ? (
              <tr>
                <td colSpan={4}>Belum ada audit. Ubah tiket atau kill-switch AI untuk mengisi log.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const blankAdvocate = (): AdminAdvocateRow => ({
  id: `adv-new-${Date.now()}`,
  displayName: '',
  initials: '',
  specialization: '',
  capacity: 6,
  isActive: true,
  avatarUrl: '',
})

function AdvocateCrud() {
  const { pushToast } = useSession()
  const { rows, state, save, remove } = useAdminAdvocates()
  const [draft, setDraft] = useState<AdminAdvocateRow | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [confirm, setConfirm] = useState<AdminAdvocateRow | null>(null)
  const [error, setError] = useState('')

  const openNew = () => {
    setDraft(blankAdvocate())
    setIsNew(true)
    setError('')
  }

  const submit = async () => {
    if (!draft) return
    if (draft.displayName.trim().length < 3) return setError('Nama advokat minimal 3 karakter.')
    const res = await save({
      ...draft,
      initials:
        draft.initials ||
        draft.displayName
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
    })
    if (!res.ok) return setError(res.error)
    play('success')
    pushToast('success', isNew ? 'Advokat ditambahkan.' : 'Data advokat diperbarui.')
    setDraft(null)
  }

  const onAvatar = async (file: File) => {
    if (!draft) return
    const res = await uploadMedia(file, 'avatars')
    setDraft({ ...draft, avatarUrl: res.url })
    pushToast('info', res.note)
  }

  return (
    <div className="admin-table-card">
      <CardHead
        title="Advokat"
        desc="Profil advokat mitra. Ketersediaan dan kompetensi wajib dikonfirmasi admin."
        action={
          <div className="cluster">
            <RealtimeBadge state={state} />
            <button type="button" className="btn btn-secondary btn-sm" onClick={openNew}>
              <Plus size={13} aria-hidden="true" /> Tambah
            </button>
          </div>
        }
      />
      <div className="table-wrap">
        <table className="data-table responsive">
          <thead>
            <tr>
              <th scope="col">Nama</th>
              <th scope="col">Spesialisasi</th>
              <th scope="col">Kapasitas</th>
              <th scope="col">Status</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((adv) => (
              <tr key={adv.id}>
                <td data-label="Nama">
                  <strong>{adv.displayName}</strong>
                  <div className="cell-ref">{adv.initials || 'AD'}</div>
                </td>
                <td data-label="Spesialisasi">{adv.specialization || '—'}</td>
                <td data-label="Kapasitas">{adv.capacity} tiket</td>
                <td data-label="Status">
                  <Badge tone={adv.isActive ? 'done' : 'off'}>{adv.isActive ? 'Aktif' : 'Nonaktif'}</Badge>
                </td>
                <td data-label="Aksi">
                  <div className="cell-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      aria-label={`Edit ${adv.displayName}`}
                      onClick={() => {
                        setDraft({ ...adv })
                        setIsNew(false)
                        setError('')
                      }}
                    >
                      <Pencil size={13} aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm is-danger-quiet"
                      aria-label={`Hapus ${adv.displayName}`}
                      onClick={() => setConfirm(adv)}
                    >
                      <Trash2 size={13} aria-hidden="true" /> Hapus
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={5}>Belum ada advokat. Tambahkan profil placeholder.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <Drawer
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={isNew ? 'Tambah advokat' : 'Edit advokat'}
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
            <Field id="adv-name" label="Nama tampilan" required error={error}>
              <input
                id="adv-name"
                className="input"
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                placeholder="Advokat Demo N"
              />
            </Field>
            <div className="form-row">
              <Field id="adv-init" label="Inisial">
                <input
                  id="adv-init"
                  className="input"
                  maxLength={3}
                  value={draft.initials}
                  onChange={(e) => setDraft({ ...draft, initials: e.target.value.toUpperCase() })}
                />
              </Field>
              <Field id="adv-cap" label="Kapasitas tiket">
                <input
                  id="adv-cap"
                  className="input"
                  type="number"
                  min={1}
                  max={50}
                  value={draft.capacity}
                  onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) || 1 })}
                />
              </Field>
            </div>
            <Field id="adv-spec" label="Spesialisasi (7 kategori)">
              <select
                id="adv-spec"
                className="select"
                value={draft.specialization}
                onChange={(e) => setDraft({ ...draft, specialization: e.target.value })}
              >
                <option value="">Pilih kategori…</option>
                {serviceCategories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="adv-avatar" label="Avatar (URL atau unggah)">
              <input
                id="adv-avatar"
                className="input"
                value={draft.avatarUrl}
                onChange={(e) => setDraft({ ...draft, avatarUrl: e.target.value })}
                placeholder="https://… atau unggah gambar"
              />
              <label className="btn btn-secondary btn-sm" style={{ marginTop: 'var(--s-2)' }}>
                <ImagePlus size={13} aria-hidden="true" /> Unggah gambar
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void onAvatar(file)
                  }}
                />
              </label>
            </Field>
            <label className="monitor-toggle" style={{ margin: 0 }}>
              <span>Status aktif</span>
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })}
              />
              <span className="monitor-toggle-track" aria-hidden="true" />
            </label>
          </div>
        ) : null}
      </Drawer>

      <Drawer
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title="Hapus advokat?"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirm(null)}>
              Batal
            </button>
            <button
              type="button"
              className="btn btn-cta"
              onClick={async () => {
                if (!confirm) return
                const res = await remove(confirm.id)
                pushToast(res.ok ? 'success' : 'danger', res.ok ? `${confirm.displayName} dihapus.` : `Gagal: ${res.error}`)
                setConfirm(null)
              }}
            >
              Hapus permanen
            </button>
          </>
        }
      >
        {confirm ? (
          <p>
            Advokat <strong>{confirm.displayName}</strong> akan dihapus. Perkara yang ditangani perlu
            ditugaskan ulang setelahnya.
          </p>
        ) : null}
      </Drawer>
    </div>
  )
}

export default function AdminTeam() {
  const { activeRole, setActiveRole, pushToast } = useSession()
  const role = demoRoles.find((r) => r.id === activeRole)

  return (
    <>
      <AdminHead
        title="Tim & pengguna"
        desc="Profil advokat, staf, dan role pengguna pada prototype. Semua data tim adalah placeholder."
      ></AdminHead>

      <RoleGate roles={['super-admin']} module="tim">
        <div className="admin-columns">
          <div className="stack-lg">
            <AdvocateCrud />

            <div className="admin-table-card">
              <CardHead title="Staf administrasi" desc="Data staf demo untuk operasional." />
              <div className="table-wrap">
                <table className="data-table responsive">
                  <thead>
                    <tr>
                      <th scope="col">Nama</th>
                      <th scope="col">Peran</th>
                      <th scope="col">ID</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffMembers.map((s) => (
                      <tr key={s.id}>
                        <td data-label="Nama">
                          <strong>{s.displayName}</strong>
                        </td>
                        <td data-label="Peran">{s.role}</td>
                        <td data-label="ID">
                          <span className="cell-ref">{s.id}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <aside className="stack-sm">
            <CapacityPanel />
            <div className="card">
              <CardHead title="Role simulasi" desc="Pilih role untuk melihat perbedaan menu." />
              <div className="card-body stack-sm">
                {demoRoles.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="note-item"
                    style={{ textAlign: 'left', width: '100%' }}
                    onClick={() => {
                      setActiveRole(r.id)
                      pushToast('info', `Role demo diubah ke ${r.label}.`)
                    }}
                  >
                    <div className="note-item-head">
                      <h4>{r.label}</h4>
                      {activeRole === r.id ? <Badge tone="brand">Aktif</Badge> : null}
                    </div>
                    <p>{r.description}</p>
                    <p className="note-foot">
                      Menu: {navGroupsForRole(r.id).reduce((sum, g) => sum + g.items.length, 0)} modul ·
                      dapat mengubah:{' '}
                      {['permintaan', 'klien', 'perkara', 'penugasan', 'jadwal', 'pembayaran', 'konten', 'tim', 'pengaturan']
                        .filter((mod) => canWrite(r.id, mod))
                        .join(', ')}
                    </p>
                  </button>
                ))}
                <p className="inline-note">
                  Role hanya simulasi tampilan frontend. Produksi wajib menegakkan izin di server.
                </p>
              </div>
            </div>

            <div className="warning-strip" role="note">
              <div>
                <strong>Belum ada data tim resmi</strong>
                Nama, gelar, foto, dan profil advokat belum diserahkan. Lihat
                docs/19-OPEN-QUESTIONS.md poin 3.
              </div>
            </div>
          </aside>
        </div>

        <div style={{ marginTop: 'var(--s-5)' }}>
          <AuditLogPanel />
        </div>

        <p className="inline-note" style={{ marginTop: 'var(--s-5)' }}>
          Role aktif saat ini: <strong>{role?.label}</strong>. Diperbarui {formatDate(new Date().toISOString())}.
        </p>
      </RoleGate>
    </>
  )
}
