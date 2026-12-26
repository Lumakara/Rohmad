import { useMemo, useState } from 'react'
import { Badge, CardHead, EmptyState, Modal } from '../../components/ui'
import { useSession } from '../../context/SessionContext'
import { clients } from '../../data/operations'
import { advocates, advocateById } from '../../data/team'
import { matterStatusMap } from '../../lib/status'
import { formatDate } from '../../lib/i18n'
import { useAdminMatters } from '../../lib/adminOps'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'
import { AdminHead, RoleGate } from './shared'
import type { Advocate } from '../../data/types'

export default function AdminAssignments() {
  const { pushToast, activeRole } = useSession()
  const { rows: matters, state, save } = useAdminMatters()
  const [filter, setFilter] = useState<'semua' | 'belum' | 'sudah'>('semua')
  const [selectedAdvocateId, setSelectedAdvocateId] = useState<Advocate['id'] | null>(null)
  const [query, setQuery] = useState('')

  const unassigned = matters.filter((m) => !m.advocateId)
  const assigned = matters.filter((m) => m.advocateId)

  const filtered = useMemo(() => {
    const base = filter === 'belum' ? unassigned : filter === 'sudah' ? assigned : matters
    const q = query.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (m) =>
        m.reference.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q) ||
        (advocateById(m.advocateId)?.displayName ?? '').toLowerCase().includes(q),
    )
  }, [filter, unassigned, assigned, matters, query])

  const advocateLoad = advocateById(selectedAdvocateId)

  const assign = async (matterId: string, advocateId: string) => {
    if (!advocateId) return
    const matter = matters.find((m) => m.id === matterId)
    if (!matter) return
    const adv = advocateById(advocateId)
    const res = await save({ ...matter, advocateId })
    pushToast(res.ok ? 'success' : 'danger', res.ok ? `Advokat ${adv?.displayName ?? advocateId} ditugaskan.` : `Gagal: ${res.error}`)
  }

  const canAssign = activeRole === 'super-admin' || activeRole === 'admin-layanan'

  return (
    <>
      <AdminHead
        title="Penugasan advokat"
        desc="Admin memilih advokat sesuai kebutuhan dan ketersediaan. Klien tidak memilih advokat sendiri."
      >
      </AdminHead>

      <RoleGate roles={['super-admin', 'admin-layanan']} module="penugasan">
        <div className="metric-grid">
          <div className="metric">
            <span className="metric-label">Belum ditugaskan</span>
            <div className="metric-value">{unassigned.length}</div>
            <div className="metric-hint">Perlu ditinjau admin pelayanan</div>
          </div>
          <div className="metric">
            <span className="metric-label">Sudah ditugaskan</span>
            <div className="metric-value">{assigned.length}</div>
            <div className="metric-hint">Advokat penanggung jawab tercatat</div>
          </div>
          <div className="metric">
            <span className="metric-label">Advokat tersedia</span>
            <div className="metric-value">{advocates.filter((a) => a.availability === 'tersedia').length}</div>
            <div className="metric-hint">Dari {advocates.length} advokat demo</div>
          </div>
        </div>

        <div className="admin-columns">
          <div className="admin-table-card">
            <CardHead
              title="Daftar perkara"
              desc={`${filtered.length} perkara ditampilkan.`}
              action={<RealtimeBadge state={state} />}
            />
            <div className="table-toolbar">
              <div className="grow">
                <label className="visually-hidden" htmlFor="asg-search">
                  Cari perkara
                </label>
                <input
                  id="asg-search"
                  className="input"
                  type="search"
                  placeholder="Cari referensi, perkara, atau advokat…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="chip-row">
                {(
                  [
                    ['semua', 'Semua', matters.length],
                    ['belum', 'Belum ditugaskan', unassigned.length],
                    ['sudah', 'Sudah ditugaskan', assigned.length],
                  ] as const
                ).map(([id, label, count]) => (
                  <button
                    key={id}
                    type="button"
                    className="chip"
                    aria-pressed={filter === id}
                    onClick={() => setFilter(id)}
                  >
                    {label} <span className="chip-count">{count}</span>
                  </button>
                ))}
              </div>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                title="Tidak ada perkara pada filter ini"
                body="Ubah filter atau kata kunci untuk melihat perkara lain."
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table responsive">
                  <thead>
                    <tr>
                      <th scope="col">Referensi</th>
                      <th scope="col">Perkara</th>
                      <th scope="col">Klien</th>
                      <th scope="col">Status</th>
                      <th scope="col">Advokat</th>
                      <th scope="col">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((m) => {
                      const badge = matterStatusMap[m.status]
                      const cli = clients.find((c) => c.id === m.clientId)
                      const adv = advocateById(m.advocateId)
                      return (
                        <tr key={m.id}>
                          <td data-label="Referensi">
                            <span className="cell-ref">{m.reference}</span>
                          </td>
                          <td data-label="Perkara">
                            <strong>{m.title}</strong>
                            <div className="cell-ref">Dibuka {formatDate(m.openedAt)}</div>
                          </td>
                          <td data-label="Klien">{cli?.displayName ?? '-'}</td>
                          <td data-label="Status">
                            <Badge tone={badge.tone}>{badge.label}</Badge>
                          </td>
                          <td data-label="Advokat">{adv?.displayName ?? 'Belum ditugaskan'}</td>
                          <td data-label="Aksi">
                            <div className="cell-actions">
                              <label className="visually-hidden" htmlFor={`asg-${m.id}`}>
                                Pilih advokat untuk {m.reference}
                              </label>
                              <select
                                id={`asg-${m.id}`}
                                className="select"
                                value={m.advocateId ?? ''}
                                disabled={!canAssign}
                                onChange={(e) => assign(m.id, e.target.value)}
                              >
                                <option value="">Pilih advokat…</option>
                                {advocates.map((a) => (
                                  <option key={a.id} value={a.id}>
                                    {a.displayName} ({a.availability})
                                  </option>
                                ))}
                              </select>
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

          <aside className="stack-sm">
            <div className="card">
              <CardHead
                title="Ketersediaan advokat"
                desc="Klik untuk melihat beban perkara simulasi."
              />
              <div className="card-body stack-sm">
                {advocates.map((adv) => (
                  <button
                    key={adv.id}
                    type="button"
                    className="note-item"
                    style={{ textAlign: 'left', width: '100%' }}
                    onClick={() => setSelectedAdvocateId(adv.id)}
                  >
                    <div className="note-item-head">
                      <h4>{adv.displayName}</h4>
                      <Badge
                        tone={
                          adv.availability === 'tersedia'
                            ? 'done'
                            : adv.availability === 'penuh'
                              ? 'danger'
                              : 'off'
                        }
                      >
                        {adv.availability === 'tersedia'
                          ? 'Tersedia'
                          : adv.availability === 'penuh'
                            ? 'Penuh'
                            : 'Tidak bertugas'}
                      </Badge>
                    </div>
                    <p>{adv.focus}</p>
                    <p className="note-foot">
                      {matters.filter((m) => m.advocateId === adv.id).length} perkara di dashboard ·
                      placeholder
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="warning-strip" role="note">
              <div>
                <strong>Penugasan advokat</strong>
                Penugasan tersimpan ke dashboard (Supabase). Tidak ada notifikasi yang dikirim ke advokat atau klien.
              </div>
            </div>
          </aside>
        </div>

        <Modal
          open={Boolean(advocateLoad)}
          onClose={() => setSelectedAdvocateId(null)}
          title={advocateLoad ? advocateLoad.displayName : ''}
          desc={advocateLoad ? advocateLoad.focus : undefined}
          footer={
            <button className="btn btn-secondary" type="button" onClick={() => setSelectedAdvocateId(null)}>
              Tutup
            </button>
          }
        >
          {advocateLoad ? (
            <>
              <p className="text-soft">{advocateLoad.bio}</p>
              <dl className="detail-list" style={{ marginTop: 'var(--s-4)' }}>
                <div>
                  <dt>Ketersediaan</dt>
                  <dd>{advocateLoad.availability}</dd>
                </div>
                <div>
                  <dt>Perkara di dashboard</dt>
                  <dd>
                    {matters
                      .filter((m) => m.advocateId === advocateLoad.id)
                      .map((m) => `${m.reference} — ${m.title}`)
                      .join('; ') || 'Belum ada perkara ditugaskan'}
                  </dd>
                </div>
                <div>
                  <dt>Catatan</dt>
                  <dd>Profil advokat masih placeholder sampai data resmi diberikan.</dd>
                </div>
              </dl>
            </>
          ) : null}
        </Modal>
      </RoleGate>
    </>
  )
}
