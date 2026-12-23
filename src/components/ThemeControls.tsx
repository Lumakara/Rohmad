import { useEffect, useState } from 'react'
import { Monitor, Moon, Sun, Volume2, VolumeX } from 'lucide-react'
import {
  applyTheme,
  initTheme,
  resolveTheme,
  saveTheme,
  watchSystemTheme,
} from '../lib/theme'
import type { ThemeMode } from '../lib/theme'
import { getVolume, isMuted, play, setMuted, setVolume, subscribe, unlock } from '../lib/sound'

const MODES: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Terang', icon: Sun },
  { id: 'dark', label: 'Gelap', icon: Moon },
  { id: 'system', label: 'Sistem', icon: Monitor },
]

/** Toggle Light / Dark / System; default Light, persist di localStorage. */
export function ThemeToggle({ compact }: { compact?: boolean }) {
  const [mode, setMode] = useState<ThemeMode>(() => initTheme())

  useEffect(() => {
    if (mode !== 'system') return
    return watchSystemTheme(() => applyTheme('system'))
  }, [mode])

  const pick = (next: ThemeMode) => {
    setMode(next)
    saveTheme(next)
    play('tab')
  }

  return (
    <div className={`theme-toggle${compact ? ' is-compact' : ''}`} role="group" aria-label="Tema tampilan">
      {MODES.map((m) => {
        const Icon = m.icon
        const active = mode === m.id
        return (
          <button
            key={m.id}
            type="button"
            className={`theme-toggle-btn${active ? ' is-active' : ''}`}
            aria-pressed={active}
            aria-label={`Tema ${m.label}`}
            title={`Tema ${m.label}`}
            onClick={() => pick(m.id)}
          >
            <Icon size={14} aria-hidden="true" />
            {compact ? null : <span>{m.label}</span>}
          </button>
        )
      })}
      <span className="visually-hidden">Tema aktif: {resolveTheme(mode)}</span>
    </div>
  )
}

/** Mute / unmute + slider volume. */
export function SoundToggle() {
  const [, force] = useState(0)
  const [open, setOpen] = useState(false)

  useEffect(() => subscribe(() => force((n) => n + 1)), [])

  useEffect(() => {
    // Terapkan preferensi tersimpan ke AudioContext saat pertama kali dipakai.
    setMuted(isMuted())
  }, [])

  const muted = isMuted()

  return (
    <div className="sound-toggle">
      <button
        type="button"
        className="btn-icon sound-toggle-btn"
        aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
        aria-pressed={!muted}
        onClick={() => {
          unlock()
          const next = !muted
          setMuted(next)
          if (!next) play('click')
        }}
      >
        {muted ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
      </button>
      <button
        type="button"
        className="sound-toggle-more"
        aria-label={open ? 'Tutup pengaturan volume' : 'Atur volume'}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">•</span>
      </button>
      {open ? (
        <div className="sound-volume" role="group" aria-label="Volume efek suara">
          <label htmlFor="sound-volume">Volume</label>
          <input
            id="sound-volume"
            type="range"
            min={0}
            max={100}
            value={Math.round(getVolume() * 100)}
            disabled={muted}
            onChange={(e) => setVolume(Number(e.target.value) / 100)}
            onPointerUp={() => play('click')}
          />
        </div>
      ) : null}
    </div>
  )
}
