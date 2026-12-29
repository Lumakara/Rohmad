import { useMemo, useState, useEffect } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ChevronDown, ChevronLeft, ChevronRight, Compass, FileSearch, MessageCircle } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { DecryptedText, SplitText } from '../../components/Bits'
import { RevealSection, StaggerGrid, StaggerItem } from '../../components/MotionPrimitives'
import { PublicHero } from '../../components/PublicHero'
import { SeoFallback } from '../../components/Seo'
import { HoverMagnetText, Tilt3DCard } from '../../components/Ultra'
import { useHorizontalSwipe } from '../../lib/ultraHooks'
import { serviceCategories, services } from '../../data/services'
import { advocates } from '../../data/team'
import { categoryById } from '../../data/services'
import { categoryIcon } from '../../lib/triage'

type CategoryId = 'hukum' | 'perdata' | 'pidana' | 'bisnis' | 'properti' | 'administrasi'

const CATEGORY_ORDER: CategoryId[] = [
  'hukum', 'perdata', 'pidana', 'bisnis', 'properti', 'administrasi',
]

/**
 * Foto latar kartu kategori. Aset utama dari public/media lokal; bila gagal
 * dimuat, jatuh ke foto stok Unsplash yang relevan (lisensi bebas pakai).
 * Semua foto hanya latar dekoratif di balik teks.
 */
const CATEGORY_PHOTO: Record<CategoryId, { src: string; fallback: string }> = {
  hukum: {
    src: '/media/galeri-lobi-kantor.jpg',
    fallback: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=900&q=70',
  },
  perdata: {
    src: '/media/galeri-dokumen-notaris.jpg',
    fallback: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=900&q=70',
  },
  pidana: {
    src: '/media/galeri-ruang-sidang.jpg',
    fallback: 'https://images.unsplash.com/photo-1589578527966-fdac0f44566c?auto=format&fit=crop&w=900&q=70',
  },
  bisnis: {
    src: '/media/galeri-ruang-kerja.jpg',
    fallback: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=70',
  },
  properti: {
    src: '/media/galeri-gedung-kantor.jpg',
    fallback: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=900&q=70',
  },
  administrasi: {
    src: '/media/galeri-arsip-hukum.jpg',
    fallback: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=70',
  },
}

const WORK_STEPS = [
  {
    title: 'Konsultasi awal',
    summary: 'Ceritakan situasi secara umum. Kami memetakan pilihan langkah dan menjelaskan tahapannya tanpa menilai siapa benar atau salah.',
    estimate: '30–60 menit',
    Icon: MessageCircle,
  },
  {
    title: 'Review berkas',
    summary: 'Dokumen yang Anda siapkan ditinjau untuk memetakan opsi hukum yang tersedia. Tidak ada biaya tersembunyi pada tahap ini.',
    estimate: '1–3 hari kerja',
    Icon: FileSearch,
  },
  {
    title: 'Strategi',
    summary: 'Kami menyusun rencana penanganan: langkah awal, dokumentasi yang diperlukan, dan estimasi waktu penyelesaian.',
    estimate: '3–7 hari kerja',
    Icon: Compass,
  },
  {
    title: 'Proses & pelaporan progres',
    summary: 'Pendampingan berjalan sesuai jadwal. Setiap perkembangan yang telah disetujui tampil di Portal Klien.',
    estimate: 'Bervariasi per perkara',
    Icon: Activity,
  },
]

interface FaqSub {
  q: string
  a: string
}

interface FaqEntry {
  q: string
  a: string
  subs: FaqSub[]
}

/* 10 pertanyaan umum; sub-pertanyaan menjawab detail tanpa mengulang isi utama. */
const FAQ: FaqEntry[] = [
  {
    q: 'Apakah konsultasi awal gratis?',
    a: 'Ya. Konsultasi awal untuk memahami pilihan hukum tidak berbiaya. Biaya penanganan baru ditentukan setelah konsultasi.',
    subs: [
      { q: 'Berapa lama konsultasi awal?', a: 'Sekitar 30–60 menit, daring atau di kantor.' },
      { q: 'Apa hasilnya?', a: 'Peta pilihan langkah dan daftar dokumen awal yang perlu disiapkan.' },
    ],
  },
  {
    q: 'Bagaimana estimasi biaya penanganan?',
    a: 'Kami hanya menampilkan “Harga mulai dari”. Biaya akhir ditetapkan admin setelah menilai kompleksitas dan cakupan layanan.',
    subs: [
      { q: 'Kenapa bukan harga final?', a: 'Kompleksitas tiap perkara berbeda; nominal contoh bukan komitmen.' },
      { q: 'Kapan biaya final keluar?', a: 'Setelah konsultasi dan penilaian berkas oleh tim hukum.' },
    ],
  },
  {
    q: 'Apakah data saya aman?',
    a: 'Data perkara hanya terlihat oleh tim hukum yang menangani dan klien yang berhak. Catatan internal tidak pernah tampil ke publik.',
    subs: [
      { q: 'Siapa yang bisa melihat data saya?', a: 'Anda, tim hukum yang ditugaskan, dan admin berwenang.' },
      { q: 'Apakah data sampel palsu?', a: 'Ya, seluruh data contoh memakai referensi DEMO- dan domain .invalid.' },
    ],
  },
  {
    q: 'Di wilayah mana layanan tersedia?',
    a: 'Cakupan wilayah mengikuti ketersediaan advokat mitra. Admin mengonfirmasi ketersediaan setelah konsultasi awal.',
    subs: [
      { q: 'Bisa daring?', a: 'Bisa. Konsultasi daring tersedia bila jadwal advokat memungkinkan.' },
      { q: 'Bagaimana untuk luar kota?', a: 'Konfirmasi ke admin; sebagian layanan dapat ditangani daring.' },
    ],
  },
  {
    q: 'Bagaimana cara memantau progres perkara?',
    a: 'Masuk Portal Klien (Profil) untuk riwayat lengkap perkara, dokumen, dan jadwal Anda.',
    subs: [
      { q: 'Di mana kode pelanggan saya?', a: 'Pada ringkasan layanan atau pesan konfirmasi dari kantor.' },
      { q: 'Seberapa sering diperbarui?', a: 'Setiap ada perkembangan yang disetujui untuk klien.' },
    ],
  },
  {
    q: 'Dokumen apa yang perlu disiapkan?',
    a: 'Umumnya identitas, dokumen terkait perkara, dan kronologi singkat. Daftar awal tampil di kartu kategori.',
    subs: [
      { q: 'Bisa menyusul?', a: 'Bisa; tim akan memberi tahu dokumen yang masih kurang.' },
      { q: 'Perlu asli?', a: 'Salinan dulu; asli diminta bila diperlukan saat proses.' },
    ],
  },
  {
    q: 'Apakah saya harus datang ke kantor?',
    a: 'Tidak wajib. Banyak tahap berjalan daring; kunjungan kantor dilakukan dengan perjanjian.',
    subs: [
      { q: 'Kapan harus datang?', a: 'Saat verifikasi dokumen asli atau pendampingan tertentu.' },
      { q: 'Perlu janji?', a: 'Ya, agar tim yang tepat tersedia saat Anda datang.' },
    ],
  },
  {
    q: 'Apakah Rohmad menjamin hasil perkara?',
    a: 'Tidak. Kami tidak menjamin hasil. Yang kami jaga adalah proses, transparansi, dan pendampingan yang jelas.',
    subs: [
      { q: 'Lalu apa yang dijamin?', a: 'Alur yang terdokumentasi dan progres yang bisa Anda pantau.' },
      { q: 'Apakah ini nasihat hukum?', a: 'Informasi umum saja; konsultasi profesional tetap diperlukan.' },
    ],
  },
  {
    q: 'Bagaimana catatan internal tim diperlakukan?',
    a: 'Catatan internal hanya untuk tim hukum. Klien melihat ringkasan progres yang sudah disetujui.',
    subs: [
      { q: 'Apakah klien bisa melihat semuanya?', a: 'Hanya catatan yang berstatus disetujui untuk klien.' },
      { q: 'Kenapa dipisah?', a: 'Agar strategi internal tetap rahasia sekaligus progres tetap transparan.' },
    ],
  },
  {
    q: 'Bagaimana memulai konsultasi?',
    a: 'Pilih layanan yang mendekati situasi Anda, lalu ajukan konsultasi. Tim akan menghubungi untuk jadwal.',
    subs: [
      { q: 'Perlu akun?', a: 'Konsultasi awal bisa tanpa akun; portal butuh akun.' },
      { q: 'Berapa lama respon?', a: 'Biasanya dalam 1×24 jam pada hari kerja.' },
    ],
  },
]

/* ------------------------------ Kartu FAQ -------------------------------- */

function FaqItem({
  item,
  index,
  open,
  onToggle,
}: {
  item: FaqEntry
  index: number
  open: boolean
  onToggle: () => void
}) {
  const [subOpen, setSubOpen] = useState<number | null>(null)

  return (
    <motion.div
      className={`faq-item card${open ? ' is-open' : ''}`}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.3) }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const el = e.currentTarget
        const r = el.getBoundingClientRect()
        el.style.setProperty('--faq-x', `${((e.clientX - r.left) / r.width) * 100}%`)
        el.style.setProperty('--faq-y', `${((e.clientY - r.top) / r.height) * 100}%`)
      }}
    >
      <button
        type="button"
        className="faq-btn"
        aria-expanded={open}
        aria-controls={`faq-panel-${index}`}
        onClick={onToggle}
      >
        <span className="faq-q">
          <HoverMagnetText text={item.q} strength={3} />
        </span>
        <motion.span
          className="faq-toggle"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.25 }}
          aria-hidden="true"
        >
          <ChevronDown size={16} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={`faq-panel-${index}`}
            className="faq-a"
            key="a"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.6, 0.25, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div className="faq-a-inner">
              <p className="faq-a-main">
                <DecryptedText text={item.a} speed={18} />
              </p>
              <ul className="faq-subs">
                {item.subs.map((sub, i) => (
                  <li key={sub.q} className="faq-sub">
                    <button
                      type="button"
                      className="faq-sub-btn"
                      aria-expanded={subOpen === i}
                      onClick={() => setSubOpen((v) => (v === i ? null : i))}
                    >
                      {sub.q}
                      <ChevronDown size={13} aria-hidden="true" className={subOpen === i ? 'is-rot' : ''} />
                    </button>
                    <AnimatePresence initial={false}>
                      {subOpen === i ? (
                        <motion.p
                          className="faq-sub-a"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          style={{ overflow: 'hidden' }}
                        >
                          {sub.a}
                        </motion.p>
                      ) : null}
                    </AnimatePresence>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  )
}

/* ------------------------------ Halaman ---------------------------------- */

export default function About() {
  const [activeCategory, setActiveCategory] = useState<CategoryId | null>(null)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const update = () => {
      document.querySelectorAll<HTMLElement>('.about-cinema .cinema-layer').forEach((el) => {
        const rect = el.closest('.about-cinema')?.getBoundingClientRect()
        if (!rect) return
        const y = Math.max(-40, Math.min(40, -rect.top * 0.06))
        el.style.setProperty('--cinema-y', `${y.toFixed(1)}px`)
      })
    }
    window.addEventListener('scroll', update, { passive: true })
    update()
    return () => window.removeEventListener('scroll', update)
  }, [])

  const activeServiceCount = useMemo(() => {
    if (!activeCategory) return services.length
    return services.filter((s) => s.categoryId === activeCategory).length
  }, [activeCategory])

  const availableAdvocates = advocates.filter((a) => a.availability === 'tersedia')
  const {
    ref: tabsRef,
    edge: tabsEdge,
    thumb: tabsThumb,
    nudge: tabsNudge,
    dragProps: tabsDrag,
  } = useHorizontalSwipe<HTMLDivElement>()

  return (
    <>
      <SeoFallback title="Tentang Rohmad — Kantor Hukum" />
      <PublicHero
        eyebrow="Tentang Rohmad"
        bg="/media/b-h3.webp"
        title="Kantor hukum yang bekerja dengan alur jelas dan terukur."
        lead="Rohmad adalah platform digital yang mengelola layanan kantor hukum sekaligus mengadukan advokat mitra. Dibangun untuk transparansi dan kemudahan klien."
        actions={[
          { label: 'Mulai Konsultasi', to: '/konsultasi' },
          { label: 'Lihat Layanan', to: '/layanan', variant: 'ghost', arrow: false },
        ]}
      />

      {/* ---------------------- Ringkasan & Pendekatan ---------------------- */}
      <section className="section split">
        <div className="container">
          <div>
            <span className="eyebrow">Pendekatan kerja kami</span>
            <h2 id="pendekatan-title" className="section-title">
              <SplitText text="Transparan, terukur, dijaga kerahasiaannya." />
            </h2>
            <p className="text-soft" style={{ marginTop: 'var(--s-4)' }}>
              Kami tidak menjamin hasil perkara. Kami menjelaskan pilihan hukum secara umum,
              memantau progres, dan menjaga kerahasiaan sesuai standar yang telah disetujui.
            </p>
            <h3 style={{ marginTop: 'var(--s-10)', marginBottom: 'var(--s-4)' }}>
              Standar yang kami pegang
            </h3>
            <ul className="prose standard-list" style={{ listStyle: 'none', padding: 0 }}>
              <li>
                <span aria-hidden="true">&#10004;</span>
                <span>Keterbatasan cakupan layanan dikonfirmasi admin sebelum dipublikasikan.</span>
              </li>
              <li>
                <span aria-hidden="true">&#10004;</span>
                <span>Catatan internal tim hukum tidak tampil di halaman klien atau publik.</span>
              </li>
              <li>
                <span aria-hidden="true">&#10004;</span>
                <span>Biaya tidak ditampilkan sebagai harga final; konsultasi profesional diperlukan.</span>
              </li>
              <li>
                <span aria-hidden="true">&#10004;</span>
                <span>Ketersediaan advokat dan wilayah layanan selalu dikonfirmasi admin.</span>
              </li>
            </ul>
          </div>
          <div className="card card-pad">
            <h3>Ringkasan kantor</h3>
            <StaggerGrid className="stat-row">
              {[
                { label: 'Kategori layanan', value: serviceCategories.length },
                { label: 'Layanan tersedia', value: services.length },
                { label: 'Advokat & mitra', value: advocates.length },
                { label: 'Tersedia saat ini', value: availableAdvocates.length },
              ].map((item) => (
                <StaggerItem key={item.label}>
                  <div className="stat-card">
                    <span className="stat-value">{item.value}</span>
                    <span className="stat-label">{item.label}</span>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGrid>
            <div className="card-foot" style={{ marginTop: 'var(--s-6)' }}>
              <Link className="btn btn-primary" to="/layanan">
                Lihat Katalog Layanan
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------- Matriks Kategori Layanan ---------------------- */}
      <section className="section section-alt about-cinema" aria-labelledby="layanan-title">
        <div className="container">
          <div className="cinema-layer">
          <RevealSection>
            <div className="section-head">
              <div>
                <span className="eyebrow">Bidang praktik</span>
                <h2 id="layanan-title" className="section-title">
                  <SplitText text="Pilih bidang yang relevan dengan situasi Anda." />
                </h2>
                <p className="text-soft" style={{ marginTop: 'var(--s-4)' }}>
                  Ketersediaan setiap layanan dikonfirmasi admin. Pilih kategori untuk melihat
                  fokus dan dokumen awal yang umumnya disiapkan.
                </p>
              </div>
            </div>

            {/* Tabs bisa di-swipe + bar scroll agar jelas masih ada isi di samping. */}
            <div className="swipe-wrap">
              <button
                type="button"
                className="swipe-arrow"
                aria-label="Geser kategori ke kiri"
                disabled={tabsEdge.atStart}
                onClick={() => tabsNudge(-1)}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <div
                className="category-tabs swipe-track"
                role="tablist"
                aria-label="Kategori layanan"
                ref={tabsRef}
                {...tabsDrag}
              >
                {CATEGORY_ORDER.map((id) => {
                  const cat = categoryById(id)
                  const pressed = activeCategory === id
                  const Icon = categoryIcon[id] ?? categoryIcon.hukum
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-pressed={pressed}
                      aria-controls={`layanan-${id}`}
                      className={`chip ${pressed ? 'is-active' : ''}`}
                      onClick={() => setActiveCategory(id)}
                    >
                      <Icon size={13} aria-hidden="true" />
                      {cat?.name}
                      <span className="chip-count">
                        {pressed ? activeServiceCount : services.filter((s) => s.categoryId === id).length}
                      </span>
                    </button>
                  )
                })}
                <button
                  type="button"
                  role="tab"
                  aria-pressed={!activeCategory}
                  aria-controls="layanan-semua"
                  className={`chip ${!activeCategory ? 'is-active' : ''}`}
                  onClick={() => setActiveCategory(null)}
                >
                  Semua
                  <span className="chip-count">{services.length}</span>
                </button>
              </div>
              <button
                type="button"
                className="swipe-arrow"
                aria-label="Geser kategori ke kanan"
                disabled={tabsEdge.atEnd}
                onClick={() => tabsNudge(1)}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
              <div
                className="swipe-scrollbar"
                aria-hidden="true"
                onPointerDown={(e) => {
                  const bar = e.currentTarget
                  const el = tabsRef.current
                  if (!el) return
                  const move = (clientX: number) => {
                    const rect = bar.getBoundingClientRect()
                    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
                    el.scrollLeft = ratio * (el.scrollWidth - el.clientWidth)
                  }
                  move(e.clientX)
                  const track = (ev: PointerEvent) => move(ev.clientX)
                  const stop = () => {
                    window.removeEventListener('pointermove', track)
                    window.removeEventListener('pointerup', stop)
                  }
                  window.addEventListener('pointermove', track)
                  window.addEventListener('pointerup', stop)
                }}
              >
                <span
                  className="swipe-scrollbar-thumb"
                  style={{ width: `${tabsThumb.width}%`, left: `${tabsThumb.left}%` }}
                />
              </div>
            </div>

            <div className="category-grid">
              {CATEGORY_ORDER.map((id) => {
                const cat = categoryById(id)
                const shown = !activeCategory || activeCategory === id
                if (!cat || !shown) return null
                const items = services.filter((s) => s.categoryId === id)
                const CatIcon = categoryIcon[id] ?? categoryIcon.hukum
                const photo = CATEGORY_PHOTO[id]
                return (
                  <Tilt3DCard key={id} className="category-tilt" max={7}>
                    <article
                      id={`layanan-${id}`}
                      className="card card-pad category-card"
                      role="tabpanel"
                      aria-labelledby={`tab-${id}`}
                      tabIndex={0}
                      style={{ '--cat-photo': `url(${photo.src})`, '--cat-photo-fallback': `url(${photo.fallback})` } as CSSProperties}
                    >
                      <span className="category-photo" aria-hidden="true" />
                      <div className="category-card-head">
                        <h3>
                          <CatIcon size={17} aria-hidden="true" /> {cat.name}
                        </h3>
                        <span className="badge badge-info">{items.length} layanan</span>
                      </div>
                      <p className="text-soft" style={{ marginTop: 'var(--s-3)' }}>
                        {cat.summary}
                      </p>
                      <h4 style={{ marginTop: 'var(--s-6)', marginBottom: 'var(--s-3)' }}>
                        Dokumen awal yang umumnya disiapkan
                      </h4>
                      <ul className="prose" style={{ listStyle: 'none', padding: 0, marginTop: 'var(--s-3)' }}>
                        {items.flatMap((s) => s.preparation).slice(0, 5).map((doc) => (
                          <li key={doc} style={{ marginTop: 'var(--s-2)', fontSize: 'var(--text-sm)', color: 'var(--ink-soft)' }}>
                            &#8226; {doc}
                          </li>
                        ))}
                      </ul>
                    </article>
                  </Tilt3DCard>
                )
              })}
            </div>
          </RevealSection>
          </div>
        </div>
      </section>

      {/* ---------------------- Tahapan Kerja & SLA ---------------------- */}
      <section className="section about-cinema" aria-labelledby="sla-title">
        <div className="container">
          <div className="cinema-layer">
          <RevealSection>
            <div className="section-head">
              <div>
                <span className="eyebrow">Tahapan & SLA</span>
                <h2 id="sla-title" className="section-title">
                  <SplitText text="Dari konsultasi awal hingga pelaporan progres." />
                </h2>
                <p className="text-soft" style={{ marginTop: 'var(--s-4)' }}>
                  Setiap tahapan memiliki estimasi waktu yang jelas. Estimasi adalah data contoh,
                  bukan jaminan waktu penyelesaian nyata.
                </p>
              </div>
            </div>

            <div className="stepper">
              {WORK_STEPS.map((step, i) => (
                <div key={step.title} className="stepper-step">
                  <span className="stepper-num">{i + 1}</span>
                  <div className="stepper-bar"><span /></div>
                </div>
              ))}
            </div>

            <StaggerGrid className="workflow-steps">
              {WORK_STEPS.map((step, i) => {
                const StepIcon = step.Icon
                return (
                  <StaggerItem key={step.title}>
                    <Tilt3DCard className="workflow-tilt" max={5}>
                      <div className="workflow-step">
                        <span className="workflow-index">{i + 1}</span>
                        <div className="workflow-icon" aria-hidden="true">
                          <StepIcon size={16} />
                        </div>
                        <h3>
                          <HoverMagnetText text={step.title} strength={2} />
                        </h3>
                        <p>{step.summary}</p>
                        <span className="text-muted mono" style={{ marginTop: 'var(--s-3)', display: 'block' }}>
                          Estimasi: {step.estimate}
                        </span>
                      </div>
                    </Tilt3DCard>
                  </StaggerItem>
                )
              })}
            </StaggerGrid>
          </RevealSection>
          </div>
        </div>
      </section>

      {/* --------------------------- FAQ Accordion -------------------------- */}
      <section className="section section-alt about-cinema faq-section" aria-labelledby="faq-title">
        <div className="container">
          <div className="cinema-layer">
          <RevealSection>
            <div className="section-head">
              <div>
                <span className="eyebrow">Pertanyaan umum</span>
                <h2 id="faq-title" className="section-title">
                  <SplitText text="Hal yang sering Anda tanyakan." />
                </h2>
                <p className="text-soft" style={{ marginTop: 'var(--s-4)' }}>
                  Satu pertanyaan terbuka pada satu waktu. Buka sub-pertanyaan untuk detail singkat.
                </p>
              </div>
            </div>
            <div className="faq-list" style={{ marginTop: 'var(--s-8)' }}>
              {FAQ.map((item, i) => (
                <FaqItem
                  key={item.q}
                  item={item}
                  index={i}
                  open={openFaq === i}
                  onToggle={() => setOpenFaq((v) => (v === i ? null : i))}
                />
              ))}
            </div>
          </RevealSection>
          </div>
        </div>
      </section>

      {/* ----------------------------- CTA ----------------------------- */}
      <section className="section-tight cta-final" style={{ background: 'var(--surface)', borderBlock: '1px solid var(--border)' }}>
        <div className="container">
          <div className="split" style={{ marginBottom: 0 }}>
            <div>
              <span className="eyebrow">Siap memulai?</span>
              <h2 style={{ marginTop: 'var(--s-4)' }}>
                <HoverMagnetText text="Mulai dari layanan yang sesuai." strength={3} />
              </h2>
              <p className="text-soft" style={{ marginTop: 'var(--s-4)' }}>
                Konsultasi awal bukan jaminan penerimaan perkara. Semua data di sini adalah data contoh.
              </p>
            </div>
            <div className="cta-actions" style={{ display: 'flex', gap: 'var(--s-3)', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <Link className="btn btn-primary btn-lg" to="/layanan">
                Lihat Semua Layanan
              </Link>
              <Link className="btn btn-secondary btn-lg" to="/profil">
                Portal Klien
              </Link>
              <Link className="btn btn-ghost btn-lg" to="/kontak">
                Hubungi Kami
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
