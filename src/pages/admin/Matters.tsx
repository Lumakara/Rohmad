import { useMemo, useState } from 'react'
import { Badge, CardHead, EmptyState, Field, Modal } from '../../components/ui'
import { useSession } from '../../context/SessionContext'
import {
  clientProgressNotes,
  clients,
  documentsByMatter,
  messagesByMatter,
} from '../../data/operations'
import { internalNotes, internalNotesByMatter, internalNoteKindLabel } from '../../data/internal-notes'
import { advocates, advocateById } from '../../data/team'
import { serviceBySlug } from '../../data/services'
import { matterStatusMap, noteKindTone, docStatusMap } from '../../lib/status'
import { formatDate } from '../../lib/i18n'
import { AdminHead, RoleGate } from './shared'
import type { InternalNote, InternalNoteKind } from '../../data/internal-notes'
import type { ClientProgressNote, MatterStatus } from '../../data/types'
import { canReadInternalNotes } from '../../lib/roles'
import { useAdminMatters } from '../../lib/adminOps'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'

let noteSeq = 0

const statusList: MatterStatus[] = [
  'baru',
  'menunggu-konfirmasi',
  'terjadwal',
  'dalam-penanganan',
  'menunggu-informasi',
  'selesai',
  'dibatalkan',
]

export default function AdminMatters() {
  const { activeRole, pushToast } = useSession()
  const { rows: matterRows, state, save } = useAdminMatters()
  const matters = matterRows
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<MatterStatus | 'semua'>('semua')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [extraClientNotes, setExtraClientNotes] = useState<ClientProgressNote[]>([])
  const [extraInternalNotes, setExtraInternalNotes] = useState<InternalNote[]>([])
  const [noteTitle, setNoteTitle] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const [noteError, setNoteError] = useState('')
  const [internalTitle, setInternalTitle] = useState('')
  const [internalBody, setInternalBody] = useState('')
  const [internalKind, setInternalKind] = useState<InternalNoteKind>('strategi')
  const [internalError, setInternalError] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return matters.filter((m) => {
      const matchStatus = status === 'semua' || m.status === status
      const matchQuery =
        !q ||
        m.reference.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.nextStep.toLowerCase().includes(q)
      return matchStatus && matchQuery
    })
  }, [matters, query, status])

  const selected = matters.find((m) => m.id === selectedId) ?? null
  const client = selected ? clients.find((c) => c.id === selected.clientId) : undefined
  const advocate = selected ? advocateById(selected.advocateId) : undefined
  const service = selected ? serviceBySlug(selected.serviceSlug) : undefined

  const clientNotes = selected
    ? [
        ...clientProgressNotes.filter((n) => n.matterId === selected.id),
        ...extraClientNotes.filter((n) => n.matterId === selected.id),
      ].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : []
  const internalForMatter = selected
    ? [
        ...internalNotesByMatter(selected.id),
        ...extraInternalNotes.filter((n) => n.matterId === selected.id),
      ].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : []

  const canWriteMatter = activeRole === 'super-admin' || activeRole === 'admin-layanan' || activeRole === 'advokat'
  const canAddInternal = activeRole === 'super-admin' || activeRole === 'admin-layanan' || activeRole === 'advokat'
  const canAssign = activeRole === 'super-admin' || activeRole === 'admin-layanan'

  const addClientNote = () => {
    if (!selected) return
    if (noteTitle.trim().length < 3 || noteBody.trim().length < 10) {
      setNoteError('Judul minimal 3 karakter dan isi minimal 10 karakter.')
      return
    }
    const note: ClientProgressNote = {
      id: `cpn-new-${++noteSeq}`,
      matterId: selected.id,
      title: noteTitle.trim(),
      body: noteBody.trim(),
      createdAt: '2026-12-16',
      authorLabel: advocate?.displayName ?? 'Tim SapaHukum Demo',
      approval: 'disetujui',
    }
    setExtraClientNotes((prev) => [...prev, note])
    setNoteTitle('')
    setNoteBody('')
    setNoteError('')
    pushToast('success', 'Catatan progres klien-visible ditambahkan (simulasi, berlaku di sesi ini).')
  }

  const addInternalNote = () => {
    if (!selected) return
    if (internalTitle.trim().length < 3 || internalBody.trim().length < 10) {
      setInternalError('Judul minimal 3 karakter dan isi minimal 10 karakter.')
      return
    }
    const note: InternalNote = {
      id: `int-new-${++noteSeq}`,
      matterId: selected.id,
      kind: internalKind,
      title: internalTitle.trim(),
      body: internalBody.trim(),
      createdAt: '2026-12-16',
      authorLabel: advocate?.displayName ?? 'Tim SapaHukum Demo',
      audience: 'internal',
    }
    setExtraInternalNotes((prev) => [...prev, note])
    setInternalTitle('')
    setInternalBody('')
    setInternalError('')
    pushToast('success', 'Catatan internal ditambahkan. Tidak tampil di portal klien (simulasi).')
  }

  return (
    <>
      <AdminHead
        title="Perkara & layanan"
        desc="Kelola status penanganan, penugasan advokat, serta catatan progres klien dan catatan internal secara terpisah."
      >
      </AdminHead>

      <RoleGate roles={['super-admin', 'admin-layanan', 'advokat', 'staf-admin']} module="perkara">
        <div className="admin-table-card">
          <CardHead
            title="Daftar perkara"
            desc={`${filtered.length} dari ${matters.length} perkara.`}
            action={<RealtimeBadge state={state} />}
          />
          <div className="table-toolbar">
            <div className="grow">
              <label className="visually-hidden" htmlFor="mtr-search">
                Cari perkara
              </label>
              <input
                id="mtr-search"
                className="input"
                type="search"
                placeholder="Cari referensi, judul, atau langkah berikutnya…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div>
              <label className="visually-hidden" htmlFor="mtr-status">
                Filter status perkara
              </label>
              <select
                id="mtr-status"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as MatterStatus | 'semua')}
              >
                <option value="semua">Semua status</option>
                {statusList.map((s) => (
                  <option key={s} value={s}>
                    {matterStatusMap[s].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="Tidak ada perkara yang cocok"
              body="Ubah kata kunci atau filter status untuk melihat perkara lain."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table responsive">
                <thead>
                  <tr>
                    <th scope="col">Referensi</th>
                    <th scope="col">Perkara</th>
                    <th scope="col">Klien</th>
                    <th scope="col">Advokat</th>
                    <th scope="col">Status</th>
                    <th scope="col">Diperbarui</th>
                    <th scope="col" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => {
                    const badge = matterStatusMap[m.status]
                    const adv = advocateById(m.advocateId)
                    const cli = clients.find((c) => c.id === m.clientId)
                    return (
                      <tr key={m.id}>
                        <td data-label="Referensi">
                          <span className="cell-ref">{m.reference}</span>
                        </td>
                        <td data-label="Perkara">
                          <strong>{m.title}</strong>
                          <div className="cell-ref">Progres ilustrasi {m.progressPercent}%</div>
                        </td>
                        <td data-label="Klien">{cli?.displayName ?? '-'}</td>
                        <td data-label="Advokat">{adv?.displayName ?? 'Belum ditugaskan'}</td>
                        <td data-label="Status">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                        </td>
                        <td data-label="Diperbarui">{formatDate(m.lastUpdate)}</td>
                        <td data-label="Aksi">
                          <div className="cell-actions">
                            <button
                              className="btn btn-secondary btn-sm"
                              type="button"
                              onClick={() => setSelectedId(m.id)}
                            >
                              Kelola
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
          onClose={() => setSelectedId(null)}
          title={selected ? selected.title : ''}
          desc={selected ? `${selected.reference} · ${client?.displayName ?? '-'}` : undefined}
          footer={
            <button className="btn btn-secondary" type="button" onClick={() => setSelectedId(null)}>
              Tutup
            </button>
          }
        >
          {selected ? (
            <div className="stack-lg">
              <dl className="detail-list">
                <div>
                  <dt>Layanan</dt>
                  <dd>
                    {service?.title ?? selected.serviceSlug}
                    <div className="inline-note">{service?.categoryId}</div>
                  </dd>
                </div>
                <div>
                  <dt>Status penanganan</dt>
                  <dd>
                    <Badge tone={matterStatusMap[selected.status].tone}>
                      {matterStatusMap[selected.status].label}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt>Advokat penanggung jawab</dt>
                  <dd>{advocate ? `${advocate.displayName} · ${advocate.focus}` : 'Belum ditugaskan'}</dd>
                </div>
                <div>
                  <dt>Dibuka / diperbarui</dt>
                  <dd>
                    {formatDate(selected.openedAt)} / {formatDate(selected.lastUpdate)}
                  </dd>
                </div>
                <div>
                  <dt>Langkah berikutnya (klien-visible)</dt>
                  <dd>{selected.nextStep}</dd>
                </div>
              </dl>

              {canWriteMatter ? (
                <div className="cluster">
                  <button
                    className="btn btn-secondary btn-sm"
                    type="button"
                    onClick={async () => {
                      const order: MatterStatus[] = ['baru', 'menunggu-konfirmasi', 'terjadwal', 'dalam-penanganan', 'selesai']
                      const idx = order.indexOf(selected.status)
                      const next = idx === -1 || idx === order.length - 1 ? selected.status : order[idx + 1]
                      const res = await save({ ...selected, status: next, progressPercent: next === 'selesai' ? 100 : Math.max(selected.progressPercent, 10 + idx * 15) })
                      pushToast(res.ok ? 'success' : 'danger', res.ok ? `Status ${selected.reference} dimajukan.` : `Gagal: ${res.error}`)
                    }}
                  >
                    Majukan status
                  </button>
                </div>
              ) : null}

              {canAssign ? (
                <Field
                  id="mtr-advocate"
                  label="Penugasan advokat"
                  hint="Penugasan dilakukan admin dan tersimpan ke dashboard."
                >
                  <select
                    id="mtr-advocate"
                    className="select"
                    value={selected.advocateId ?? ''}
                    onChange={async (e) => {
                      const res = await save({ ...selected, advocateId: e.target.value || null })
                      pushToast(res.ok ? 'success' : 'danger', res.ok ? `Penugasan ${selected.reference} diperbarui.` : `Gagal: ${res.error}`)
                    }}
                  >
                    <option value="">Belum ditugaskan</option>
                    {advocates.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.displayName} — {a.focus} ({a.availability})
                      </option>
                    ))}
                  </select>
                </Field>
              ) : null}

              <div className="note-grid">
                <div className="note-panel is-client">
                  <div className="note-panel-head">
                    <h3>Catatan progres — klien-visible</h3>
                    <Badge tone="done" plain>
                      disetujui
                    </Badge>
                  </div>
                  <div className="note-panel-body">
                    {clientNotes.length === 0 ? (
                      <p className="inline-note">Belum ada catatan progres.</p>
                    ) : (
                      clientNotes.map((note) => (
                        <div className="note-item" key={note.id}>
                          <div className="note-item-head">
                            <h4>{note.title}</h4>
                            <Badge tone={note.approval === 'disetujui' ? 'done' : 'wait'} plain>
                              {note.approval === 'disetujui' ? 'Disetujui' : 'Menunggu persetujuan'}
                            </Badge>
                          </div>
                          <p>{note.body}</p>
                          <p className="note-foot">
                            {formatDate(note.createdAt)} · {note.authorLabel}
                          </p>
                        </div>
                      ))
                    )}
                    {canWriteMatter ? (
                      <div>
                        <Field id="mtr-note-title" label="Judul catatan klien" error={noteError}>
                          <input
                            id="mtr-note-title"
                            className="input"
                            value={noteTitle}
                            onChange={(e) => setNoteTitle(e.target.value)}
                            placeholder="Contoh: Dokumen utama diterima"
                          />
                        </Field>
                        <div style={{ marginTop: 'var(--s-3)' }}>
                          <Field id="mtr-note-body" label="Isi catatan klien">
                            <textarea
                              id="mtr-note-body"
                              className="textarea"
                              value={noteBody}
                              onChange={(e) => setNoteBody(e.target.value)}
                              placeholder="Tulis ringkasan progres yang boleh dilihat klien."
                            />
                          </Field>
                        </div>
                        <button
                          className="btn btn-primary btn-sm"
                          type="button"
                          style={{ marginTop: 'var(--s-3)' }}
                          onClick={addClientNote}
                        >
                          Tambah catatan klien (simulasi)
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="note-panel is-internal">
                  <div className="note-panel-head">
                    <h3>Catatan internal tim hukum</h3>
                    <Badge tone="brand" plain>
                      tidak tampil ke klien
                    </Badge>
                  </div>
                  <div className="note-panel-body">
                    {!canReadInternalNotes(activeRole) ? (
                      <p className="inline-note">
                        Role simulasi Anda tidak memiliki akses ke catatan strategi internal.
                      </p>
                    ) : internalForMatter.length === 0 ? (
                      <p className="inline-note">Belum ada catatan internal untuk perkara ini.</p>
                    ) : (
                      internalForMatter.map((note) => (
                        <div className="note-item" key={note.id}>
                          <div className="note-item-head">
                            <h4>{note.title}</h4>
                            <Badge tone={noteKindTone[note.kind]} plain>
                              {internalNoteKindLabel[note.kind]}
                            </Badge>
                          </div>
                          <p>{note.body}</p>
                          <p className="note-foot">
                            {formatDate(note.createdAt)} · {note.authorLabel} · internal
                          </p>
                        </div>
                      ))
                    )}
                    {canReadInternalNotes(activeRole) && canAddInternal ? (
                      <div>
                        <Field id="mtr-int-title" label="Judul catatan internal" error={internalError}>
                          <input
                            id="mtr-int-title"
                            className="input"
                            value={internalTitle}
                            onChange={(e) => setInternalTitle(e.target.value)}
                            placeholder="Contoh: Strategi negosiasi awal"
                          />
                        </Field>
                        <div className="form-row" style={{ marginTop: 'var(--s-3)' }}>
                          <Field id="mtr-int-kind" label="Jenis catatan">
                            <select
                              id="mtr-int-kind"
                              className="select"
                              value={internalKind}
                              onChange={(e) => setInternalKind(e.target.value as InternalNoteKind)}
                            >
                              {(Object.keys(internalNoteKindLabel) as InternalNoteKind[]).map((k) => (
                                <option key={k} value={k}>
                                  {internalNoteKindLabel[k]}
                                </option>
                              ))}
                            </select>
                          </Field>
                        </div>
                        <div style={{ marginTop: 'var(--s-3)' }}>
                          <Field id="mtr-int-body" label="Isi catatan internal">
                            <textarea
                              id="mtr-int-body"
                              className="textarea"
                              value={internalBody}
                              onChange={(e) => setInternalBody(e.target.value)}
                              placeholder="Hanya untuk tim hukum. Tidak pernah tampil di portal klien."
                            />
                          </Field>
                        </div>
                        <button
                          className="btn btn-secondary btn-sm"
                          type="button"
                          style={{ marginTop: 'var(--s-3)' }}
                          onClick={addInternalNote}
                        >
                          Tambah catatan internal (simulasi)
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div>
                <h4 style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)', marginBottom: 'var(--s-3)' }}>
                  Status dokumen & pesan
                </h4>
                <div className="stack-sm">
                  {documentsByMatter(selected.id).map((doc) => (
                    <div className="kv-line" key={doc.id} style={{ justifyContent: 'space-between' }}>
                      <span>{doc.label}</span>
                      <Badge tone={docStatusMap[doc.status].tone}>{docStatusMap[doc.status].label}</Badge>
                    </div>
                  ))}
                  <p className="inline-note">
                    {messagesByMatter(selected.id).length} pesan klien-visible tercatat untuk perkara ini.
                    Total catatan internal pada dataset: {internalNotes.length}.
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </Modal>
      </RoleGate>
    </>
  )
}
