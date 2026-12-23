import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Briefcase,
  Home,
  Mail,
  MapPin,
  Menu,
  Newspaper,
  Phone,
  Search,
  UserRound,
  X,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react'
import { t } from '../lib/i18n'
import { useSession } from '../context/SessionContext'
import { searchServices } from '../lib/search'
import { PillNav } from '../components/ReactBits'
import { RouteTransition, ScrollProgress } from '../components/MotionPrimitives'
import { categoryIcon, categoryShort } from '../lib/triage'
import LegalTipsPill from '../components/LegalTipsPill'
import IntroGate from '../components/IntroGate'
import { ThemeToggle } from '../components/ThemeControls'
import { attachGlobalSfx } from '../lib/sound'

/* Header desktop: hamburger membuka drawer yang sama dengan mobile
   (ThemeToggle dkk. kini hanya hidup di dalam drawer, bukan di header). */
/* Diunduh setelah first paint (requestIdleCallback), bukan saat layout mount. */
const FloatingAiAssistant = lazy(() => import('../components/FloatingAiAssistant'))

const publicNav = [
  { to: '/', label: t.nav.home, icon: Home, end: true, prefetch: () => import('../pages/public/Home') },
  { to: '/layanan', label: 'Layanan', icon: Briefcase, prefetch: () => import('../pages/public/Services') },
  { to: '/tentang', label: 'Tentang', icon: MapPin, prefetch: () => import('../pages/public/About') },
  { to: '/artikel', label: 'Artikel', icon: Newspaper, prefetch: () => import('../pages/public/Articles') },
  { to: '/kontak', label: 'Kontak', icon: Mail, prefetch: () => import('../pages/public/Contact') },
]

const prefetched = new Set<string>()
const prefetchRoute = (key: string, fn?: () => Promise<unknown>) => {
  if (!fn || prefetched.has(key)) return
  prefetched.add(key)
  void fn().catch(() => {
    prefetched.delete(key)
  })
}

function Brand({ isAdmin }: { isAdmin?: boolean }) {
  return (
    <Link className="brand" to={isAdmin ? '/admin' : '/'} aria-label="SapaHukum — beranda">
      <span className="brand-mark" aria-hidden="true">
        SH
      </span>
      <span className="brand-text">
        <span className="brand-name">SapaHukum</span>
        <span className="brand-sub">Kantor Hukum</span>
      </span>
    </Link>
  )
}

/** Search hybrid: input pencarian + filter kebutuhan & urgensi dalam satu panel. */
function HeaderSearch({ onNavigate }: { onNavigate?: () => void }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [urgency, setUrgency] = useState('segera')
  const inputRef = useRef<HTMLInputElement>(null)
  const reduce = useReducedMotion()
  const navigate = useNavigate()

  const suggestions = useMemo(() => (q.trim() ? searchServices(q).slice(0, 5) : []), [q])

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const go = (path: string) => {
    navigate(path)
    setOpen(false)
    setQ('')
    onNavigate?.()
  }

  const submit = () => {
    const next = new URLSearchParams()
    if (q.trim()) next.set('q', q.trim())
    if (category) next.set('kategori', category)
    if (category && urgency) next.set('urgensi', urgency)
    const qs = next.toString()
    go(qs ? `/layanan?${qs}` : '/layanan')
  }

  return (
    <div className={`header-search${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="btn-icon header-search-toggle"
        aria-label={open ? 'Tutup pencarian' : 'Cari layanan'}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Search size={18} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            className="header-search-panel"
            initial={reduce ? false : { width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1 }}
            exit={reduce ? undefined : { width: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.2, 0.6, 0.25, 1] }}
          >
            <form
              role="search"
              className="header-search-form"
              onSubmit={(e) => {
                e.preventDefault()
                submit()
              }}
            >
              <label className="visually-hidden" htmlFor="header-search-input">
                Cari layanan
              </label>
              <input
                ref={inputRef}
                id="header-search-input"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari layanan…"
                autoComplete="off"
              />
              {q ? (
                <button
                  type="button"
                  className="header-search-clear"
                  aria-label="Bersihkan pencarian"
                  onClick={() => {
                    setQ('')
                    inputRef.current?.focus()
                  }}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  className="header-search-clear"
                  aria-label="Tutup pencarian (Esc)"
                  onClick={() => setOpen(false)}
                >
                  <kbd className="kbd-esc">Esc</kbd>
                </button>
              )}
            </form>

            <div className="header-search-filters">
              <label className="header-filter">
                <span>Kebutuhan</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">Semua kategori</option>
                  {Object.entries(categoryShort).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="header-filter">
                <span>Urgensi</span>
                <select value={urgency} onChange={(e) => setUrgency(e.target.value)}>
                  <option value="segera">Segera</option>
                  <option value="minggu-ini">Minggu ini</option>
                  <option value="rencana">Merencanakan</option>
                </select>
              </label>
              <button type="button" className="btn btn-cta btn-sm" onClick={submit}>
                Cari
              </button>
            </div>

            {suggestions.length > 0 ? (
              <ul className="header-search-suggest" role="listbox" aria-label="Saran layanan">
                {suggestions.map((s) => {
                  const Icon = categoryIcon[s.categoryId]
                  return (
                    <li key={s.slug}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => go(`/layanan/${s.slug}`)}
                      >
                        {Icon ? <Icon size={14} aria-hidden="true" /> : null}
                        {s.title}
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [assistantReady, setAssistantReady] = useState(false)
  const { pathname } = useLocation()
  const { clientSignedIn } = useSession()

  /* Lazy setelah first paint: asisten AI tidak memblokir klik pertama. */
  useEffect(() => {
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => setAssistantReady(true), { timeout: 2500 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = window.setTimeout(() => setAssistantReady(true), 1200)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    if (hash) {
      const target = document.getElementById(hash)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  useEffect(() => {
    return attachGlobalSfx()
  }, [])

  const portalTarget = clientSignedIn ? '/profil' : '/masuk'
  const portalLabel = clientSignedIn ? 'Profil' : t.nav.login

  return (
    <>
      <a className="skip-link" href="#main">
        Lewati ke konten utama
      </a>
      <header className={`site-header${scrolled ? ' site-header--scrolled' : ''}`}>
        <ScrollProgress />
        <div className="container site-header-inner">
          <Brand />
          <PillNav
            className="site-pillnav"
            items={publicNav.map((item) => ({
              label: item.label,
              to: item.to,
              end: item.end,
              icon: <item.icon size={14} aria-hidden="true" />,
              onPrefetch: () => prefetchRoute(item.to, item.prefetch),
            }))}
          />
          <div className="header-actions">
            <HeaderSearch />
            <Link className="btn btn-secondary btn-sm header-portal" to={portalTarget}>
              <UserRound size={16} aria-hidden="true" />
              <span>{portalLabel}</span>
            </Link>
          </div>
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
        </div>
      </header>

      {menuOpen ? (
        <div className="mobile-drawer" id="mobile-nav" role="dialog" aria-modal="true">
          <div className="drawer-head">
            <Brand />
            <button
              type="button"
              className="btn-icon"
              aria-label="Tutup menu"
              onClick={() => setMenuOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="drawer-body">
            <nav className="drawer-nav" aria-label="Navigasi seluler">
              {publicNav.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMenuOpen(false)}
                    onMouseEnter={() => prefetchRoute(item.to, item.prefetch)}
                    onFocus={() => prefetchRoute(item.to, item.prefetch)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {item.label}
                  </NavLink>
                )
              })}
              <NavLink to={portalTarget} onClick={() => setMenuOpen(false)}>
                <UserRound size={18} aria-hidden="true" />
                {portalLabel}
              </NavLink>
            </nav>
            <div className="drawer-cta">
              <div className="drawer-prefs">
                <ThemeToggle />
              </div>
              <Link
                className="btn btn-cta btn-block"
                to="/konsultasi"
                onClick={() => setMenuOpen(false)}
              >
                Konsultasi
              </Link>
              <Link className="btn btn-secondary btn-block" to="/layanan" onClick={() => setMenuOpen(false)}>
                Katalog layanan
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      <main id="main">
        <RouteTransition>
          <Outlet />
        </RouteTransition>
      </main>

      {/* Navigasi bawah khusus layar < 1024px; disembunyikan di desktop.
          Navigasi lengkap tetap lewat hamburger di header. */}
      <nav className="bottom-nav" aria-label="Navigasi bawah">
        {publicNav.slice(0, 4).map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onMouseEnter={() => prefetchRoute(item.to, item.prefetch)}
              onFocus={() => prefetchRoute(item.to, item.prefetch)}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
        <NavLink
          className="bottom-nav-auth"
          to={clientSignedIn ? '/profil' : '/masuk'}
        >
          <UserRound size={18} aria-hidden="true" />
          <span>{clientSignedIn ? 'Profil' : 'Masuk / Daftar'}</span>
        </NavLink>
      </nav>

      <footer className="site-footer">
        {/* Footer desktop: tetap seperti sebelumnya, disembunyikan di mobile. */}
        <div className="container footer-bar footer-desktop">
          <div className="footer-brand">
            <Brand />
            <span className="footer-tagline">
              Kantor hukum &amp; platform pemantauan layanan untuk klien dan advokat mitra.
            </span>
          </div>
          <nav className="footer-links" aria-label="Navigasi footer">
            {publicNav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onMouseEnter={() => prefetchRoute(item.to, item.prefetch)}
                onFocus={() => prefetchRoute(item.to, item.prefetch)}
              >
                {item.label}
              </Link>
            ))}
            <Link to="/konsultasi">Konsultasi</Link>
          </nav>
          <div className="footer-contact">
            <span>
              <MapPin size={14} aria-hidden="true" /> Alamat kantor
            </span>
            <span>
              <Phone size={14} aria-hidden="true" /> Nomor kantor
            </span>
            <span>
              <Mail size={14} aria-hidden="true" /> Email resmi
            </span>
          </div>
        </div>

        {/* Footer mobile: ringkas, tautan inti sebagai accordion, lalu hak cipta. */}
        <div className="container footer-mobile">
          <div className="footer-mobile-brand">
            <Brand />
            <p>Kantor hukum &amp; platform pemantauan layanan.</p>
          </div>
          <details className="footer-acc" open>
            <summary>Layanan</summary>
            <ul>
              <li><Link to="/layanan">Katalog layanan</Link></li>
              <li><Link to="/konsultasi">Konsultasi</Link></li>
              <li><Link to="/profil">Status perkara</Link></li>
            </ul>
          </details>
          <details className="footer-acc">
            <summary>Kantor</summary>
            <ul>
              <li><Link to="/tentang">Tentang</Link></li>
              <li><Link to="/artikel">Artikel</Link></li>
              <li><Link to="/kontak">Kontak</Link></li>
            </ul>
          </details>
          <details className="footer-acc">
            <summary>Akun</summary>
            <ul>
              <li><Link to={portalTarget}>{portalLabel}</Link></li>
              <li><Link to="/masuk">Masuk / Daftar</Link></li>
            </ul>
          </details>
          <p className="footer-copy">© {new Date().getFullYear()} SapaHukum. Seluruh data contoh.</p>
        </div>
      </footer>

      {assistantReady ? (
        <Suspense fallback={null}>
          <FloatingAiAssistant />
        </Suspense>
      ) : null}
      <LegalTipsPill />
      <IntroGate />
    </>
  )
}

/* ------------------------------- Toaster -------------------------------- */
export function Toaster() {
  const { toasts, dismissToast } = useSession()
  return (
    <div className="toaster" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.tone}`} role="status">
          <span className="toast-mark" aria-hidden="true">
            {toast.tone === 'success' ? (
              <CheckCircle2 size={15} />
            ) : toast.tone === 'danger' ? (
              <AlertTriangle size={15} />
            ) : toast.tone === 'warn' ? (
              <AlertTriangle size={15} />
            ) : (
              <Info size={15} />
            )}
          </span>
          <p>{toast.message}</p>
          <button
            type="button"
            className="toast-close"
            aria-label="Tutup notifikasi"
            onClick={() => dismissToast(toast.id)}
          >
            <X size={14} aria-hidden="true" />
          </button>
          <span className="toast-progress" aria-hidden="true" />
        </div>
      ))}
    </div>
  )
}
