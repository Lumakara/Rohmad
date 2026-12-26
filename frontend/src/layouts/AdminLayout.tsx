import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../context/SessionContext'
import { demoRoles } from '../data/team'
import type { DemoTicket } from '../data/platform'
import { navGroupsForRole } from '../lib/roles'
import type { RoleId } from '../data/types'
import { Badge } from '../components/ui'
import { RouteTransition } from '../components/MotionPrimitives'
import { adminIcons } from '../lib/icons'
import { CommandPalette } from '../components/admin/CommandPalette'
import { ADMIN_BASE, adminPath } from '../lib/adminRoutes'
import { QuickActionsDock } from '../components/admin/QuickActions'
import { readToggles, useTickets } from '../lib/monitorData'
import { play, unlock } from '../lib/sound'
import {
  ArrowUpRight,
  ChevronDown,
  CircleUserRound,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react'

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link className="brand" to={ADMIN_BASE} aria-label="Dashboard internal SapaHukum" onClick={onNavigate}>
      <span className="brand-mark" aria-hidden="true">
        SH
      </span>
      <span className="brand-text">
        <span className="brand-name">SapaHukum</span>
        <span className="brand-sub">Ruang Internal</span>
      </span>
    </Link>
  )
}

/** Hitungan ringkas untuk badge operasional di navigasi. */
function operationalSummary(matters: { status: string }[], tickets: DemoTicket[] = []) {
  const openTickets = tickets.filter((t) => t.status !== 'Selesai')
  const escalated = openTickets.filter((t) => t.priority === 'Tinggi')
  const toggles = readToggles()
  const aiOn = Number(toggles.gemini_chat) + Number(toggles.chatgpt_3)
  return {
    counts: {
      permintaan: openTickets.length,
      perkara: matters.filter((m) => m.status === 'baru').length,
      monitoring: escalated.length,
    } as Record<string, number>,
    ai: aiOn === 2 ? 'aktif' : aiOn === 1 ? 'sebagian' : 'nonaktif',
  }
}

function SidebarNav({
  onNavigate,
  query = '',
  counts = {},
  ai = 'aktif',
}: {
  onNavigate?: () => void
  query?: string
  counts?: Record<string, number>
  ai?: string
}) {
  const { activeRole } = useSession()
  const { pathname, search } = useLocation()
  const currentSection = new URLSearchParams(search).get('s')
  const q = query.trim().toLowerCase()
  const matches = (text: string) => !q || text.toLowerCase().includes(q)
  const groups = useMemo(
    () =>
      navGroupsForRole(activeRole)
        .map((group) => ({ ...group, items: group.items.filter((i) => matches(`${i.label} ${i.id}`)) }))
        .filter((group) => group.items.length > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeRole, q],
  )
  /* Submenu collapsible: semua grup terbuka saat mencari; state per grup. */
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const links = [
    { to: '/', label: 'Lihat situs publik', Icon: ArrowUpRight },
    { to: '/profil', label: 'Profil', Icon: CircleUserRound },
  ].filter((l) => matches(l.label))

  return (
    <nav className="admin-nav" aria-label="Navigasi dashboard internal">
      {groups.map((group) => {
        const isOpen = Boolean(q) || !closed[group.label]
        return (
          <div className="admin-nav-group" key={group.label}>
            <button
              type="button"
              className="admin-nav-toggle"
              aria-expanded={isOpen}
              onClick={() => setClosed((prev) => ({ ...prev, [group.label]: isOpen }))}
            >
              <span className="admin-nav-label">{group.label}</span>
              <ChevronDown size={13} className={isOpen ? 'is-open' : undefined} aria-hidden="true" />
            </button>
            {isOpen
              ? group.items.map((item) => {
                  const Icon = adminIcons[item.icon]
                  const href = adminPath(item.id as Parameters<typeof adminPath>[0])
                  return (
                    <NavLink
                      key={item.id}
                      to={href}
                      end={item.id === 'dashboard'}
                      onClick={onNavigate}
                      className={item.id === 'dashboard'
                        ? pathname === ADMIN_BASE && !search ? 'active' : undefined
                        : currentSection === item.id ? 'active' : undefined}
                    >
                      <span className="admin-nav-icon" aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      {item.label}
                      {item.id === 'monitoring' ? (
                        <span
                          className={`admin-ai-dot is-${ai}`}
                          aria-label={`Status API AI: ${ai}`}
                          title={`API AI: ${ai}`}
                        />
                      ) : null}
                      {counts[item.id] ? <span className="nav-count">{counts[item.id]}</span> : null}
                    </NavLink>
                  )
                })
              : null}
          </div>
        )
      })}
      {links.length ? (
        <div className="admin-nav-group">
          <span className="admin-nav-label admin-nav-label--plain">Tautan</span>
          {links.map(({ to, label, Icon }) => (
            <Link key={to} to={to} onClick={onNavigate}>
              <span className="admin-nav-icon" aria-hidden="true">
                <Icon size={16} />
              </span>
              {label}
            </Link>
          ))}
        </div>
      ) : null}
      {!groups.length && !links.length ? (
        <p className="admin-drawer-empty">Tidak ada menu yang cocok dengan pencarian.</p>
      ) : null}
    </nav>
  )
}

function RoleSwitcher() {
  const { activeRole, setActiveRole, pushToast } = useSession()
  const role = demoRoles.find((r) => r.id === activeRole)

  return (
    <div className="role-switcher">
      <label htmlFor="role-select">
        <SlidersHorizontal size={12} aria-hidden="true" /> Tampilan role
      </label>
      <select
        id="role-select"
        value={activeRole}
        onChange={(e) => {
          setActiveRole(e.target.value as RoleId)
          const next = demoRoles.find((r) => r.id === e.target.value)
          pushToast('info', `Tampilan diubah ke ${next?.label ?? e.target.value}. Menu disesuaikan.`)
        }}
      >
        {demoRoles.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </select>
      <p className="role-note">
        {role?.description} Menu menyesuaikan role yang dipilih untuk keperluan pratinjau
        tampilan.
      </p>
    </div>
  )
}

/**
 * Drawer navigasi admin (mobile). Fokus dikunci di dalam panel saat terbuka,
 * Escape/backdrop menutup. Aksi cepat dipindah ke floating dock (QuickActions).
 */
function AdminDrawer({
  onClose,
  onSignOut,
}: {
  onClose: () => void
  onSignOut?: () => void
}) {
  const { matters } = useSession()
  const [query, setQuery] = useState('')
  const panelRef = useRef<HTMLElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const { rows: tickets } = useTickets()
  const { counts, ai } = useMemo(() => operationalSummary(matters, tickets), [matters, tickets])

  /* Fokus awal + jebakan Tab di dalam panel. */
  useEffect(() => {
    searchRef.current?.focus()
    const panel = panelRef.current
    if (!panel) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      const items = [
        ...panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    panel.addEventListener('keydown', onKey)
    return () => panel.removeEventListener('keydown', onKey)
  }, [])

  /* SFX drawer: buka saat mount, tutup saat unmount. */
  useEffect(() => {
    unlock()
    play('open')
    return () => play('close')
  }, [])

  return (
    <div
      className="admin-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi admin"
      id="admin-drawer"
    >
      <aside className="admin-sidebar" ref={panelRef}>
        <div className="admin-sidebar-head">
          <Brand onNavigate={onClose} />
          <button
            type="button"
            className="btn-icon admin-drawer-close"
            aria-label="Tutup menu"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="admin-drawer-scroll">
          <div className="admin-drawer-search">
            <Search size={15} aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              placeholder="Cari menu admin…"
              aria-label="Cari menu admin"
              onChange={(e) => setQuery(e.target.value)}
            />
            <kbd className="palette-kbd">esc</kbd>
          </div>

          <SidebarNav onNavigate={onClose} query={query} counts={counts} ai={ai} />

          {onSignOut ? (
            <div className="admin-drawer-quick">
              <button type="button" className="btn btn-secondary btn-block is-danger-quiet" onClick={onSignOut}>
                <LogOut size={15} aria-hidden="true" /> Keluar sesi
              </button>
            </div>
          ) : null}
        </div>

        <div className="admin-sidebar-foot">
          <RoleSwitcher />
        </div>
      </aside>
      <button
        type="button"
        className="admin-drawer-backdrop"
        aria-label="Tutup menu"
        tabIndex={-1}
        onClick={onClose}
      />
    </div>
  )
}

export function AdminLayout({
  session,
  onSignOut,
}: {
  session?: { email: string; role: string; mode: 'supabase' | 'demo' }
  onSignOut?: () => void
} = {}) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const { adminName, activeRole, matters, pushToast } = useSession()
  const { rows: tickets } = useTickets()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const toggleRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)

  const summary = useMemo(() => operationalSummary(matters, tickets), [matters, tickets])

  /* Pintasan "Dashboard" di drawer mengarah ke /admin/monitoring. */
  const isDashboard = pathname === ADMIN_BASE

  /* Ctrl/Cmd + K membuka perintah cepat. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    const onOpen = () => setPaletteOpen(true)
    document.addEventListener('keydown', onKey)
    window.addEventListener('sapahukum:open-palette', onOpen)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('sapahukum:open-palette', onOpen)
    }
  }, [])

  /* Escape menutup drawer, body terkunci, fokus kembali ke tombol hamburger. */
  useEffect(() => {
    if (!drawerOpen) {
      if (wasOpen.current) toggleRef.current?.focus()
      wasOpen.current = false
      return
    }
    wasOpen.current = true
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !paletteOpen) setDrawerOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [drawerOpen, paletteOpen])

  /* Drawer tidak relevan lagi saat layar melebar. */
  useEffect(() => {
    if (!drawerOpen) return
    const onResize = () => {
      if (window.innerWidth > 960) setDrawerOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [drawerOpen])

  const roleLabel = demoRoles.find((r) => r.id === activeRole)?.label ?? activeRole

  return (
    <div className="admin-theme">
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <div className="admin-sidebar-head">
            <Brand />
            <button
              type="button"
              className="admin-palette-trigger"
              aria-label="Buka perintah cepat (Ctrl+K)"
              aria-haspopup="dialog"
              onClick={() => setPaletteOpen(true)}
            >
              <span className="admin-search-icon" aria-hidden="true">
                <Search size={16} />
              </span>
              <span className="admin-search-placeholder">cari...</span>
              <kbd className="palette-kbd">Ctrl K</kbd>
            </button>
          </div>
          <SidebarNav counts={summary.counts} ai={summary.ai} />
          <div className="admin-sidebar-foot">
            <RoleSwitcher />
          </div>
        </aside>

        <div className="admin-body">
          <div className="admin-mobile-bar">
            <button
              ref={toggleRef}
              type="button"
              className="btn-icon admin-menu-toggle"
              aria-label={drawerOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={drawerOpen}
              aria-controls="admin-drawer"
              aria-haspopup="dialog"
              onClick={() => setDrawerOpen((v) => !v)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <span className="brand-name">SapaHukum</span>
            <span className="admin-role-pill" style={{ marginLeft: 'auto' }}>
              {roleLabel}
            </span>
          </div>

          <div className="admin-topbar">
            {isDashboard ? (
              <span className="admin-role-pill admin-live-pill" title="Halaman ini memakai data realtime">
                <span className="conn-dot" /> Live
              </span>
            ) : null}
            <div className="admin-topbar-right">
              <span className="admin-role-pill">
                <ShieldCheck size={14} aria-hidden="true" /> Role: {roleLabel}
              </span>
              {summary.counts.permintaan > 0 ? (
                <Badge tone="new">{summary.counts.permintaan} tiket aktif</Badge>
              ) : (
                <Badge tone="off">Tidak ada tiket aktif</Badge>
              )}
              <div className="portal-user-meta" style={{ textAlign: 'right' }}>
                <strong>{session?.email ?? adminName}</strong>
                <span>{session ? (session.mode === 'supabase' ? `Supabase · ${session.role}` : 'Mode demo lokal') : 'Internal'}</span>
              </div>
              {onSignOut ? (
                <button
                  type="button"
                  className="btn-icon"
                  aria-label="Keluar dari dashboard"
                  title="Keluar"
                  onClick={onSignOut}
                >
                  <LogOut size={15} aria-hidden="true" />
                </button>
              ) : null}
              <span className="avatar" aria-hidden="true">
                DA
              </span>
            </div>
          </div>

          <main id="main" className="admin-main">
            <RouteTransition>
              <Outlet />
            </RouteTransition>
            <p className="sim-note" style={{ marginTop: 'var(--s-8)' }}>
              Dashboard internal — menampilkan ringkasan operasional kantor.
            </p>
          </main>
        </div>
      </div>

      {drawerOpen ? (
        <AdminDrawer onClose={() => setDrawerOpen(false)} onSignOut={onSignOut} />
      ) : null}

      <QuickActionsDock />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        actions={paletteActions(navigate, pushToast)}
      />
    </div>
  )
}

/** Aksi command palette: navigasi modul + aksi cepat. */
function paletteActions(navigate: (to: string) => void, pushToast: (tone: ToastTone, msg: string) => void) {
  const items: { id: string; label: string; hint?: string; run: () => void }[] = [
    { id: 'nav-dashboard', label: 'Buka Dashboard', hint: '/admin', run: () => navigate('/admin') },
    { id: 'nav-monitoring', label: 'Buka Monitoring', hint: '/admin?s=monitoring', run: () => navigate('/admin?s=monitoring') },
    { id: 'nav-matters', label: 'Buka Perkara & Layanan', hint: '/admin?s=perkara', run: () => navigate('/admin?s=perkara') },
    { id: 'nav-team', label: 'Buka Tim & Kapasitas', hint: '/admin?s=tim', run: () => navigate('/admin?s=tim') },
    { id: 'nav-settings', label: 'Buka Pengaturan & Koneksi', hint: '/admin?s=pengaturan', run: () => navigate('/admin?s=pengaturan') },
    { id: 'site-public', label: 'Lihat situs publik', hint: '/', run: () => navigate('/') },
    {
      id: 'refresh-tickets',
      label: 'Muat ulang data tiket',
      hint: 'aksi',
      run: () => {
        window.dispatchEvent(new CustomEvent('sapahukum:refresh-tickets'))
        pushToast('info', 'Permintaan muat ulang tiket dikirim.')
      },
    },
  ]
  return items
}

/** Tipe tone toast dari SessionContext (danger, bukan error). */
type ToastTone = 'info' | 'success' | 'warn' | 'danger'
