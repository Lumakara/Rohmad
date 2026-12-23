/**
 * Pembayaran QR & Neoxr Invoice Maker (Putaran 20B).
 * - Buat/edit invoice QR: mode demo lokal siap pakai, status pending/paid/expired.
 * - Lampiran gambar: URL publik hasil unggah sapahukum-media, fallback QR lokal.
 * - Konfirmasi manual → Neoxr Invoice Maker lewat proxy server (fallback lokal).
 * - Hasil invoice bisa dicetak thermal (58/80mm) atau diunduh PNG:
 *   <Nama-Client>_<Tgl-Bln-Waktu>_<Status-Pembayaran>.png (WIB).
 */
import { useMemo, useState } from 'react'
import { Download, ImagePlus, Pencil, Plus, Printer, QrCode, Receipt, Trash2 } from 'lucide-react'
import { Badge, CardHead, EmptyState, Field } from '../../components/ui'
import { Drawer } from '../../components/admin/AdminWidgets'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'
import { useSession } from '../../context/SessionContext'
import { formatIdr } from '../../lib/i18n'
import { useAdminClients, useAdminInvoices, invoiceStatusLabel, type InvoiceRow, type InvoiceStatus } from '../../lib/adminCrud'
import {
  downloadInvoicePng,
  makeInvoice,
  makeQrDataUrl,
  printThermal,
  uploadMedia,
  type InvoiceDraft,
} from '../../lib/invoice'
import { play } from '../../lib/sound'
import { AdminHead, RoleGate } from './shared'

const STORE = 'SapaHukum'
const STATUS_TONE: Record<InvoiceStatus, 'wait' | 'done' | 'off'> = {
  pending: 'wait',
  paid: 'done',
  expired: 'off',
}

const blank = (): InvoiceRow => ({
  id: `inv-new-${Date.now()}`,
  reference: `INV-2026-${String(Date.now()).slice(-4)}`,
  clientId: null,
  clientName: '',
  matterRef: '',
  amount: 0,
  status: 'pending',
  qrUrl: '',
  invoiceUrl: '',
  items: [{ label: 'Konsultasi awal', qty: 1, price: 0 }],
  issuedAt: new Date().toISOString(),
  paidAt: null,
})

export default function AdminPayments() {
  const { activeRole, pushToast } = useSession()
  const invoices = useAdminInvoices()
  const { rows: clientRows } = useAdminClients()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<InvoiceStatus | 'semua'>('semua')
  const [draft, setDraft] = useState<InvoiceRow | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [confirm, setConfirm] = useState<InvoiceRow | null>(null)
  const [madeInvoice, setMadeInvoice] = useState<{ row: InvoiceRow; imageUrl: string | null; note: string } | null>(null)
  const [thermalWidth, setThermalWidth] = useState<58 | 80>(58)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const canEdit = activeRole === 'super-admin' || activeRole === 'admin-layanan' || activeRole === 'staf-admin'

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices.rows.filter((p) => {
      const matchStatus = status === 'semua' || p.status === status
      const matchQuery =
        !q || p.reference.toLowerCase().includes(q) || p.clientName.toLowerCase().includes(q)
      return matchStatus && matchQuery
    })
  }, [invoices.rows, query, status])

  const total = invoices.rows.reduce((sum, p) => sum + p.amount, 0)
  const verified = invoices.rows.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0)

  const toDraft = (row: InvoiceRow): InvoiceDraft => ({
    store: STORE,
    reference: row.reference,
    clientName: row.clientName || 'Klien',
    status: row.status,
    amount: row.amount,
    items: row.items,
    imageUrl: row.qrUrl,
    issuedAt: new Date(row.issuedAt).toLocaleString('id-ID'),
  })

  const openNew = () => {
    setDraft(blank())
    setIsNew(true)
    setError('')
  }

  const submit = async () => {
    if (!draft) return
    if (!draft.reference.trim()) return setError('Nomor invoice wajib diisi.')
    if (!draft.clientName.trim()) return setError('Nama klien wajib diisi.')
    if (draft.amount <= 0) return setError('Nominal harus lebih dari 0.')
    const res = await invoices.save(draft)
    if (!res.ok) return setError(res.error)
    play('success')
    pushToast('success', isNew ? 'Invoice dibuat.' : 'Invoice diperbarui.')
    setDraft(null)
  }

  const generateQr = async () => {
    if (!draft) return
    const url = await makeQrDataUrl(`SAPA-HUKUM:INVOICE:${draft.reference}:${draft.amount}`)
    setDraft({ ...draft, qrUrl: url })
    pushToast('info', 'QR lokal dibuat dari nomor invoice & nominal.')
  }

  const confirmPayment = async (row: InvoiceRow) => {
    setBusy(true)
    const paidRow: InvoiceRow = { ...row, status: 'paid', paidAt: new Date().toISOString() }
    const draftData = toDraft(paidRow)
    const made = await makeInvoice(draftData)
    const res = await invoices.save({ ...paidRow, invoiceUrl: made.imageUrl ?? '' })
    setBusy(false)
    if (!res.ok) {
      pushToast('danger', `Invoice gagal disimpan: ${res.error}`)
      return
    }
    play('success')
    pushToast('success', 'Pembayaran dikonfirmasi dan invoice dibuat.')
    setMadeInvoice({ row: paidRow, imageUrl: made.imageUrl, note: made.note })
  }

  return (
    <>
      <AdminHead
        title="Pembayaran QR & invoice"
        desc="Buat invoice QR, konfirmasi pembayaran manual, lalu cetak thermal atau unduh PNG. Nominal ilustrasi, bukan harga final."
      >
        {canEdit ? (
          <button type="button" className="btn btn-cta btn-sm" onClick={openNew}>
            <Plus size={14} aria-hidden="true" /> Invoice baru
          </button>
        ) : null}
      </AdminHead>

      <RoleGate roles={['super-admin', 'admin-layanan', 'staf-admin', 'advokat']} module="pembayaran">
        <div className="metric-grid">
          <div className="metric">
            <span className="metric-label">Total tagihan ilustrasi</span>
            <div className="metric-value">{formatIdr(total)}</div>
            <div className="metric-hint">Seluruh invoice</div>
          </div>
          <div className="metric">
            <span className="metric-label">Lunas</span>
            <div className="metric-value">{formatIdr(verified)}</div>
            <div className="metric-hint">Pembayaran terkonfirmasi</div>
          </div>
          <div className="metric">
            <span className="metric-label">Menunggu</span>
            <div className="metric-value">{invoices.rows.filter((p) => p.status === 'pending').length}</div>
            <div className="metric-hint">Belum dibayar</div>
          </div>
        </div>

        <div className="admin-table-card">
          <CardHead
            title="Daftar invoice"
            desc={`${filtered.length} dari ${invoices.rows.length} invoice.`}
            action={<RealtimeBadge state={invoices.state} />}
          />
          {invoices.lastError ? (
            <p className="inline-note" role="note">
              Supabase tidak dapat dibaca ({invoices.lastError}); memakai data lokal.
            </p>
          ) : null}
          <div className="table-toolbar">
            <div className="grow">
              <label className="visually-hidden" htmlFor="pay-search">
                Cari invoice
              </label>
              <input
                id="pay-search"
                className="input"
                type="search"
                placeholder="Cari nomor invoice atau nama klien…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div>
              <label className="visually-hidden" htmlFor="pay-status">
                Filter status invoice
              </label>
              <select
                id="pay-status"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as InvoiceStatus | 'semua')}
              >
                <option value="semua">Semua status</option>
                {(['pending', 'paid', 'expired'] as InvoiceStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {invoiceStatusLabel[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="Belum ada invoice"
              body="Buat invoice baru untuk memulai alur QR, konfirmasi, dan cetak."
              action={
                canEdit ? (
                  <button type="button" className="btn btn-cta" onClick={openNew}>
                    Invoice baru
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table responsive">
                <thead>
                  <tr>
                    <th scope="col">Invoice</th>
                    <th scope="col">Klien</th>
                    <th scope="col">Nominal</th>
                    <th scope="col">Status</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id}>
                      <td data-label="Invoice">
                        <span className="cell-ref">{p.reference}</span>
                        <div className="cell-ref">{p.matterRef || 'tanpa perkara'}</div>
                      </td>
                      <td data-label="Klien">{p.clientName}</td>
                      <td data-label="Nominal">
                        <span className="mono">{formatIdr(p.amount)}</span>
                      </td>
                      <td data-label="Status">
                        <Badge tone={STATUS_TONE[p.status]}>{invoiceStatusLabel[p.status]}</Badge>
                      </td>
                      <td data-label="Aksi">
                        <div className="cell-actions">
                          {p.status !== 'paid' && canEdit ? (
                            <button
                              type="button"
                              className="btn btn-cta btn-sm"
                              disabled={busy}
                              onClick={() => void confirmPayment(p)}
                            >
                              <Receipt size={13} aria-hidden="true" /> Konfirmasi
                            </button>
                          ) : p.invoiceUrl ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setMadeInvoice({ row: p, imageUrl: p.invoiceUrl, note: 'Invoice tersimpan.' })}
                            >
                              <Receipt size={13} aria-hidden="true" /> Lihat
                            </button>
                          ) : null}
                          {canEdit ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                aria-label={`Edit ${p.reference}`}
                                onClick={() => {
                                  setDraft({ ...p })
                                  setIsNew(false)
                                  setError('')
                                }}
                              >
                                <Pencil size={13} aria-hidden="true" /> Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm is-danger-quiet"
                                aria-label={`Hapus ${p.reference}`}
                                onClick={() => setConfirm(p)}
                              >
                                <Trash2 size={13} aria-hidden="true" /> Hapus
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="warning-strip" style={{ marginTop: 'var(--s-5)' }} role="note">
          <div>
            <strong>Nominal simulasi</strong>
            Seluruh nominal dan nomor referensi hanyalah ilustrasi. Jangan menampilkan nomor rekening
            nyata pada prototype. API key Neoxr hanya ada di server (Edge Function invoice-proxy).
          </div>
        </div>
      </RoleGate>

      {/* Drawer add/edit invoice */}
      <Drawer
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={isNew ? 'Invoice baru' : 'Edit invoice'}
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
            <Field id="inv-ref" label="Nomor invoice" required error={error}>
              <input
                id="inv-ref"
                className="input"
                value={draft.reference}
                onChange={(e) => setDraft({ ...draft, reference: e.target.value.toUpperCase() })}
              />
            </Field>
            <Field id="inv-client" label="Klien">
              <select
                id="inv-client"
                className="select"
                value={draft.clientId ?? ''}
                onChange={(e) => {
                  const c = clientRows.find((r) => r.id === e.target.value)
                  setDraft({ ...draft, clientId: c?.id ?? null, clientName: c?.displayName ?? draft.clientName })
                }}
              >
                <option value="">Pilih klien…</option>
                {clientRows.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.displayName} ({c.reference})
                  </option>
                ))}
              </select>
            </Field>
            <Field id="inv-client-name" label="Nama klien (untuk file PNG)" required>
              <input
                id="inv-client-name"
                className="input"
                value={draft.clientName}
                onChange={(e) => setDraft({ ...draft, clientName: e.target.value })}
              />
            </Field>
            <div className="form-row">
              <Field id="inv-matter" label="Referensi perkara">
                <input
                  id="inv-matter"
                  className="input"
                  value={draft.matterRef}
                  onChange={(e) => setDraft({ ...draft, matterRef: e.target.value })}
                  placeholder="DEMO-RHM-001"
                />
              </Field>
              <Field id="inv-status" label="Status">
                <select
                  id="inv-status"
                  className="select"
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value as InvoiceStatus })}
                >
                  <option value="pending">Pending</option>
                  <option value="paid">Lunas</option>
                  <option value="expired">Kedaluwarsa</option>
                </select>
              </Field>
            </div>
            <Field id="inv-amount" label="Nominal ilustrasi (Rp)" required>
              <input
                id="inv-amount"
                className="input"
                type="number"
                min={0}
                value={draft.amount}
                onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) || 0 })}
              />
            </Field>
            <Field id="inv-qr" label="Gambar QR / lampiran">
              <input
                id="inv-qr"
                className="input"
                value={draft.qrUrl}
                onChange={(e) => setDraft({ ...draft, qrUrl: e.target.value })}
                placeholder="URL publik sapahukum-media atau QR lokal"
              />
              <div className="cluster" style={{ marginTop: 'var(--s-2)' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void generateQr()}>
                  <QrCode size={13} aria-hidden="true" /> Buat QR lokal
                </button>
                <label className="btn btn-secondary btn-sm">
                  <ImagePlus size={13} aria-hidden="true" /> Unggah gambar
                  <input
                    type="file"
                    accept="image/*"
                    className="visually-hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      const res = await uploadMedia(file, 'invoices')
                      setDraft({ ...draft, qrUrl: res.url })
                      pushToast('info', res.note)
                    }}
                  />
                </label>
              </div>
              {draft.qrUrl ? (
                <img
                  src={draft.qrUrl}
                  alt="Pratinjau QR invoice"
                  style={{ width: 140, marginTop: 'var(--s-3)', border: '1px solid var(--border)' }}
                />
              ) : null}
            </Field>
          </div>
        ) : null}
      </Drawer>

      {/* Konfirmasi hapus */}
      <Drawer
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title="Hapus invoice?"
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
                const res = await invoices.remove(confirm.id)
                pushToast(res.ok ? 'success' : 'danger', res.ok ? 'Invoice dihapus.' : `Gagal: ${res.error}`)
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
            Invoice <strong>{confirm.reference}</strong> milik {confirm.clientName} akan dihapus permanen.
          </p>
        ) : null}
      </Drawer>

      {/* Hasil invoice: print thermal & download PNG */}
      <Drawer
        open={Boolean(madeInvoice)}
        onClose={() => setMadeInvoice(null)}
        title="Invoice terkonfirmasi"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setMadeInvoice(null)}>
              Tutup
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                if (!madeInvoice) return
                const ok = printThermal({
                  imageUrl: madeInvoice.imageUrl,
                  draft: toDraft(madeInvoice.row),
                  widthMm: thermalWidth,
                })
                if (!ok) pushToast('warn', 'Popup cetak diblokir browser. Izinkan popup lalu coba lagi.')
              }}
            >
              <Printer size={14} aria-hidden="true" /> Print thermal {thermalWidth}mm
            </button>
            <button
              type="button"
              className="btn btn-cta"
              onClick={async () => {
                if (!madeInvoice) return
                const res = await downloadInvoicePng({
                  imageUrl: madeInvoice.imageUrl,
                  draft: toDraft(madeInvoice.row),
                })
                pushToast('success', `PNG diunduh: ${res.fileName}${res.fallback ? ' (kartu lokal)' : ''}`)
              }}
            >
              <Download size={14} aria-hidden="true" /> Download PNG
            </button>
          </>
        }
      >
        {madeInvoice ? (
          <div className="invoice-result">
            <p className="inline-note">{madeInvoice.note}</p>
            <div className="seg" role="group" aria-label="Lebar kertas thermal">
              {([58, 80] as const).map((w) => (
                <button key={w} type="button" aria-pressed={thermalWidth === w} onClick={() => setThermalWidth(w)}>
                  {w}mm
                </button>
              ))}
            </div>
            {madeInvoice.imageUrl ? (
              <img className="invoice-preview" src={madeInvoice.imageUrl} alt={`Invoice ${madeInvoice.row.reference}`} />
            ) : (
              <p className="inline-note">Gambar invoice belum tersedia; kartu lokal dipakai saat mencetak.</p>
            )}
            <dl className="detail-list">
              <div>
                <dt>Invoice</dt>
                <dd className="mono">{madeInvoice.row.reference}</dd>
              </div>
              <div>
                <dt>Klien</dt>
                <dd>{madeInvoice.row.clientName}</dd>
              </div>
              <div>
                <dt>Nominal</dt>
                <dd>{formatIdr(madeInvoice.row.amount)}</dd>
              </div>
              <div>
                <dt>Nama file PNG</dt>
                <dd className="mono">
                  {madeInvoice.row.clientName.replace(/\s+/g, '-')}_DD-MM-YYYY_HH-mm_
                  {invoiceStatusLabel[madeInvoice.row.status]}.png
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </Drawer>
    </>
  )
}
