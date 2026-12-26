/**
 * Aksi cepat admin (Putaran 20B): floating trigger kiri/kanan layar + modal.
 * Menggantikan daftar "Aksi Cepat" di dalam hamburger menu.
 *
 * Isi modal: mute SFX & backsound, kill-switch AI, filter eskalasi cepat,
 * muat ulang data, dan toggle tema. Semua aksi bertuliskan efek jelas.
 */
import { useEffect, useState } from 'react'
import { adminPath } from '../../lib/adminRoutes'
import { useNavigate } from 'react-router-dom'
import {
  Command,
  Moon,
  RefreshCw,
  Sun,
  Volume2,
  VolumeX,
  Zap,
  X,
  ShieldOff,
  ShieldCheck,
  Filter,
} from 'lucide-react'
import { useSession } from '../../context/SessionContext'
import { readToggles, writeToggles } from '../../lib/monitorData'
import { isMuted, play, setMuted, subscribe, unlock } from '../../lib/sound'
import { readTheme, saveTheme } from '../../lib/theme'
import type { ThemeMode } from '../../lib/theme'

export function QuickActionsDock() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  return (
    <>
      <button
        type="button"
        className="quick-dock quick-dock-left"
        aria-label="Buka aksi cepat"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          unlock()
          play('open')
          setOpen(true)
        }}
      >
        <Zap size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="quick-dock quick-dock-right"
        aria-label="Buka perintah cepat (Ctrl+K)"
        onClick={() => window.dispatchEvent(new CustomEvent('sapahukum:open-palette'))}
      >
        <Command size={18} aria-hidden="true" />
      </button>
      <QuickActionsModal
        open={open}
        onClose={() => setOpen(false)}
        onGoto={(to) => {
          setOpen(false)
          navigate(to)
        }}
      />
    </>
  )
}

function QuickActionsModal({
  open,
  onClose,
  onGoto,
}: {
  open: boolean
  onClose: () => void
  onGoto: (to: string) => void
}) {
  const { pushToast } = useSession()
  const [muted, setMutedState] = useState(() => isMuted())
  const [toggles, setToggles] = useState(() => readToggles())
  const [theme, setTheme] = useState<ThemeMode>(() => readTheme())
  const [escalatedOnly, setEscalatedOnly] = useState(() => {
    try {
      return localStorage.getItem('sapahukum:escalated-only') === '1'
    } catch {
      return false
    }
  })

  useEffect(() => subscribe(() => setMutedState(isMuted())), [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const toggleSound = () => {
    unlock()
    const next = !muted
    setMuted(next)
    setMutedState(next)
    if (!next) play('click')
  }

  const toggleAi = (key: 'gemini_chat' | 'chatgpt_3') => {
    const next = { ...toggles, [key]: !toggles[key] }
    writeToggles(next)
    setToggles(next)
    pushToast('info', `Kill-switch ${key === 'gemini_chat' ? 'Gemini Chat' : 'Chat GPT-3'}: ${next[key] ? 'aktif' : 'nonaktif'}.`)
  }

  const applyFilter = (on: boolean) => {
    setEscalatedOnly(on)
    try {
      localStorage.setItem('sapahukum:escalated-only', on ? '1' : '0')
    } catch {
      /* mode privat */
    }
    window.dispatchEvent(new CustomEvent('sapahukum:escalation-filter', { detail: on }))
    pushToast('info', on ? 'Filter eskalasi aktif: hanya tiket prioritas tinggi.' : 'Filter eskalasi dimatikan.')
    onGoto(adminPath('monitoring'))
  }

  const refresh = () => {
    window.dispatchEvent(new CustomEvent('sapahukum:refresh-tickets'))
    pushToast('info', 'Permintaan muat ulang data dikirim.')
    play('swap')
  }

  const pickTheme = (mode: ThemeMode) => {
    setTheme(mode)
    saveTheme(mode)
    play('tab')
  }

  return (
    <div className="quick-modal-root">
      <div className="quick-modal-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="quick-modal" role="dialog" aria-modal="true" aria-labelledby="quick-modal-title">
        <div className="quick-modal-head">
          <h2 id="quick-modal-title">
            <Zap size={16} aria-hidden="true" /> Aksi cepat
          </h2>
          <button type="button" className="btn-icon" aria-label="Tutup aksi cepat" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="quick-modal-body">
          <div className="quick-group">
            <span className="admin-nav-label">Suara</span>
            <button type="button" className="quick-row" aria-pressed={!muted} onClick={toggleSound}>
              {muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
              <span>{muted ? 'Nyalakan SFX & backsound' : 'Mute SFX & backsound'}</span>
              <span className="quick-state">{muted ? 'Mati' : 'Aktif'}</span>
            </button>
          </div>

          <div className="quick-group">
            <span className="admin-nav-label">Kill-switch AI</span>
            {(['gemini_chat', 'chatgpt_3'] as const).map((key) => (
              <button
                key={key}
                type="button"
                className="quick-row"
                aria-pressed={toggles[key]}
                onClick={() => toggleAi(key)}
              >
                {toggles[key] ? <ShieldCheck size={15} aria-hidden="true" /> : <ShieldOff size={15} aria-hidden="true" />}
                <span>{key === 'gemini_chat' ? 'Gemini Chat (primary)' : 'Chat GPT-3 (fallback)'}</span>
                <span className="quick-state">{toggles[key] ? 'Aktif' : 'Off'}</span>
              </button>
            ))}
          </div>

          <div className="quick-group">
            <span className="admin-nav-label">Data</span>
            <button type="button" className="quick-row" aria-pressed={escalatedOnly} onClick={() => applyFilter(!escalatedOnly)}>
              <Filter size={15} aria-hidden="true" />
              <span>Filter eskalasi cepat</span>
              <span className="quick-state">{escalatedOnly ? 'Aktif' : 'Mati'}</span>
            </button>
            <button type="button" className="quick-row" onClick={refresh}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>Muat ulang data</span>
            </button>
          </div>

          <div className="quick-group">
            <span className="admin-nav-label">Tema</span>
            <div className="quick-theme" role="group" aria-label="Tema tampilan">
              {(
                [
                  { id: 'light', label: 'Terang', Icon: Sun },
                  { id: 'dark', label: 'Gelap', Icon: Moon },
                ] as { id: ThemeMode; label: string; Icon: typeof Sun }[]
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={theme === id}
                  onClick={() => pickTheme(id)}
                >
                  <Icon size={14} aria-hidden="true" /> {label}
                </button>
              ))}
            </div>
          </div>

          <p className="inline-note">
            Aksi cepat hanya mengubah tampilan & state sesi ini. Kill-switch AI mengatur preferensi lokal
            provider, bukan mematikan API server.
          </p>
        </div>
      </div>
    </div>
  )
}
