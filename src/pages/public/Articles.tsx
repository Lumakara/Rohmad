import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  Clock,
  Link2,
  Search,
  Share2,
  X,
} from 'lucide-react'
import { Breadcrumb, EmptyState } from '../../components/ui'
import { Magnetic, MaskReveal, PillTabs } from '../../components/MotionPrimitives'
import { BlurText, PageBackdrop, SpotlightCard } from '../../components/Bits'
import { articleCategories, articles } from '../../data/articles'
import { articlePhoto, articlePhotoFallback } from '../../data/media'
import { formatDate } from '../../lib/i18n'
import { play } from '../../lib/sound'
import type { Article } from '../../data/types'

const BOOKMARK_KEY = 'sapahukum:artikel-tersimpan'

function useBookmarks() {
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY)
      return raw ? (JSON.parse(raw) as string[]) : []
    } catch {
      return []
    }
  })

  const toggle = useCallback((slug: string) => {
    play('swap')
    setSaved((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
      try {
        localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next))
      } catch {
        /* mode privat / kuota penuh — bookmark tetap jalan di sesi ini */
      }
      return next
    })
  }, [])

  return { saved, toggle }
}

/** Salin tautan + konfirmasi singkat (checkmark). */
function CopyLinkButton({ slug, compact }: { slug: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    const url = `${window.location.origin}/artikel/${slug}`
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      /* fallback: sebagian browser menolak clipboard tanpa HTTPS */
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <button
      type="button"
      className={`copy-link${copied ? ' is-copied' : ''}${compact ? ' copy-link-sm' : ''}`}
      onClick={copy}
      aria-label={copied ? 'Tautan tersalin' : 'Salin tautan artikel'}
    >
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="ok"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <Check size={14} aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="link"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <Link2 size={14} aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
      {compact ? null : <span>{copied ? 'Tersalin' : 'Salin tautan'}</span>}
    </button>
  )
}

function BookmarkButton({
  slug,
  active,
  onToggle,
}: {
  slug: string
  active: boolean
  onToggle: (slug: string) => void
}) {
  return (
    <button
      type="button"
      className={`bookmark-btn${active ? ' is-active' : ''}`}
      aria-pressed={active}
      aria-label={active ? 'Hapus dari simpanan' : 'Simpan artikel'}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onToggle(slug)
      }}
    >
      <motion.span animate={active ? { scale: [1, 1.28, 1] } : { scale: 1 }} transition={{ duration: 0.32 }}>
        {active ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
      </motion.span>
    </button>
  )
}

/** Drawer pratinjau artikel — cukup 2 blok pertama agar tidak jadi halaman kedua. */
function ArticlePreview({
  article,
  onClose,
  saved,
  onToggle,
}: {
  article: Article | null
  onClose: () => void
  saved: string[]
  onToggle: (slug: string) => void
}) {
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!article) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [article, onClose])

  return (
    <AnimatePresence>
      {article ? (
        <div className="qv-root">
          <motion.div
            className="qv-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            className="qv-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ap-title"
            initial={reduce ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reduce ? undefined : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="qv-media">
              <img src={articlePhoto[article.slug] ?? articlePhotoFallback} alt="" />
              <button type="button" className="qv-close" aria-label="Tutup pratinjau" onClick={onClose}>
                <X size={16} aria-hidden="true" />
              </button>
              <span className="qv-cat">{article.category}</span>
            </div>

            <div className="qv-body">
              <h2 id="ap-title">{article.title}</h2>
              <p className="ap-meta">
                {article.authorName} · {formatDate(article.publishedAt)} ·{' '}
                <Clock size={12} aria-hidden="true" /> {article.readingMinutes} menit baca
              </p>

              <div className="ap-blocks">
                {article.body.slice(0, 2).map((block, i) => (
                  <div key={i}>
                    {block.heading ? <h3 className="qv-h3">{block.heading}</h3> : null}
                    {block.paragraphs.slice(0, i === 0 ? 2 : 1).map((p, j) => (
                      <p key={j}>{p}</p>
                    ))}
                  </div>
                ))}
              </div>

              <p className="qv-note">
                Pratinjau singkat. Artikel lengkap berisi uraian tahapan dan hal yang perlu
                disiapkan — tetap bersifat informasi umum, bukan nasihat hukum.
              </p>

              <div className="qv-actions qv-actions-row">
                <Link className="btn btn-cta" to={`/artikel/${article.slug}`} onClick={onClose}>
                  Baca lengkap <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <BookmarkButton slug={article.slug} active={saved.includes(article.slug)} onToggle={onToggle} />
                <CopyLinkButton slug={article.slug} compact />
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  )
}

export default function Articles() {
  const [params, setParams] = useSearchParams()
  const activeCategory = params.get('kategori')
  const [searchInput, setSearchInput] = useState(params.get('q') ?? '')
  const [preview, setPreview] = useState<Article | null>(null)
  const { saved, toggle } = useBookmarks()

  // Pencarian real-time: input langsung mengganti query di URL (tanpa reload).
  useEffect(() => {
    const id = window.setTimeout(() => {
      const next = new URLSearchParams(params)
      if (searchInput.trim()) next.set('q', searchInput.trim())
      else next.delete('q')
      if (next.toString() !== params.toString()) setParams(next, { replace: true })
    }, 160)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  const query = params.get('q') ?? ''

  const results = useMemo(() => {
    const q = query.toLowerCase().trim()
    return articles.filter((article) => {
      if (activeCategory && article.category !== activeCategory) return false
      if (!q) return true
      return [article.title, article.excerpt, ...article.keywords]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [query, activeCategory])

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const tabs = articleCategories.map((category) => ({
    id: (category === 'Semua' ? null : category) as string | null,
    label: category,
    count:
      category === 'Semua'
        ? articles.length
        : articles.filter((a) => a.category === category).length,
  }))

  return (
    <>
      <div className="page-hero">
        <PageBackdrop variant="dot" className="article-backdrop" />
        <div className="container">
          <Breadcrumb items={[{ label: 'Beranda', to: '/' }, { label: 'Artikel' }]} />
          <MaskReveal>
            <span className="eyebrow">Artikel</span>
            <h1 style={{ marginTop: 'var(--s-3)' }}>
              <BlurText text="Bacaan hukum dalam bahasa sehari-hari" />
            </h1>
          </MaskReveal>
          <p className="lead">
            Artikel edukasi umum untuk membantu Anda memahami istilah, tahapan, dan pilihan langkah.
            Semua artikel bersifat informatif dan tidak menggantikan konsultasi profesional.
          </p>
        </div>
      </div>

      <section className="section-tight">
        <div className="container">
          <div className="articles-toolbar">
            <div className="articles-search">
              <label className="visually-hidden" htmlFor="articles-search">
                Cari artikel
              </label>
              <Search size={16} aria-hidden="true" />
              <input
                id="articles-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari artikel — misalnya: somasi, warisan, panggilan"
                autoComplete="off"
              />
              {searchInput ? (
                <button
                  type="button"
                  className="articles-search-clear"
                  aria-label="Bersihkan pencarian"
                  onClick={() => setSearchInput('')}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <span className="articles-count" aria-live="polite">
              {results.length} artikel
            </span>
          </div>

          <PillTabs
            items={tabs}
            value={activeCategory}
            onChange={(id) => {
              setParam('kategori', id)
              play('tab')
            }}
            label="Filter kategori artikel"
            layoutGroup="articles"
            size="sm"
          />

          {results.length === 0 ? (
            <EmptyState
              title="Belum ada artikel yang cocok"
              body="Coba kata kunci lain, atau tampilkan semua artikel tanpa filter."
              action={
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setSearchInput('')
                    setParams(new URLSearchParams(), { replace: true })
                  }}
                >
                  Tampilkan semua artikel
                </button>
              }
            />
          ) : (
            <div className="article-list">
              <AnimatePresence mode="popLayout" initial={false}>
                {results.map((article, i) => (
                  <motion.article
                    key={article.slug}
                    layout
                    className="article-row"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{
                      duration: 0.34,
                      delay: Math.min(i * 0.045, 0.3),
                      ease: [0.2, 0.6, 0.25, 1],
                    }}
                  >
                    <button
                      type="button"
                      className="article-row-media"
                      onClick={() => setPreview(article)}
                      aria-label={`Pratinjau ${article.title}`}
                    >
                      <img
                        src={articlePhoto[article.slug] ?? articlePhotoFallback}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                    <div className="article-row-body">
                      <SpotlightCard className="article-row-spot">
                      <div className="article-row-top">
                        <span className="badge badge-brand badge-plain">{article.category}</span>
                        <span className="article-row-time">
                          <Clock size={12} aria-hidden="true" /> {article.readingMinutes} menit baca
                        </span>
                      </div>
                      <h3>
                        <Link to={`/artikel/${article.slug}`}>{article.title}</Link>
                      </h3>
                      <p>{article.excerpt}</p>
                      <div className="article-row-foot">
                        <span className="article-row-meta">
                          {article.authorName} · {formatDate(article.publishedAt)}
                        </span>
                        <div className="article-row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setPreview(article)}
                          >
                            Pratinjau
                          </button>
                          <CopyLinkButton slug={article.slug} compact />
                          <BookmarkButton
                            slug={article.slug}
                            active={saved.includes(article.slug)}
                            onToggle={toggle}
                          />
                        </div>
                      </div>
                      </SpotlightCard>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="split">
            <div>
              <span className="eyebrow">Batasan</span>
              <h2 className="section-title" style={{ marginTop: 'var(--s-2)' }}>
                Apa yang tidak kami lakukan di artikel
              </h2>
              <p className="text-soft" style={{ marginTop: 'var(--s-3)' }}>
                Artikel tidak menilai perkara, tidak memprediksi hasil, dan tidak menyarankan
                tindakan spesifik untuk situasi tertentu. Bila Anda menghadapi situasi konkret,
                ajukan konsultasi agar dapat ditinjau tersendiri.
              </p>
              <div className="cluster" style={{ marginTop: 'var(--s-5)' }}>
                <Magnetic>
                  <Link className="btn btn-cta" to="/konsultasi">
                    Konsultasi awal
                  </Link>
                </Magnetic>
                <Link className="btn btn-secondary" to="/layanan">
                  Lihat layanan terkait
                </Link>
              </div>
            </div>
            <div className="article-note-card">
              <span className="article-note-mark" aria-hidden="true">
                <BookOpen size={20} />
              </span>
              <p>
                Seluruh artikel ditulis sebagai panduan umum. Untuk perkara yang sedang berjalan,
                gunakan Portal Klien agar informasi yang Anda terima sesuai dengan berkas Anda.
              </p>
              <span className="article-note-foot">
                <Share2 size={13} aria-hidden="true" /> Simpan artikel dengan tombol bookmark —
                tersimpan di perangkat ini saja.
              </span>
            </div>
          </div>
        </div>
      </section>

      <ArticlePreview
        article={preview}
        onClose={() => setPreview(null)}
        saved={saved}
        onToggle={toggle}
      />
    </>
  )
}
