import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { ArrowRight, Bookmark, BookmarkCheck, Check, Clock, Link2 } from 'lucide-react'
import { Alert, EmptyState } from '../../components/ui'
import { Seo, siteUrl } from '../../components/Seo'
import { DotGrid, SpotlightCard } from '../../components/Bits'
import { articleBySlug, articles } from '../../data/articles'
import { articlePhoto, articlePhotoFallback } from '../../data/media'
import { services } from '../../data/services'
import { formatDate } from '../../lib/i18n'
import { play } from '../../lib/sound'
import { toggleSaved, getSaved } from '../../lib/bookmarks'

export default function ArticleDetail() {
  const { slug } = useParams()
  const article = slug ? articleBySlug(slug) : undefined
  const bodyRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: bodyRef,
    offset: ['start start', 'end end'],
  })
  const progress = useSpring(scrollYProgress, { stiffness: 240, damping: 36, mass: 0.3 })

  /* Parallax foto hero: bergeser lebih lambat dari halaman. */
  const heroRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const photoY = useTransform(heroProgress, [0, 1], ['0%', '18%'])
  const photoScale = useTransform(heroProgress, [0, 1], [1, 1.08])

  const [saved, setSaved] = useState<string[]>(() => getSaved())
  const [copied, setCopied] = useState(false)

  if (!article) {
    return (
      <div className="section">
        <div className="container">
          <EmptyState
            title="Artikel tidak ditemukan"
            body="Tautan mungkin sudah berubah. Kembali ke daftar artikel untuk memilih bacaan lain."
            action={
              <Link className="btn btn-cta" to="/artikel">
                Kembali ke artikel
              </Link>
            }
          />
        </div>
      </div>
    )
  }

  const isSaved = saved.includes(article.slug)
  const related = articles.filter((a) => a.slug !== article.slug).slice(0, 2)
  const relatedServices = services.slice(0, 3)

  const toggleBookmark = () => {
    play('swap')
    setSaved(toggleSaved(article.slug))
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {
      /* clipboard ditolak browser */
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <>
      {article ? (
              <Seo
                title={article.title}
                description={article.excerpt}
                path={`/artikel/${article.slug}`}
                type="article"
                jsonLd={{
                  '@context': 'https://schema.org',
                  '@type': 'Article',
                  headline: article.title,
                  description: article.excerpt,
                  datePublished: article.publishedAt,
                  dateModified: article.publishedAt,
                  author: { '@type': 'Person', name: article.authorName },
                  publisher: { '@type': 'Organization', name: 'Rohmad — Kantor Hukum' },
                  url: `${siteUrl}/artikel/${article.slug}`,
                  keywords: article.keywords.join(', '),
                  inLanguage: 'id-ID',
                }}
              />
            ) : null}
      {reduce ? null : (
        <motion.div
          className="reading-progress"
          aria-hidden="true"
          style={{ scaleX: progress }}
        />
      )}

      <div className="page-hero page-hero-article" ref={heroRef}>
        <DotGrid className="article-dotgrid" />
        <div className="container">
          <div className="page-hero-bg" style={{ backgroundImage: "url(/media/b-h1.webp)" }} />
          <div className="article-hero-split">
            <div>
              <span className="badge badge-brand badge-plain">{article.category}</span>
              <motion.h1
                style={{ marginTop: 'var(--s-4)', maxWidth: '26ch' }}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.2, 0.6, 0.25, 1] }}
              >
                {article.title}
              </motion.h1>
              <div className="meta-row" style={{ marginTop: 'var(--s-4)' }}>
                <span>{article.authorName}</span>
                <span className="dot" aria-hidden="true" />
                <span>{formatDate(article.publishedAt)}</span>
                <span className="dot" aria-hidden="true" />
                <span>
                  <Clock size={12} aria-hidden="true" /> {article.readingMinutes} menit baca
                </span>
              </div>
              <div className="article-hero-actions">
                <button
                  type="button"
                  className={`btn btn-secondary btn-sm${isSaved ? ' is-saved' : ''}`}
                  aria-pressed={isSaved}
                  onClick={toggleBookmark}
                >
                  {isSaved ? (
                    <BookmarkCheck size={15} aria-hidden="true" />
                  ) : (
                    <Bookmark size={15} aria-hidden="true" />
                  )}
                  {isSaved ? 'Tersimpan' : 'Simpan'}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={copyLink}>
                  {copied ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
                  {copied ? 'Tersalin' : 'Salin tautan'}
                </button>
              </div>
            </div>
            <motion.div
              className="article-hero-photo"
              style={reduce ? undefined : { y: photoY, scale: photoScale }}
              initial={reduce ? false : { clipPath: 'inset(0 0 100% 0)' }}
              animate={{ clipPath: 'inset(0 0 0% 0)' }}
              transition={{ duration: 0.8, ease: [0.2, 0.6, 0.25, 1] }}
            >
              <img src={articlePhoto[article.slug] ?? articlePhotoFallback} alt="" />
            </motion.div>
          </div>
        </div>
      </div>

      <section className="section-tight">
        <div className="container">
          <div className="split">
            <article className="article-body prose-wide" ref={bodyRef}>
              {article.body.map((block, i) => (
                <motion.section
                  key={`${block.heading ?? 'intro'}-${i}`}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.4 }}
                >
                  {block.heading ? <h2>{block.heading}</h2> : null}
                  {block.paragraphs.map((paragraph, j) => (
                    <p key={j}>{paragraph}</p>
                  ))}
                </motion.section>
              ))}

              <Alert tone="warn" title="Bukan nasihat hukum">
                Artikel ini bersifat informasi umum. Untuk situasi konkret, konsultasikan lebih dulu
                agar dapat ditinjau sesuai fakta dan dokumen yang ada.
              </Alert>

              <div className="card card-pad" style={{ marginTop: 'var(--s-8)' }}>
                <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-md)' }}>
                  Ada situasi yang ingin ditanyakan?
                </h3>
                <p className="text-soft" style={{ marginTop: 'var(--s-2)', fontSize: 'var(--text-sm)' }}>
                  Konsultasi awal dapat diajukan tanpa akun. Cukup sampaikan informasi kontak minimum
                  dan kategori kebutuhan.
                </p>
                <div className="cluster" style={{ marginTop: 'var(--s-4)' }}>
                  <Link className="btn btn-cta" to="/konsultasi">
                    Ajukan konsultasi awal <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link className="btn btn-secondary" to="/artikel">
                    Kembali ke artikel
                  </Link>
                </div>
              </div>
            </article>

            <aside className="stack-sm article-side">
              <SpotlightCard className="card card-pad">
                <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-md)' }}>
                  Artikel lain
                </h3>
                <ul className="side-article-list">
                  {related.map((item) => (
                    <li key={item.slug}>
                      <Link to={`/artikel/${item.slug}`}>
                        <span className="side-thumb">
                          <img
                            src={articlePhoto[item.slug] ?? articlePhotoFallback}
                            alt=""
                            loading="lazy"
                          />
                        </span>
                        <span>
                          <strong>{item.title}</strong>
                          <em>
                            {item.readingMinutes} menit baca · {formatDate(item.publishedAt)}
                          </em>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </SpotlightCard>

              <div className="card card-pad">
                <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-md)' }}>
                  Layanan terkait
                </h3>
                <ul className="list-plain" style={{ marginTop: 'var(--s-3)' }}>
                  {relatedServices.map((service) => (
                    <li key={service.slug}>
                      <Link to={`/layanan/${service.slug}`}>{service.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  )
}
