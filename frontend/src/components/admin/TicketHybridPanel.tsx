/**
 * Hybrid view tiket klien (Putaran 17).
 * - Tabel detail: search, filter kategori/status/prioritas, sort, bulk select.
 * - Kanban pipeline: Menunggu → Diproses → Review → Selesai.
 * - Drawer edit: status, SLA, prioritas, penugasan, catatan internal/publik,
 *   eskalasi, dan audit trail per tiket.
 * - Buat tiket baru (SH-XXXX auto, bisa override).
 * Semua mutasi optimistic; rollback bila Supabase menolak.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Columns3,
  Flag,
  LayoutList,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react'
import { Badge } from '../../components/ui'
import { Drawer } from '../../components/admin/AdminWidgets'
import { useSession } from '../../context/SessionContext'
import { play } from '../../lib/sound'
import {
  nextTicketCode,
  readAudit,
  slaOf,
  useTickets,
  type AuditEntry,
  type TicketPatch,
} from '../../lib/monitorData'
import {
  ticketCategories,
  ticketPriorities,
  ticketStatuses,
  type DemoTicket,
  type TicketStatus,
} from '../../data/platform'
import { advocates } from '../../data/team'

type SortKey = 'code' | 'client' | 'priority' | 'status' | 'sla'
type View = 'table' | 'kanban'

const prioRank = { Tinggi: 0, Sedang: 1, Rendah: 2 } as const
const slug = (s: string) => s.toLowerCase().replace(/\s+/g, '-')

export function TicketHybridPanel() {
  const { rows, mode, loading, lastError, refresh, updateTicket, createTicket } = useTickets()
  const { pushToast, activeRole } = useSession()

  const [view, setView] = useState<View>('table')
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState<'Semua' | DemoTicket['category']>('Semua')
  const [status, setStatus] = useState<'Semua' | TicketStatus>('Semua')
  const [highOnly, setHighOnly] = useState(false)
  const [sort, setSort] = useState<SortKey>('code')
  const [asc, setAsc] = useState(true)
  const [selected, setSelected] = useState<string[]>([])
  const [drawerId, setDrawerId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [audit, setAudit] = useState<AuditEntry[]>(() => readAudit())

  useEffect(() => {
    const onRefresh = () => void refresh()
    window.addEventListener('sapahukum:refresh-tickets', onRefresh)
    return () => window.removeEventListener('sapahukum:refresh-tickets', onRefresh)
  }, [refresh])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const out = rows.filter((t) => {
      if (cat !== 'Semua' && t.category !== cat) return false
      if (status !== 'Semua' && t.status !== status) return false
      if (highOnly && t.priority !== 'Tinggi') return false
      if (!q) return true
      return `${t.customerCode} ${t.clientName} ${t.category} ${t.assignedTo ?? ''}`.toLowerCase().includes(q)
    })
    const sla = (t: DemoTicket) => slaOf(t).remaining
    const cmp: Record<SortKey, (a: DemoTicket, b: DemoTicket) => number> = {
      code: (a, b) => a.customerCode.localeCompare(b.customerCode),
      client: (a, b) => a.clientName.localeCompare(b.clientName),
      priority: (a, b) => prioRank[a.priority] - prioRank[b.priority],
      status: (a, b) => ticketStatuses.indexOf(a.status) - ticketStatuses.indexOf(b.status),
      sla: (a, b) => sla(a) - sla(b),
    }
    out.sort(cmp[sort])
    return asc ? out : out.reverse()
  }, [rows, query, cat, status, highOnly, sort, asc])

  const drawerTicket = rows.find((t) => t.id === drawerId) ?? null
  const overdue = rows.filter((t) => slaOf(t).state === 'Terlambat').length

  const toggleRow = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const afterMutation = useCallback(
    (res: { ok: boolean; error?: string }, okMsg: string) => {
      if (res.ok) {
        play('success')
        pushToast('success', okMsg)
        setAudit(readAudit())
      } else {
        play('close')
        pushToast('danger', `Gagal disimpan, perubahan dibatalkan: ${res.error}`)
      }
    },
    [pushToast],
  )

  const patch = async (t: DemoTicket, p: TicketPatch) => {
    const res = await updateTicket(t.id, p, activeRole)
    afterMutation(res, `${t.customerCode} diperbarui.`)
  }

  const bulkStatus = async (next: TicketStatus) => {
    for (const id of selected) {
      const t = rows.find((r) => r.id === id)
      if (t) await updateTicket(id, { status: next }, activeRole)
    }
    pushToast('success', `${selected.length} tiket → ${next}.`)
    setSelected([])
    setAudit(readAudit())
  }

  return (
    <>
      <section className="card monitor-panel">
        <header className="card-head">
          <h3>
            Tiket klien <span className="mono" style={{ fontWeight: 400 }}>· {rows.length}</span>
            {overdue > 0 ? <Badge tone="danger">{overdue} lewat SLA</Badge> : null}
          </h3>
          <span className={`data-mode data-mode-${mode}`}>
            {loading ? 'memuat…' : mode === 'live' ? 'Supabase live' : 'Data contoh lokal'}
          </span>
        </header>

        {lastError ? (
          <p className="monitor-error">
            <AlertTriangle size={12} aria-hidden="true" /> {lastError}
          </p>
        ) : null}

        <div className="ticket-toolbar">
          <label className="visually-hidden" htmlFor="ticket-search">
            Cari tiket
          </label>
          <input
            id="ticket-search"
            type="search"
            placeholder="Cari kode, klien, advokat…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select aria-label="Filter kategori" value={cat} onChange={(e) => setCat(e.target.value as typeof cat)}>
            <option value="Semua">Semua kategori</option>
            {ticketCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select aria-label="Filter status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="Semua">Semua status</option>
            {ticketStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={`filter-chip${highOnly ? ' is-active' : ''}`}
            aria-pressed={highOnly}
            onClick={() => setHighOnly((v) => !v)}
          >
            <Flag size={11} aria-hidden="true" /> Prioritas tinggi
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCreateOpen(true)}>
            <Plus size={13} aria-hidden="true" /> Buat tiket
          </button>
          <div className="view-toggle" role="group" aria-label="Mode tampilan tiket">
            <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>
              <LayoutList size={13} aria-hidden="true" /> Tabel
            </button>
            <button type="button" aria-pressed={view === 'kanban'} onClick={() => setView('kanban')}>
              <Columns3 size={13} aria-hidden="true" /> Kanban
            </button>
          </div>
        </div>

        {selected.length ? (
          <div className="bulk-bar" role="region" aria-label="Aksi massal">
            <strong>{selected.length} dipilih</strong>
            {ticketStatuses.map((s) => (
              <button key={s} type="button" onClick={() => void bulkStatus(s)}>
                → {s}
              </button>
            ))}
            <button type="button" onClick={() => setSelected([])}>
              Batal pilih
            </button>
          </div>
        ) : null}

        {view === 'table' ? (
          <div className="admin-table-wrap">
            <table className="admin-table ticket-table">
              <thead>
                <tr>
                  <th scope="col">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua tiket yang tampil"
                      checked={filtered.length > 0 && selected.length === filtered.length}
                      onChange={(e) => setSelected(e.target.checked ? filtered.map((t) => t.id) : [])}
                    />
                  </th>
                  {(
                    [
                      ['code', 'Kode'],
                      ['client', 'Klien'],
                      ['priority', 'Prioritas'],
                      ['status', 'Status'],
                      ['sla', 'SLA'],
                    ] as [SortKey, string][]
                  ).map(([key, label]) => (
                    <th scope="col" key={key}>
                      <button
                        type="button"
                        className="btn-link"
                        style={{ fontWeight: 700, color: 'inherit' }}
                        onClick={() => {
                          if (sort === key) setAsc(!asc)
                          else {
                            setSort(key)
                            setAsc(true)
                          }
                        }}
                        aria-label={`Urutkan berdasarkan ${label}`}
                      >
                        {label} {sort === key ? (asc ? <ArrowUp size={10} /> : <ArrowDown size={10} />) : null}
                      </button>
                    </th>
                  ))}
                  <th scope="col">Advokat</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => {
                  const sla = slaOf(t)
                  return (
                    <tr
                      key={t.id}
                      aria-selected={selected.includes(t.id)}
                      onClick={() => setDrawerId(t.id)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setDrawerId(t.id)
                      }}
                    >
                      <td onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Pilih tiket ${t.customerCode}`}
                          checked={selected.includes(t.id)}
                          onChange={() => toggleRow(t.id)}
                        />
                      </td>
                      <td className="mono">
                        {t.priority === 'Tinggi' ? <span className="flag-dot" aria-hidden="true" /> : null}
                        {t.customerCode}
                      </td>
                      <td>{t.clientName}</td>
                      <td>
                        <Badge tone={t.priority === 'Tinggi' ? 'danger' : t.priority === 'Sedang' ? 'wait' : 'done'}>
                          {t.priority}
                        </Badge>
                      </td>
                      <td>{t.status}</td>
                      <td>
                        <span className="sla-pill" data-tone={sla.tone}>
                          {sla.state}
                        </span>
                      </td>
                      <td>{t.assignedTo ?? '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {!filtered.length ? <p className="empty-note">Tidak ada tiket yang cocok dengan filter.</p> : null}
          </div>
        ) : (
          <div className="kanban">
            {ticketStatuses.map((s) => {
              const items = filtered.filter((t) => t.status === s)
              return (
                <div className="kanban-col" key={s} role="list" aria-label={`Kolom ${s}`}>
                  <div className="kanban-col-head">
                    <span>{s}</span>
                    <span className="kanban-count">{items.length}</span>
                  </div>
                  {items.map((t) => {
                    const sla = slaOf(t)
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className="kanban-card"
                        role="listitem"
                        onClick={() => setDrawerId(t.id)}
                      >
                        <strong className="mono">
                          {t.priority === 'Tinggi' ? <span className="flag-dot" aria-hidden="true" /> : null}
                          {t.customerCode}
                        </strong>
                        {t.clientName}
                        <span className="kanban-card-meta">
                          <span className="sla-pill" data-tone={sla.tone}>
                            {sla.state}
                          </span>
                          <span>{t.assignedTo ?? 'belum ditugaskan'}</span>
                        </span>
                      </button>
                    )
                  })}
                  {!items.length ? <p className="kanban-empty">Kosong</p> : null}
                </div>
              )
            })}
          </div>
        )}

        <div className="monitor-foot">
          <span>{filtered.length} dari {rows.length} tiket ditampilkan</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void refresh()}>
            <RefreshCw size={13} aria-hidden="true" /> Muat ulang
          </button>
        </div>
      </section>

      <TicketDrawer
        ticket={drawerTicket}
        audit={audit}
        onClose={() => setDrawerId(null)}
        onPatch={(t, p) => void patch(t, p)}
      />

      {createOpen ? (
        <CreateTicketModal
          rows={rows}
          onClose={() => setCreateOpen(false)}
          onCreate={async (input) => {
            const res = await createTicket(input)
            if (res.ok) {
              play('success')
              pushToast('success', `Tiket ${input.customerCode} dibuat.`)
              setCreateOpen(false)
              setAudit(readAudit())
            } else {
              play('close')
              pushToast('danger', `Gagal membuat tiket: ${res.error}`)
            }
          }}
        />
      ) : null}
    </>
  )
}

/* --------------------------------- Drawer --------------------------------- */
function TicketDrawer({
  ticket,
  audit,
  onClose,
  onPatch,
}: {
  ticket: DemoTicket | null
  audit: AuditEntry[]
  onClose: () => void
  onPatch: (t: DemoTicket, p: TicketPatch) => void
}) {
  const [draft, setDraft] = useState<TicketPatch>({})
  const [internal, setInternal] = useState('')
  const [publicNote, setPublicNote] = useState('')

  /* Reset draft saat tiket yang dibuka berubah (pola render-time, tanpa effect). */
  const [lastId, setLastId] = useState(ticket?.id)
  if (ticket?.id !== lastId) {
    setLastId(ticket?.id)
    setDraft({})
    setInternal('')
    setPublicNote('')
  }

  const sla = ticket ? slaOf(ticket) : null
  const myAudit = audit.filter((a) => ticket && a.detail.includes(ticket.id))
  const dirty = Object.keys(draft).length > 0 || internal !== '' || publicNote !== ''

  const save = () => {
    if (!ticket) return
    onPatch(ticket, {
      ...draft,
      ...(internal ? { notes: `${ticket.notes}\n[internal] ${internal}`.trim() } : {}),
      ...(publicNote ? { notes: `${ticket.notes}\n[publik] ${publicNote}`.trim() } : {}),
    })
    onClose()
  }

  if (!ticket) return null
  return (
    <Drawer
      open={Boolean(ticket)}
      onClose={onClose}
      title={`${ticket.customerCode} · ${ticket.clientName}`}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              onPatch(ticket, { assignedTo: null })
              onClose()
            }}
          >
            <Trash2 size={12} aria-hidden="true" /> Lepas penugasan
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Tutup
          </button>
          <button type="button" className="btn btn-cta btn-sm" disabled={!dirty} onClick={save}>
            <Save size={12} aria-hidden="true" /> Simpan
          </button>
        </>
      }
    >
      <div className="drawer-2col">
        <div className="drawer-field">
          <label htmlFor="d-status">Status</label>
          <select
            id="d-status"
            value={draft.status ?? ticket.status}
            onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value as TicketStatus }))}
          >
            {ticketStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="drawer-field">
          <label htmlFor="d-prio">Prioritas</label>
          <select
            id="d-prio"
            value={draft.priority ?? ticket.priority}
            onChange={(e) =>
              setDraft((d) => ({ ...d, priority: e.target.value as DemoTicket['priority'] }))
            }
          >
            {ticketPriorities.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div className="drawer-field">
          <label htmlFor="d-assign">Advokat</label>
          <select
            id="d-assign"
            value={draft.assignedTo === undefined ? ticket.assignedTo ?? '' : draft.assignedTo ?? ''}
            onChange={(e) => setDraft((d) => ({ ...d, assignedTo: e.target.value || null }))}
          >
            <option value="">Belum ditugaskan</option>
            {advocates.map((a) => (
              <option key={a.id} value={a.displayName}>
                {a.displayName} · {a.focus}
              </option>
            ))}
          </select>
        </div>
        <div className="drawer-field">
          <label htmlFor="d-sla">SLA</label>
          <span className="sla-pill" id="d-sla" data-tone={sla?.tone ?? 'done'}>
            {sla?.state} · {sla && sla.remaining > 0 ? `${Math.round(sla.remaining / 36e5)} jam tersisa` : 'lewat tenggat'}
          </span>
        </div>
      </div>

      <div className="drawer-field">
        <label htmlFor="d-escalate">Eskalasi</label>
        <button
          type="button"
          id="d-escalate"
          className="btn btn-secondary btn-sm"
          aria-pressed={ticket.priority === 'Tinggi'}
          onClick={() => onPatch(ticket, { priority: ticket.priority === 'Tinggi' ? 'Sedang' : 'Tinggi' })}
        >
          <Flag size={12} aria-hidden="true" />
          {ticket.priority === 'Tinggi' ? 'Turunkan dari prioritas tinggi' : 'Flag / eskalasi ke prioritas tinggi'}
        </button>
      </div>

      <div className="drawer-field">
        <label htmlFor="d-public">Catatan publik (tampil di portal klien)</label>
        <textarea
          id="d-public"
          value={publicNote}
          placeholder={ticket.notes || 'Ringkasan progres untuk klien…'}
          onChange={(e) => setPublicNote(e.target.value)}
        />
      </div>

      <div className="drawer-field">
        <label htmlFor="d-internal">Catatan internal (tidak tampil ke publik)</label>
        <textarea
          id="d-internal"
          value={internal}
          placeholder="Hanya untuk tim hukum…"
          onChange={(e) => setInternal(e.target.value)}
        />
      </div>

      <div className="drawer-field">
        <label>Audit trail tiket ini</label>
        {myAudit.length ? (
          <ul className="audit-list">
            {myAudit.map((a) => (
              <li key={a.id}>
                <span>
                  <strong>{a.actor}</strong> · {a.action}
                </span>
                <span>{a.detail.slice(0, 120)}</span>
                <time>{new Date(a.at).toLocaleString('id-ID')}</time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-note">Belum ada perubahan tercatat.</p>
        )}
      </div>
    </Drawer>
  )
}

/* ------------------------------ Create modal ------------------------------ */
function CreateTicketModal({
  rows,
  onClose,
  onCreate,
}: {
  rows: DemoTicket[]
  onClose: () => void
  onCreate: (input: Parameters<ReturnType<typeof useTickets>['createTicket']>[0]) => Promise<void>
}) {
  const [code, setCode] = useState(() => nextTicketCode(rows))
  const [name, setName] = useState('')
  const [category, setCategory] = useState<DemoTicket['category']>('Hukum')
  const [priority, setPriority] = useState<DemoTicket['priority']>('Sedang')
  const [assigned, setAssigned] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    const normalized = code.trim().toUpperCase()
    if (!/^SH-\d{4,8}$/.test(normalized)) {
      setError('Kode harus berformat SH-XXXX (4–8 digit).')
      return
    }
    if (rows.some((r) => r.customerCode === normalized)) {
      setError(`Kode ${normalized} sudah dipakai.`)
      return
    }
    if (!name.trim()) {
      setError('Nama klien wajib diisi.')
      return
    }
    setBusy(true)
    await onCreate({
      customerCode: normalized,
      clientName: name.trim(),
      category,
      priority,
      status: 'Menunggu',
      assignedTo: assigned || null,
    })
    setBusy(false)
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Buat tiket baru"
        style={{ position: 'fixed', left: '50%', top: '12vh', transform: 'translateX(-50%)', zIndex: 215, padding: 'var(--s-4)', display: 'grid', gap: 'var(--s-3)' }}
      >
        <h3 style={{ margin: 0 }}>Buat tiket baru</h3>
        {error ? (
          <p className="monitor-error" role="alert">
            <AlertTriangle size={12} aria-hidden="true" /> {error}
          </p>
        ) : null}
        <div className="drawer-2col">
          <div className="drawer-field">
            <label htmlFor="c-code">Kode tiket</label>
            <input id="c-code" value={code} onChange={(e) => setCode(e.target.value)} className="mono" />
          </div>
          <div className="drawer-field">
            <label htmlFor="c-name">Nama klien</label>
            <input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Klien Demo …" />
          </div>
          <div className="drawer-field">
            <label htmlFor="c-cat">Kategori</label>
            <select id="c-cat" value={category} onChange={(e) => setCategory(e.target.value as DemoTicket['category'])}>
              {ticketCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="drawer-field">
            <label htmlFor="c-prio">Prioritas</label>
            <select id="c-prio" value={priority} onChange={(e) => setPriority(e.target.value as DemoTicket['priority'])}>
              {ticketPriorities.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="drawer-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="c-assign">Advokat</label>
            <select id="c-assign" value={assigned} onChange={(e) => setAssigned(e.target.value)}>
              <option value="">Belum ditugaskan</option>
              {advocates.map((a) => (
                <option key={a.id} value={a.displayName}>
                  {a.displayName}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="cluster" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Batal
          </button>
          <button type="button" className="btn btn-cta btn-sm" disabled={busy} onClick={() => void submit()}>
            <Plus size={12} aria-hidden="true" /> {busy ? 'Menyimpan…' : 'Buat tiket'}
          </button>
        </div>
      </div>
    </>
  )
}

/* Dipakai halaman lain (dashboard) untuk menampilkan jumlah per status. */
// eslint-disable-next-line react-refresh/only-export-components -- helper murni, dipakai lintas halaman
export function statusCounts(rows: DemoTicket[]) {
  return ticketStatuses.map((s) => ({ status: s, count: rows.filter((t) => t.status === s).length, slug: slug(s) }))
}
