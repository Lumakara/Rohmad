/**
 * Konten publik (Putaran 20B).
 * - CRUD artikel: draft/publish, 7 kategori standar, ringkasan, cover
 *   (unggah ke sapahukum-media, fallback URL lokal).
 * - Testimoni simulasi tetap seperti sebelumnya.
 */
import { useState } from 'react'
import { ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, CardHead, EmptyState, Field } from '../../components/ui'
import { Drawer } from '../../components/admin/AdminWidgets'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'
import { useSession } from '../../context/SessionContext'
import { testimonials } from '../../data/testimonials'
import { serviceCategories } from '../../data/services'
import { formatDate } from '../../lib/i18n'
import { useAdminArticles, type AdminArticleRow } from '../../lib/adminCrud'
import { uploadMedia } from '../../lib/invoice'
import { play } from '../../lib/sound'
import { AdminHead, RoleGate } from './shared'

type Tab = 'artikel' | 'testimoni'

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80)

const blankArticle = (): AdminArticleRow => ({
  slug: '',
  title: '',
  category: serviceCategories[0]?.name ?? 'Hukum',
  excerpt: '',
  body: [{ paragraphs: [''] }],
  authorName: 'Tim Redaksi Demo',
  status: 'draft',
  coverUrl: '',
  keywords: [],
  readingMinutes: 3,
  publishedAt: null,
})

export default function AdminContent() {
  const { activeRole, pushToast } = useSession()
  const [tab, setTab] = useState<Tab>('artikel')
  const [testimonialRows, setTestimonialRows] = useState(testimonials)
  const [query, setQuery] = useState('')
  const articles = useAdminArticles()
  const [draft, setDraft] = useState<AdminArticleRow | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [confirm, setConfirm] = useState<AdminArticleRow | null>(null)
  const [error, setError] = useState('')

  const canEdit = activeRole === 'super-admin' || activeRole === 'admin-layanan' || activeRole === 'advokat'

  const filteredArticles = articles.rows.filter((a) => {
    const q = query.trim().toLowerCase()
    return !q || a.title.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)
  })
  const filteredTestimonials = testimonialRows.filter((t) => {
    const q = query.trim().toLowerCase()
    return !q || t.authorLabel.toLowerCase().includes(q) || t.context.toLowerCase().includes(q)
  })

  const openNew = () => {
    setDraft(blankArticle())
    setIsNew(true)
    setError('')
  }

  const submit = async () => {
    if (!draft) return
    if (draft.title.trim().length < 6) return setError('Judul minimal 6 karakter.')
    const slug = draft.slug || slugify(draft.title)
    if (!slug) return setError('Slug tidak valid.')
    if (articles.rows.some((a) => a.slug === slug && (isNew || a.slug !== draft.slug)))
      return setError('Slug sudah dipakai artikel lain.')
    const res = await articles.save({ ...draft, slug })
    if (!res.ok) return setError(res.error)
    play('success')
    pushToast('success', isNew ? 'Artikel dibuat.' : 'Artikel diperbarui.')
    setDraft(null)
  }

  return (
    <>
      <AdminHead title="Konten publik" desc="Kelola artikel wawasan dan testimoni yang tampil di website publik.">
        {tab === 'artikel' && canEdit ? (
          <button type="button" className="btn btn-cta btn-sm" onClick={openNew}>
            <Plus size={14} aria-hidden="true" /> Artikel baru
          </button>
        ) : null}
      </AdminHead>

      <RoleGate roles={['super-admin', 'admin-layanan', 'advokat']} module="konten">
        <div className="tabs" role="tablist" aria-label="Jenis konten">
          <button
            type="button"
            role="tab"
            id="tab-artikel"
            className="tab"
            aria-selected={tab === 'artikel'}
            aria-controls="panel-artikel"
            onClick={() => setTab('artikel')}
          >
            Artikel <span className="tab-count">{articles.rows.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            id="tab-testimoni"
            className="tab"
            aria-selected={tab === 'testimoni'}
            aria-controls="panel-testimoni"
            onClick={() => setTab('testimoni')}
          >
            Testimoni <span className="tab-count">{testimonialRows.length}</span>
          </button>
        </div>

        {tab === 'artikel' ? (
          <div id="panel-artikel" role="tabpanel" aria-labelledby="tab-artikel" className="admin-table-card">
            <CardHead
              title="Artikel wawasan hukum"
              desc="Draft tidak tampil di situs publik. Publish langsung tayang."
              action={<RealtimeBadge state={articles.state} />}
            />
            <div className="table-toolbar">
              <div className="grow">
                <label className="visually-hidden" htmlFor="cnt-search">
                  Cari artikel
                </label>
                <input
                  id="cnt-search"
                  className="input"
                  type="search"
                  placeholder="Cari judul atau kategori artikel…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>
            {filteredArticles.length === 0 ? (
              <EmptyState
                title="Tidak ada artikel yang cocok"
                body="Ubah kata kunci pencarian atau buat artikel baru."
                action={
                  canEdit ? (
                    <button type="button" className="btn btn-cta" onClick={openNew}>
                      Artikel baru
                    </button>
                  ) : undefined
                }
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table responsive">
                  <thead>
                    <tr>
                      <th scope="col">Judul</th>
                      <th scope="col">Kategori</th>
                      <th scope="col">Penulis</th>
                      <th scope="col">Tanggal</th>
                      <th scope="col">Status</th>
                      {canEdit ? <th scope="col">Aksi</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredArticles.map((a) => (
                      <tr key={a.slug}>
                        <td data-label="Judul">
                          <strong>{a.title}</strong>
                          <div className="cell-ref">/artikel/{a.slug}</div>
                        </td>
                        <td data-label="Kategori">{a.category}</td>
                        <td data-label="Penulis">{a.authorName || '—'}</td>
                        <td data-label="Tanggal">{a.publishedAt ? formatDate(a.publishedAt) : '—'}</td>
                        <td data-label="Status">
                          <Badge tone={a.status === 'publish' ? 'done' : 'wait'} plain>
                            {a.status === 'publish' ? 'Tayang' : 'Draft'}
                          </Badge>
                        </td>
                        {canEdit ? (
                          <td data-label="Aksi">
                            <div className="cell-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                aria-label={`Edit ${a.title}`}
                                onClick={() => {
                                  setDraft({ ...a })
                                  setIsNew(false)
                                  setError('')
                                }}
                              >
                                <Pencil size={13} aria-hidden="true" /> Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm is-danger-quiet"
                                aria-label={`Hapus ${a.title}`}
                                onClick={() => setConfirm(a)}
                              >
                                <Trash2 size={13} aria-hidden="true" /> Hapus
                              </button>
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div id="panel-testimoni" role="tabpanel" aria-labelledby="tab-testimoni" className="admin-table-card">
            <CardHead title="Testimoni simulasi" desc="Wajib berlabel simulasi di setiap tampilan publik." />
            <div className="table-toolbar">
              <div className="grow">
                <label className="visually-hidden" htmlFor="tst-search">
                  Cari testimoni
                </label>
                <input
                  id="tst-search"
                  className="input"
                  type="search"
                  placeholder="Cari label atau konteks testimoni…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>
            {filteredTestimonials.length === 0 ? (
              <EmptyState title="Tidak ada testimoni yang cocok" body="Ubah kata kunci pencarian." />
            ) : (
              <div className="table-wrap">
                <table className="data-table responsive">
                  <thead>
                    <tr>
                      <th scope="col">Penulis demo</th>
                      <th scope="col">Konteks</th>
                      <th scope="col">Kutipan</th>
                      <th scope="col">Status</th>
                      {canEdit ? <th scope="col" /> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTestimonials.map((t) => (
                      <tr key={t.id}>
                        <td data-label="Penulis demo">
                          <strong>{t.authorLabel}</strong>
                        </td>
                        <td data-label="Konteks">{t.context}</td>
                        <td data-label="Kutipan">“{t.quote}”</td>
                        <td data-label="Status">
                          <Badge tone="wait" plain>
                            Simulasi
                          </Badge>
                        </td>
                        {canEdit ? (
                          <td data-label="Aksi">
                            <div className="cell-actions">
                              <button
                                className="btn btn-secondary btn-sm"
                                type="button"
                                onClick={() => {
                                  setTestimonialRows((prev) => prev.filter((row) => row.id !== t.id))
                                  pushToast('info', `Testimoni ${t.authorLabel} disembunyikan dari daftar (simulasi).`)
                                }}
                              >
                                Sembunyikan
                              </button>
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <p className="inline-note" style={{ marginTop: 'var(--s-5)' }}>
          Artikel publish tersimpan di Supabase (tabel articles). Testimoni masih state sesi.
        </p>
      </RoleGate>

      {/* Drawer artikel */}
      <Drawer
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={isNew ? 'Artikel baru' : 'Edit artikel'}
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
            <Field id="art-title" label="Judul" required error={error}>
              <input
                id="art-title"
                className="input"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </Field>
            <div className="form-row">
              <Field id="art-slug" label="Slug" hint="Kosongkan untuk dibuat dari judul.">
                <input
                  id="art-slug"
                  className="input"
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: slugify(e.target.value) })}
                />
              </Field>
              <Field id="art-cat" label="Kategori">
                <select
                  id="art-cat"
                  className="select"
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                >
                  {serviceCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field id="art-excerpt" label="Ringkasan">
              <textarea
                id="art-excerpt"
                className="textarea"
                rows={2}
                value={draft.excerpt}
                onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
              />
            </Field>
            <Field id="art-body" label="Isi (paragraf pertama)">
              <textarea
                id="art-body"
                className="textarea"
                rows={5}
                value={draft.body[0]?.paragraphs?.[0] ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, body: [{ ...draft.body[0], paragraphs: [e.target.value] }] })
                }
              />
            </Field>
            <Field id="art-cover" label="Cover (URL atau unggah)">
              <input
                id="art-cover"
                className="input"
                value={draft.coverUrl}
                onChange={(e) => setDraft({ ...draft, coverUrl: e.target.value })}
                placeholder="https://… atau unggah gambar"
              />
              <label className="btn btn-secondary btn-sm" style={{ marginTop: 'var(--s-2)' }}>
                <ImagePlus size={13} aria-hidden="true" /> Unggah cover
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const res = await uploadMedia(file, 'covers')
                    setDraft({ ...draft, coverUrl: res.url })
                    pushToast('info', res.note)
                  }}
                />
              </label>
            </Field>
            <div className="form-row">
              <Field id="art-author" label="Penulis">
                <input
                  id="art-author"
                  className="input"
                  value={draft.authorName}
                  onChange={(e) => setDraft({ ...draft, authorName: e.target.value })}
                />
              </Field>
              <Field id="art-read" label="Menit baca">
                <input
                  id="art-read"
                  className="input"
                  type="number"
                  min={1}
                  value={draft.readingMinutes}
                  onChange={(e) => setDraft({ ...draft, readingMinutes: Number(e.target.value) || 1 })}
                />
              </Field>
            </div>
            <Field id="art-status" label="Status">
              <select
                id="art-status"
                className="select"
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as 'draft' | 'publish' })}
              >
                <option value="draft">Draft (tidak tayang)</option>
                <option value="publish">Publish (tayang)</option>
              </select>
            </Field>
          </div>
        ) : null}
      </Drawer>

      {/* Konfirmasi hapus artikel */}
      <Drawer
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title="Hapus artikel?"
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
                const res = await articles.remove(confirm.slug)
                pushToast(res.ok ? 'success' : 'danger', res.ok ? 'Artikel dihapus.' : `Gagal: ${res.error}`)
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
            Artikel <strong>{confirm.title}</strong> akan dihapus permanen, termasuk dari halaman publik bila
            sudah tayang.
          </p>
        ) : null}
      </Drawer>
    </>
  )
}
