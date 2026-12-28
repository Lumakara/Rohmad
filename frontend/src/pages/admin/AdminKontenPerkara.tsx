/**
 * Section "Konten & Perkara" — gabungan artikel publik + matters layanan.
 * Satu tombol "Tambah", modal pilih tipe (Artikel/Perkara/Layanan).
 */
import { useMemo, useState } from 'react'
import { CardHead, EmptyState, Field, Modal } from '../../components/ui'
import { AdminHead, RoleGate } from './shared'
import { useAdminArticles } from '../../lib/adminCrud'
import { useAdminMatters } from '../../lib/adminOps'
import { useSession } from '../../context/SessionContext'
import { apiAdminContentCreate, type ContentType } from '../../lib/api'
import { serviceCategories } from '../../data/services'

type Tab = 'konten' | 'matters'

export default function AdminKontenPerkara() {
  const { activeRole, pushToast } = useSession()
  const { rows: articles, refresh } = useAdminArticles()
  const { rows: matters } = useAdminMatters()
  const canEdit = activeRole === 'super-admin' || activeRole === 'admin-layanan' || activeRole === 'advokat'

  const [tab, setTab] = useState<Tab>('konten')
  const [query] = useState('')
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<ContentType>('artikel')
  const [form, setForm] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase()
    return articles.filter((a) => !q || a.title.toLowerCase().includes(q) || a.category.toLowerCase().includes(q))
  }, [articles, query])

  const filteredMatters = useMemo(() => {
    const q = query.trim().toLowerCase()
    return matters.filter((m) => !q || m.title.toLowerCase().includes(q) || m.reference.toLowerCase().includes(q))
  }, [matters, query])

  const openNew = () => {
    setType('artikel')
    setForm({})
    setError(null)
    setOpen(true)
  }

  const submit = async () => {
    if (!form.title?.trim()) return setError('Judul wajib diisi.')
    if (type === 'artikel' && !form.slug?.trim()) {
      setError('Slug wajib diisi.')
      return
    }
    if (type === 'perkara' && !form.reference?.trim()) {
      setError('Referensi wajib diisi.')
      return
    }
    if (type === 'layanan' && !form.slug?.trim()) {
      setError('Slug wajib diisi.')
      return
    }
    const payload: Record<string, unknown> & { type: ContentType } = {
      type,
      slug: form.slug?.trim() || `${form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title: form.title.trim(),
      ...(type === 'artikel'
        ? { category: form.category, excerpt: form.excerpt, author_name: form.author_name, status: form.status ?? 'draft' }
        : type === 'perkara'
          ? { reference: form.reference, client_id: form.client_id || null, status: form.status ?? 'baru' }
          : { category: form.category, description: form.description, status: form.status ?? 'publish' }),
    }
    const res = await apiAdminContentCreate(payload)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setOpen(false)
    pushToast('success', 'Konten disimpan dan akan tampil di publik.')
    void refresh()
  }

  return (
    <>
      <AdminHead title="Konten & Perkara" desc="Kelola artikel publik dan matters layanan.">
        <div className="tabs" role="tablist" aria-label="Jenis konten">
          <button
            type="button"
            role="tab"
            id="tab-konten"
            className={`tab ${tab === 'konten' ? 'active' : ''}`}
            aria-selected={tab === 'konten'}
            onClick={() => setTab('konten')}
          >
            Konten Publik
          </button>
          <button
            type="button"
            role="tab"
            id="tab-matters"
            className={`tab ${tab === 'matters' ? 'active' : ''}`}
            aria-selected={tab === 'matters'}
            onClick={() => setTab('matters')}
          >
            Matters Layanan
          </button>
        </div>

        <RoleGate roles={['super-admin', 'admin-layanan', 'advokat']} module="konten">
          {tab === 'konten' ? (
            <div className="admin-table-card">
              <CardHead
                title="Artikel Publik"
                desc={`${filteredArticles.length} artikel.`}
                action={
                  <button type="button" className="btn btn-cta btn-sm" disabled={!canEdit} onClick={openNew}>
                    <span aria-hidden="true">+</span> Artikel baru
                  </button>
                }
              />
              {filteredArticles.length === 0 ? (
                <EmptyState title="Tidak ada artikel" body="Artikel belum dibuat." />
              ) : (
                <div className="table-wrap">
                  <table className="data-table responsive">
                    <thead>
                      <tr>
                        <th scope="col">Judul</th>
                        <th scope="col">Kategori</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredArticles.map((a) => (
                        <tr key={a.slug}>
                          <td data-label="Judul">{a.title}</td>
                          <td data-label="Kategori">{a.category}</td>
                          <td data-label="Status">{a.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="admin-table-card">
              <CardHead
                title="Matters Layanan"
                desc={`${filteredMatters.length} matter.`}
                action={
                  <button type="button" className="btn btn-cta btn-sm" disabled={!canEdit} onClick={openNew}>
                    <span aria-hidden="true">+</span> Matter baru
                  </button>
                }
              />
              {filteredMatters.length === 0 ? (
                <EmptyState title="Tidak ada matter" body="Belum ada matter layanan." />
              ) : (
                <div className="table-wrap">
                  <table className="data-table responsive">
                    <thead>
                      <tr>
                        <th scope="col">Referensi</th>
                        <th scope="col">Judul</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMatters.map((m) => (
                        <tr key={m.id}>
                          <td data-label="Referensi">{m.reference}</td>
                          <td data-label="Judul">{m.title}</td>
                          <td data-label="Status">{m.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </RoleGate>
      </AdminHead>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Tambah ${type === 'artikel' ? 'artikel' : 'matter'}`}
        desc="Pilih tipe, lalu isi field yang perlu. Simpan langsung dan tampil di publik."
        footer={
          <>
            <button className="btn btn-secondary" type="button" onClick={() => setOpen(false)}>
              Batal
            </button>
            <button className="btn btn-primary" type="button" onClick={submit}>
              Simpan
            </button>
          </>
        }
      >
        <div className="tabs" role="tablist" aria-label="Tipe konten">
          {(['artikel', 'perkara', 'layanan'] as ContentType[]).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              className={`tab ${type === t ? 'active' : ''}`}
              aria-selected={type === t}
              onClick={() => { setType(t); setForm({}); setError(null) }}
            >
              {t === 'artikel' ? 'Artikel' : t === 'perkara' ? 'Perkara' : 'Layanan'}
            </button>
          ))}
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        {type === 'artikel' && (
          <div className="form-stack">
            <Field id="ct-title" label="Judul" required>
              <input id="ct-title" className="input" value={form.title ?? ''} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </Field>
            <Field id="ct-slug" label="Slug" required hint="Kosongkan untuk auto-generate dari judul.">
              <input id="ct-slug" className="input" value={form.slug ?? ''} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} placeholder="contoh/hukum-cerai" />
            </Field>
            <Field id="ct-cat" label="Kategori">
              <select id="ct-cat" className="input" value={form.category ?? ''} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                {serviceCategories.map((c) => (<option key={c.id} value={c.name}>{c.name}</option>))}
              </select>
            </Field>
            <Field id="ct-excerpt" label="Ekstrak">
              <textarea id="ct-excerpt" className="input" rows={2} value={form.excerpt ?? ''} onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))} />
            </Field>
            <Field id="ct-status" label="Status">
              <select id="ct-status" className="input" value={form.status ?? 'draft'} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="draft">Draft</option>
                <option value="publish">Publish</option>
              </select>
            </Field>
          </div>
        )}

        {type === 'perkara' && (
          <div className="form-stack">
            <Field id="ct-ref" label="Referensi" required>
              <input id="ct-ref" className="input" value={form.reference ?? ''} onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))} placeholder="PERK-2026-001" />
            </Field>
            <Field id="ct-title" label="Judul" required>
              <input id="ct-title" className="input" value={form.title ?? ''} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </Field>
            <Field id="ct-status" label="Status">
              <select id="ct-status" className="input" value={form.status ?? 'baru'} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="baru">Baru</option>
                <option value="diproses">Diproses</option>
                <option value="selesai">Selesai</option>
              </select>
            </Field>
          </div>
        )}

        {type === 'layanan' && (
          <div className="form-stack">
            <Field id="ct-slug" label="Slug" required>
              <input id="ct-slug" className="input" value={form.slug ?? ''} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} placeholder="layanan/cerai" />
            </Field>
            <Field id="ct-title" label="Judul" required>
              <input id="ct-title" className="input" value={form.title ?? ''} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </Field>
            <Field id="ct-cat" label="Kategori" required>
              <select id="ct-cat" className="input" value={form.category ?? ''} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                <option value="">Pilih kategori…</option>
                {serviceCategories.map((c) => (<option key={c.id} value={c.name}>{c.name}</option>))}
              </select>
            </Field>
            <Field id="ct-desc" label="Deskripsi">
              <textarea id="ct-desc" className="input" rows={3} value={form.description ?? ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </Field>
            <Field id="ct-status" label="Status">
              <select id="ct-status" className="input" value={form.status ?? 'publish'} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="publish">Publish</option>
                <option value="draft">Draft</option>
              </select>
            </Field>
          </div>
        )}
      </Modal>
    </>
  )
}
