import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import type { MotionValue } from 'framer-motion'
import {
  ArrowRight,
  CalendarClock,
  Clock,
  FileText,
  Search,
  Users,
} from 'lucide-react'
/* Berat & di bawah fold: dipecah jadi chunk sendiri, bukan bagian first paint. */
const Monitor = lazy(() => import('../../components/Monitor'))
import {
  Magnetic,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from '../../components/MotionPrimitives'
import { ClickSpark, Marquee, SpotlightCard, SplitText } from '../../components/Bits'
import { AccordionGallery, ProfileCard } from '../../components/ReactBits'
import { Tilt3DCard } from '../../components/Ultra'
import { articles } from '../../data/articles'
import { articlePhoto, articlePhotoFallback } from '../../data/media'
import { advocates } from '../../data/team'
import { useSession } from '../../context/SessionContext'
import { formatDate } from '../../lib/i18n'
import { Seo } from '../../components/Seo'

const HOME_SEO = {
  title: 'Rohmad — Kantor Hukum & Layanan Hukum Online',
  description: 'Konsultasi hukum online, layanan pengacara perceraian, perdata, pidana, dan bisnis di Indonesia. Hubungi tim hukum kami untuk bantuan hukum yang jelas dan terarah.',
}

const marqueeMessages = [
  'Konsultasi awal tanpa akun',
  'Progres perkara terpantau di Portal Klien',
  'Katalog layanan diperbarui berkala',
  'Penjelasan hukum dalam bahasa sehari-hari',
  'Ketersediaan layanan dikonfirmasi admin',
  'Data contoh untuk keperluan prototype',
]

/** Galeri beranda (section, bukan route). Foto stok ilustrasi, bukan kantor asli. */
const galleryItems = [
  { image: '/media/galeri-ruang-konsultasi.jpg', label: 'Ruang konsultasi', caption: 'Diskusi awal bersama tim' },
  { image: '/media/galeri-perpustakaan-hukum.jpg', label: 'Perpustakaan hukum', caption: 'Referensi dan riset putusan' },
  { image: '/media/galeri-ruang-sidang.jpg', label: 'Ruang sidang', caption: 'Pendampingan di persidangan' },
  { image: '/media/galeri-lobi-kantor.jpg', label: 'Lobi kantor', caption: 'Area penerimaan klien' },
  { image: '/media/galeri-dokumen-notaris.jpg', label: 'Dokumen & notaris', caption: 'Legalitas dan akta' },
  { image: '/media/galeri-gedung-kantor.jpg', label: 'Gedung kantor', caption: 'Lokasi pelayanan' },
  { image: '/media/galeri-arsip-hukum.jpg', label: 'Arsip hukum', caption: 'Catatan perkara' },
  { image: '/media/galeri-ruang-kerja.jpg', label: 'Ruang kerja advokat', caption: 'Penyusunan dokumen' },
]

/* Aset lokal yang benar-benar ada di public/media: hanya .webm (VP9).
   Jalur .mp4 lama tidak pernah ada sehingga <video> gagal 404. */
const HERO_VIDEO = '/media/bg-hero.webm'
const HERO_POSTER = '/media/galeri-lobi-kantor.jpg'

/**
 * Latar hero bergerak. Poster tampil di first paint (lapisan latar), video
 * dekoratif (tanpa kontrol, muted, loop) dimuat setelahnya dan menghilang
 * sendiri bila codec tidak didukung atau autoplay ditolak.
 */
function HeroMedia({ y }: { y: MotionValue<string> | number }) {
  const reduce = useReducedMotion()

  return (
    <motion.div className="hero-media" aria-hidden="true" style={{ y }}>
      {/* Poster = first paint. Video di atasnya baru muncul saat benar-benar bisa diputar. */}
      <div className="hero-bg" />
      {reduce ? null : (
        <video
          className="hero-video"
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          poster={HERO_POSTER}
          disablePictureInPicture
          tabIndex={-1}
          onPlaying={(e) => e.currentTarget.classList.add('is-ready')}
          onError={(e) => e.currentTarget.classList.remove('is-ready')}
        >
          <source src={HERO_VIDEO} type="video/webm; codecs=vp9" />
        </video>
      )}
      <div className="hero-overlay" />
    </motion.div>
  )
}

function Hero() {
  const reduce = useReducedMotion()

  return (
    <section className="hero hero-photo">
      <HeroMedia y={0} />
      <div className="container hero-inner">
        <motion.div
          className="hero-copy"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12 }}
        >
          <h1 className="hero-title">Kantor hukum &amp; layanan digital</h1>
          <p className="hero-lead">Konsultasi awal tanpa akun · progres terpantau</p>
          <div className="hero-actions">
            <ClickSpark>
              <Magnetic>
                <Link className="btn btn-cta btn-lg" to="/konsultasi">
                  Mulai Konsultasi <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </Magnetic>
            </ClickSpark>
            <Magnetic strength={5}>
              <Link className="btn btn-hero-ghost btn-lg" to="/layanan">
                Lihat Semua Layanan
              </Link>
            </Magnetic>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* ------------------------- Artikel (bento) ------------------------------ */
const articleLayout = ['is-lead', 'is-tall', 'is-wide']

function ArticleBento() {
  const latest = articles.slice(0, 3)

  return (
    <StaggerGrid className="article-bento">
      {latest.map((article, i) => (
        <StaggerItem key={article.slug} className={`bento-item ${articleLayout[i] ?? ''}`}>
          <SpotlightCard className="bento-spot">
              <Link className="bento-card" to={`/artikel/${article.slug}`}>
                <span className="bento-media">
                  <img
                    src={articlePhoto[article.slug] ?? articlePhotoFallback}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                </span>
                <span className="bento-body">
                  <span className="badge badge-brand badge-plain">{article.category}</span>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt}</p>
                  <span className="bento-meta">
                    {formatDate(article.publishedAt)} · {article.readingMinutes} menit baca
                  </span>
                </span>
                <span className="bento-arrow" aria-hidden="true">
                  <ArrowRight size={16} />
                </span>
              </Link>
          </SpotlightCard>
        </StaggerItem>
      ))}
    </StaggerGrid>
  )
}

const availabilityMap = {
  tersedia: { label: 'Tersedia', tone: 'done' as const },
  penuh: { label: 'Kapasitas penuh', tone: 'danger' as const },
  'tidak-bertugas': { label: 'Tidak bertugas', tone: 'off' as const },
}

const advocatePhoto: Record<string, string> = {
  'adv-01': 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
  'adv-02': 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80',
  'adv-03': 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
  'adv-04': 'https://images.unsplash.com/photo-1556157382-97eda2d62296?auto=format&fit=crop&w=400&q=80',
}


const STANDARDS = [
  {
    id: 'konsultasi-awal',
    Icon: Search,
    tag: 'Gratis',
    detail: 'Tahap 1 dari 4 · 20–30 menit',
    title: 'Konsultasi awal',
    desc: 'Ceritakan situasi secara umum. Kami menjelaskan pilihan dan tahapan tanpa menilai siapa benar atau salah.',
  },
  {
    id: 'review-berkas',
    Icon: FileText,
    tag: 'Dokumen',
    detail: 'Tahap 2 dari 4 · 1–3 hari kerja',
    title: 'Review berkas',
    desc: 'Dokumen yang Anda siapkan ditinjau untuk memetakan opsi hukum yang tersedia. Tidak ada biaya tersembunyi pada tahap ini.',
  },
  {
    id: 'strategi',
    Icon: Clock,
    tag: 'Rencana',
    detail: 'Tahap 3 dari 4 · 2–5 hari kerja',
    title: 'Strategi',
    desc: 'Kami menyusun rencana penanganan: langkah awal, dokumentasi yang diperlukan, dan estimasi waktu penyelesaian.',
  },
  {
    id: 'progres',
    Icon: CalendarClock,
    tag: 'Pemantauan',
    detail: 'Tahap 4 dari 4 · berjalan',
    title: 'Progres & pelaporan',
    desc: 'Pendampingan berjalan sesuai jadwal. Setiap perkembangan yang telah disetujui tampil di Portal Klien.',
  },
]

/**
 * Kartu tim: adaptasi React Bits profile-card + reflective-card.
 * Sengaja TANPA animasi opacity-masuk di pembungkus kartu: sebelumnya kartu
 * bisa tertinggal di opacity 0 saat animasi tidak selesai (akar masalah isi
 * grid tim tidak terlihat). Kilap kursor bersifat dekoratif dan tidak pernah
 * menyembunyikan konten.
 */
function TeamCard({ advocateId }: { advocateId: string }) {
  const adv = advocates.find((a) => a.id === advocateId)
  if (!adv) return null

  const av = availabilityMap[adv.availability]

  return (
    <ProfileCard
      name={adv.displayName}
      title={adv.focus}
      initials={adv.initials}
      photo={advocatePhoto[adv.id]}
      status={av.label}
      statusTone={av.tone === 'done' ? 'ok' : av.tone === 'danger' ? 'warn' : 'off'}
      meta={`±${adv.activeMatters + 4} tahun pengalaman · ${adv.activeMatters} perkara aktif`}
    >
      <Link className="btn btn-cta btn-sm btn-block" to="/konsultasi">
        Konsultasi <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </ProfileCard>
  )
}

/**
 * Standar kerja: 4 kartu horizontal, bisa di-swipe/drag + tombol prev/next
 * simetris di bawah track (bukan menumpuk kartu).
 */
function AboutStandards() {
  const viewportRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const drag = useRef<{ startX: number; startScroll: number; moved: boolean } | null>(null)

  const readPosition = () => {
    const box = viewportRef.current
    if (!box) return
    const panels = [...box.querySelectorAll<HTMLElement>('.about-panel')]
    if (!panels.length) return
    const center = box.scrollLeft + box.clientWidth / 2
    let best = 0
    let bestDist = Infinity
    panels.forEach((panel, i) => {
      const dist = Math.abs(panel.offsetLeft + panel.offsetWidth / 2 - center)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })
    setActive(best)
  }

  useEffect(() => {
    const box = viewportRef.current
    if (!box) return
    readPosition()
    box.addEventListener('scroll', readPosition, { passive: true })
    window.addEventListener('resize', readPosition)
    return () => {
      box.removeEventListener('scroll', readPosition)
      window.removeEventListener('resize', readPosition)
    }
  }, [])

  const goTo = (index: number) => {
    const box = viewportRef.current
    if (!box) return
    const clamped = Math.max(0, Math.min(STANDARDS.length - 1, index))
    const panel = box.querySelectorAll<HTMLElement>('.about-panel')[clamped]
    if (!panel) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    box.scrollTo({
      left: panel.offsetLeft - (box.clientWidth - panel.offsetWidth) / 2,
      behavior: reduce ? 'auto' : 'smooth',
    })
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const box = viewportRef.current
    if (!box || e.pointerType === 'touch') return
    drag.current = { startX: e.clientX, startScroll: box.scrollLeft, moved: false }
    box.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const box = viewportRef.current
    if (!box || !drag.current) return
    const dx = e.clientX - drag.current.startX
    if (Math.abs(dx) > 4) drag.current.moved = true
    box.scrollLeft = drag.current.startScroll - dx
  }
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const box = viewportRef.current
    if (!box || !drag.current) return
    if (box.hasPointerCapture(e.pointerId)) box.releasePointerCapture(e.pointerId)
    const moved = drag.current.moved
    drag.current = null
    if (moved) goTo(active)
  }

  return (
    <div className="about-track-wrap" style={{ marginTop: 'var(--s-10)' }}>
      <div className="about-standards-head">
        <h3 style={{ margin: 0 }}>Standar yang kami pegang</h3>
      </div>

      <div
        ref={viewportRef}
        className="about-viewport"
        role="group"
        aria-roledescription="carousel"
        aria-label="Standar kerja SapaHukum"
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {STANDARDS.map((s, i) => {
          const Icon = s.Icon
          return (
            <article
              key={s.id}
              className="about-panel"
              aria-roledescription="slide"
              aria-label={`${i + 1} dari ${STANDARDS.length}: ${s.title}`}
            >
              <span className="about-panel-icon" aria-hidden="true">
                <Icon size={20} />
              </span>
              <span className="about-panel-tag">{s.tag}</span>
              <h4>{s.title}</h4>
              <p>{s.desc}</p>
              <p className="about-panel-detail">{s.detail}</p>
            </article>
          )
        })}
      </div>

      <div className="about-controls">
        <div className="about-dots" role="tablist" aria-label="Pilih standar">
          {STANDARDS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={s.title}
              className={`about-dot${i === active ? ' is-active' : ''}`}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function TeamSection() {
  return (
    <>
      <div className="team-head">
        <div>
          <span className="eyebrow">Tim Kami</span>
          <h2 id="tim-title" className="section-title" style={{ marginTop: 'var(--s-2)' }}>
            Advokat &amp; tim pendukung
          </h2>
          <p className="text-soft" style={{ marginTop: 'var(--s-2)' }}>
            Penugasan advokat dilakukan admin sesuai kebutuhan dan kapasitas tim.
          </p>
        </div>
        <span className="team-count">
          <Users size={16} aria-hidden="true" /> {advocates.length} advokat · 2 staf pendukung
        </span>
      </div>

      <StaggerGrid className="team-grid">
        {advocates.map((adv) => (
          <StaggerItem key={adv.id}>
            <TeamCard advocateId={adv.id} />
          </StaggerItem>
        ))}
      </StaggerGrid>
    </>
  )
}

export default function Home() {
  const { clientSignedIn } = useSession()

  return (
    <>
      <Seo {...HOME_SEO} />
      <Hero />

      {/* ===================== MARQUEE PEMBUKA =========================== */}
      <Marquee
        className="marquee-top"
        speed={38}
        items={marqueeMessages.map((msg) => (
          <span key={msg} className="marquee-msg">
            <span className="marquee-dot" aria-hidden="true" /> {msg}
          </span>
        ))}
      />

      {/* ===================== TENTANG SAPAHUKUM (id=tim) ==================== */}
      <section id="tim" className="section section-alt about-section" aria-labelledby="tim-title">
        <div className="container">
          <RevealSection>
            <span className="eyebrow">Tentang SapaHukum</span>
            <h2 id="tim-title" className="section-title" style={{ marginTop: 'var(--s-3)' }}>
              Kantor hukum yang bekerja dengan alur jelas dan terukur.
            </h2>
            <p className="">
              SapaHukum adalah platform digital yang mengelola layanan kantor hukum sekaligus
              mengadukan advokat mitra. Dibangun untuk transparansi dan kemudahan klien.
            </p>
          </RevealSection>

          <AboutStandards />
        </div>

        <TeamSection />
      </section>

      {/* ======================= LIVE MATTER MONITOR ====================== */}
      <Suspense fallback={null}>
        <Monitor />
      </Suspense>

      {/* ==================== GALERI (section, bukan route) ================ */}
      <section className="section" aria-labelledby="galeri-title">
        <div className="container">
          <RevealSection>
            <div className="section-head-row">
              <div>
                <div className="eyebrow-block">
                  <span className="eyebrow">Galeri</span>
                </div>
                <h2 id="galeri-title" className="section-title" style={{ marginTop: 'var(--s-2)' }}>
                  <SplitText text="Ruang kerja yang bisa Anda kenali" />
                </h2>
                <p>
                  Suasana kantor, ruang konsultasi, dan dokumen yang biasa Anda temui saat proses
                  berjalan. Gambar bersifat ilustrasi.
                </p>
              </div>
            </div>
          </RevealSection>
          <AccordionGallery items={galleryItems} defaultIndex={1} className="home-gallery" />
        </div>
      </section>

      {/* ========================== ARTIKEL ============================== */}
      <section className="section" aria-labelledby="insight-title">
        <div className="container">
          <RevealSection>
            <div className="section-head-row">
              <div>
                <span className="eyebrow">Artikel</span>
                <h2 id="insight-title" className="section-title" style={{ marginTop: 'var(--s-2)' }}>
                  <SplitText text="Bacaan singkat sebelum berkonsultasi" />
                </h2>
                <p>Artikel edukasi umum, bukan nasihat hukum atas situasi tertentu.</p>
              </div>
              <Link className="btn btn-secondary btn-sm" to="/artikel">
                Semua artikel <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </RevealSection>
          <ArticleBento />
        </div>
      </section>

      {/* ============================ CTA AKHIR ============================ */}
      <section className="section-tight">
        <div className="container">
          <RevealSection>
            <Tilt3DCard className="cta-banner-wrap" max={6}>
              <div className="cta-banner">
                <div>
                  <h2>
                    <SplitText text="Belum yakin harus mulai dari mana?" />
                  </h2>
                  <p>
                    Ceritakan situasi secara umum. Kami menjelaskan pilihan langkah tanpa menilai
                    siapa benar atau salah. Konsultasi awal bukan jaminan penerimaan perkara.
                  </p>
                </div>
                <div className="cta-banner-actions">
                  <Magnetic>
                    <Link className="btn btn-cta btn-lg" to="/konsultasi">
                      Ajukan Konsultasi <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                  </Magnetic>
                  <Link className="btn btn-secondary btn-lg" to={clientSignedIn ? '/profil' : '/masuk'}>
                    {clientSignedIn ? 'Buka Portal Klien' : 'Masuk Portal Klien'}
                  </Link>
                </div>
              </div>
            </Tilt3DCard>
          </RevealSection>
        </div>
      </section>
    </>
  )
}
