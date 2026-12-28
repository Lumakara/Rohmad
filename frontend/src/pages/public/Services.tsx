import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  ListFilter,
  Search,
  Wallet,
  X,
} from 'lucide-react'
import { EmptyState } from '../../components/ui'
import { Seo } from '../../components/Seo'
import ServiceCard from '../../components/ServiceCard'
import { PublicHero } from '../../components/PublicHero'
import { PillTabs } from '../../components/MotionPrimitives'
import { categoryById, serviceCategories } from '../../data/services'
import { useServices } from '../../lib/catalog'
import { servicePhoto, servicePhotoFallback } from '../../data/media'
import { searchServices, searchSuggestions } from '../../lib/search'
import { estimateDuration } from '../../lib/services'
import { formatIdr, t } from '../../lib/i18n'
import { play } from '../../lib/sound'
import type { Service } from '../../data/types'

/** 7 kategori seragam di seluruh aplikasi: id internal + label tampilan. */
const CATALOG_FILTERS: { id: string | null; label: string }[] = [
  { id: null, label: 'Semua' },
  ...serviceCategories.map((c) => ({ id: c.id as string | null, label: c.name.split(' ')[0] })),
]

type SortId = 'relevan' | 'populer' | 'tercepat'

const SORT_OPTIONS: { id: SortId; label: string; hint: string }[] = [
  { id: 'relevan', label: 'Paling Relevan', hint: 'Sesuai kata kunci pencarian Anda' },
  { id: 'populer', label: 'Paling Populer', hint: 'Layanan yang paling sering dibuka' },
  { id: 'tercepat', label: 'Estimasi Tercepat', hint: 'Durasi pengerjaan paling singkat' },
]

function FeaturedRail({
  services,
  onPreview,
}: {
  services: Service[]
  onPreview: (s: Service) => void
}) {
  const railRef = useRef<HTMLDivElement>(null)
  const featured = useMemo(() => services.filter((s) => s.popular).slice(0, 5), [services])

  const scrollBy = (dir: 1 | -1) => {
    const rail = railRef.current
    if (!rail) return
    rail.scrollBy({ left: dir * Math.min(rail.clientWidth * 0.8, 420), behavior: 'smooth' })
    play('swap')
  }

  return (
    <div className="featured-rail-wrap">
      <div className="featured-rail-head">
        <span className="featured-rail-label">Layanan unggulan</span>
        <div className="featured-rail-nav">
          <button type="button" className="btn-icon" aria-label="Geser ke kiri" onClick={() => scrollBy(-1)}>
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button type="button" className="btn-icon" aria-label="Geser ke kanan" onClick={() => scrollBy(1)}>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="featured-rail" ref={railRef}>
        {featured.map((service) => {
          const photo = servicePhoto[service.slug] ?? servicePhotoFallback
          return (
            <button
              key={service.slug}
              type="button"
              className="featured-tile"
              onClick={() => onPreview(service)}
            >
              <span className="featured-thumb">
                <img src={photo} alt="" loading="lazy" decoding="async" />
              </span>
              <span className="featured-body">
                <span className="featured-cat">{categoryById(service.categoryId)?.name}</span>
                <span className="featured-title">{service.title}</span>
                <span className="featured-price">
                  {t.common.priceFrom}{' '}
                  <strong>{service.priceFrom ? formatIdr(service.priceFrom) : 'konsultasi'}</strong>
                </span>
              </span>
              <span className="featured-go" aria-hidden="true">
                <Eye size={14} />
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Drawer pratinjau cepat: ringkasan layanan tanpa pindah halaman. */
function QuickView({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!service) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    play('open')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [service, onClose])

  return (
    <AnimatePresence>
      {service ? (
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
            aria-labelledby="qv-title"
            initial={reduce ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reduce ? undefined : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="qv-media">
              <img src={servicePhoto[service.slug] ?? servicePhotoFallback} alt="" />
              <button type="button" className="qv-close" aria-label="Tutup pratinjau" onClick={onClose}>
                <X size={16} aria-hidden="true" />
              </button>
              <span className="qv-cat">{categoryById(service.categoryId)?.name}</span>
            </div>

            <div className="qv-body">
              <h2 id="qv-title">{service.title}</h2>
              <p className="qv-tagline">{service.tagline}</p>

              <div className="qv-facts">
                <span>
                  <CalendarClock size={14} aria-hidden="true" /> {estimateDuration(service)}
                </span>
                <span>
                  <Wallet size={14} aria-hidden="true" /> {t.common.priceFrom}{' '}
                  <strong>{service.priceFrom ? formatIdr(service.priceFrom) : 'konsultasi'}</strong>
                </span>
              </div>

              <h3 className="qv-h3">Situasi yang sering muncul</h3>
              <ul className="qv-list">
                {service.commonSituations.slice(0, 4).map((item) => (
                  <li key={item}>
                    <CheckCircle2 size={14} aria-hidden="true" /> {item}
                  </li>
                ))}
              </ul>

              <h3 className="qv-h3">
                <FileText size={14} aria-hidden="true" /> Dokumen awal
              </h3>
              <div className="qv-chips">
                {service.preparation.slice(0, 5).map((doc) => (
                  <span key={doc}>{doc}</span>
                ))}
              </div>

              <p className="qv-note">
                Nominal di atas adalah harga mulai dari, bukan harga final. Biaya akhir ditentukan
                setelah konsultasi dan penilaian kompleksitas.
              </p>

              <div className="qv-actions">
                <Link
                  className="btn btn-cta btn-block"
                  to={`/konsultasi?layanan=${service.slug}`}
                  onClick={onClose}
                >
                  Konsultasi ini <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  )
}

/** Modal panel urutan katalog. */
function SortModal({
  open,
  value,
  onPick,
  onClose,
}: {
  open: boolean
  value: SortId
  onPick: (id: SortId) => void
  onClose: () => void
}) {
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    play('open')
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open ? (
        <div className="sort-modal-root">
          <motion.div
            className="qv-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            className="sort-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sort-modal-title"
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.2, 0.6, 0.25, 1] }}
          >
            <div className="sort-modal-head">
              <h2 id="sort-modal-title">Urutkan</h2>
              <button type="button" className="btn-icon" aria-label="Tutup" onClick={onClose}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <ul className="sort-modal-list">
              {SORT_OPTIONS.map((option) => (
                <li key={option.id}>
                  <button
                    type="button"
                    className={`sort-option${value === option.id ? ' is-active' : ''}`}
                    aria-pressed={value === option.id}
                    onClick={() => {
                      onPick(option.id)
                      play('tab')
                      onClose()
                    }}
                  >
                    <span className="sort-option-label">{option.label}</span>
                    <span className="sort-option-hint">{option.hint}</span>
                    {value === option.id ? (
                      <CheckCircle2 size={16} aria-hidden="true" className="sort-option-check" />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  )
}


export default function Services() {
  const { data: services, loading } = useServices()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const activeCategory = params.get('kategori')
  const [searchInput, setSearchInput] = useState(query)
  const [suggestOpen, setSuggestOpen] = useState(false)
  /* Pencarian cerdas: input terisi atau saran terbuka. */
  const searchActive = suggestOpen || searchInput.trim().length > 0
  const [sort, setSort] = useState<SortId>('relevan')
  const [sortOpen, setSortOpen] = useState(false)
  const [preview, setPreview] = useState<Service | null>(null)

  const results = useMemo(() => {
    const found = [...searchServices(query, activeCategory, services)]
    if (sort === 'populer') return found.sort((a, b) => Number(b.popular ?? false) - Number(a.popular ?? false))
    if (sort === 'tercepat') {
      const rank: Record<string, number> = {
        administrasi: 0,
        bisnis: 1,
        pidana: 2,
        hukum: 3,
        properti: 4,
        perdata: 5,
      }
      return found.sort((a, b) => (rank[a.categoryId] ?? 9) - (rank[b.categoryId] ?? 9))
    }
    return found
  }, [query, activeCategory, sort, services])

  const countByCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const service of services) {
      map.set(service.categoryId, (map.get(service.categoryId) ?? 0) + 1)
    }
    return map
  }, [services])

  const setCategory = (id: string | null) => {
    const next = new URLSearchParams(params)
    if (id) next.set('kategori', id)
    else next.delete('kategori')
    setParams(next, { replace: true })
    play('tab')
  }

  const setQueryParam = (value: string) => {
    const next = new URLSearchParams(params)
    if (value.trim()) next.set('q', value.trim())
    else next.delete('q')
    setParams(next, { replace: true })
  }

  const pills = CATALOG_FILTERS.map(({ id, label }) => ({
    id,
    label,
    count: id ? (countByCategory.get(id) ?? 0) : services.length,
  }))

  const activeSortLabel = SORT_OPTIONS.find((o) => o.id === sort)?.label ?? 'Paling Relevan'

  return (
    <>
      <PublicHero
        eyebrow="Pusat katalog layanan"
        bg="/media/b-h1.webp"
        title="Semua layanan hukum, dari urusan harian sampai perusahaan"
        lead="Pilih bidang masalah, geser layanan unggulan, atau cari dengan kata sehari-hari."
        actions={[
          { label: 'Mulai Konsultasi', to: '/konsultasi' },
          { label: 'Lihat katalog lengkap', href: '#katalog', variant: 'ghost', arrow: false },
        ]}
      />

      <Seo
        title="Telusuri seluruh layanan hukum"
        description="Pilih bidang masalah, geser layanan unggulan, atau cari dengan kata sehari-hari. Konsultasi hukum untuk perdata, pidana, bisnis, properti, dan administrasi di Rohmad."
        path="/layanan"
      />

      <section
        className={`section section-alt catalog${searchActive ? ' is-searching' : ''}`}
        id="katalog"
        aria-labelledby="katalog-title"
      >
        <div className="container">
          <div className="catalog-head">
            <div>
              <span className="eyebrow">Katalog lengkap</span>
              <h2 id="katalog-title" className="section-title" style={{ marginTop: 'var(--s-2)' }}>
                Telusuri seluruh layanan
              </h2>
            </div>
            <span className="toolbar-meta">{results.length} layanan ditampilkan</span>
          </div>

          {/* Layanan unggulan kini berada DI DALAM katalog lengkap. */}
          <div className="catalog-toolbar">
            <div className="toolbar-search">
              <label className="visually-hidden" htmlFor="services-search">
                Cari layanan atau masalah
              </label>
              <form
                role="search"
                className="toolbar-search-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  setQueryParam(searchInput)
                }}
              >
                <div className="input-icon">
                  <Search size={16} aria-hidden="true" />
                  <input
                    id="services-search"
                    className="input"
                    type="search"
                    value={searchInput}
                    onChange={(e) => {
                      setSearchInput(e.target.value)
                      setSuggestOpen(true)
                    }}
                    onFocus={() => setSuggestOpen(true)}
                    onBlur={() => setSuggestOpen(false)}
                    placeholder="Contoh: warisan, somasi, kontrak, tanah"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={suggestOpen && searchInput.trim().length === 0}
                    aria-controls="services-suggestions"
                  />
                </div>
                {suggestOpen && searchInput.trim().length === 0 ? (
                  <ul className="suggest-list" id="services-suggestions" role="listbox" aria-label="Saran pencarian">
                    {searchSuggestions.map((s) => (
                      <li key={s} role="option" aria-selected="false">
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setSearchInput(s)
                            setSuggestOpen(false)
                            setQueryParam(s)
                            play('tab')
                          }}
                        >
                          <Search size={13} aria-hidden="true" /> {s}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <button className="btn btn-cta" type="submit">
                  Cari
                </button>
              </form>
            </div>
            <button
              type="button"
              className="btn btn-secondary sort-trigger"
              aria-haspopup="dialog"
              aria-expanded={sortOpen}
              onClick={() => setSortOpen(true)}
            >
              <ListFilter size={15} aria-hidden="true" /> {activeSortLabel}
            </button>
          </div>

          <div className="catalog-filters" role="group" aria-label="Filter kategori layanan">
            <PillTabs
              items={pills}
              value={activeCategory}
              onChange={setCategory}
              label="Filter kategori layanan"
              layoutGroup="services"
            />
          </div>

          <FeaturedRail services={services} onPreview={setPreview} />

          {loading ? (
            <p className="toolbar-meta">Memuat katalog layanan…</p>
          ) : results.length === 0 ? (
            <EmptyState
              title="Tidak ada layanan yang cocok"
              body="Coba kata kunci yang lebih umum, misalnya “utang”, “anak”, atau “kontrak”. Anda juga dapat menghapus filter kategori."
              action={
                <div className="cluster">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setSearchInput('')
                      setParams(new URLSearchParams(), { replace: true })
                    }}
                  >
                    Tampilkan semua layanan
                  </button>
                  <Link className="btn btn-cta" to="/konsultasi">
                    Konsultasi awal
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="svc-grid">
              <AnimatePresence mode="popLayout" initial={false}>
                {results.map((service, i) => (
                  <motion.div
                    key={service.slug}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{
                      duration: 0.36,
                      delay: Math.min(i * 0.04, 0.32),
                      ease: [0.2, 0.6, 0.25, 1],
                    }}
                  >
                    <ServiceCard service={service} onPreview={setPreview} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

          <div className="center-cta">
            <Link className="btn btn-secondary" to="/konsultasi">
              Belum yakin? Mulai konsultasi
            </Link>
          </div>
        </div>
      </section>

      <QuickView service={preview} onClose={() => setPreview(null)} />
      <SortModal
        open={sortOpen}
        value={sort}
        onPick={setSort}
        onClose={() => setSortOpen(false)}
      />
    </>
  )
}
