/**
 * Command palette admin (Ctrl/Cmd + K).
 * Navigasi cepat antar modul + aksi cepat (tema, muat ulang tiket).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'

export interface PaletteAction {
  id: string
  label: string
  hint?: string
  run: () => void
}

export function CommandPalette({
  open,
  onClose,
  actions,
}: {
  open: boolean
  onClose: () => void
  actions: PaletteAction[]
}) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  /* Reset query saat palette dibuka (pola "menyesuaikan state ke props"
     tanpa effect: dibandingkan dengan open sebelumnya). */
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (!open) {
      setQuery('')
      setSelected(0)
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return actions
    return actions.filter((a) => `${a.label} ${a.hint ?? ''}`.toLowerCase().includes(q))
  }, [actions, query])

  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => inputRef.current?.focus(), 0)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelected((s) => Math.min(s + 1, Math.max(0, filtered.length - 1)))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelected((s) => Math.max(0, s - 1))
      }
      if (e.key === 'Enter' && filtered[selected]) {
        e.preventDefault()
        filtered[selected].run()
        onClose()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(id)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose, filtered, selected])

  if (!open) return null
  return (
    <div className="palette-backdrop" onClick={onClose} role="presentation">
      <div className="palette" role="dialog" aria-modal="true" aria-label="Perintah cepat" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder="cari..."
          aria-label="Cari halaman atau perintah"
          onChange={(e) => {
            setQuery(e.target.value)
            setSelected(0)
          }}
        />
        {filtered.length ? (
          <ul role="listbox" aria-label="Hasil perintah">
            {filtered.slice(0, 12).map((a, i) => (
              <li key={a.id} role="option" aria-selected={i === selected}>
                <button
                  type="button"
                  aria-selected={i === selected}
                  onMouseEnter={() => setSelected(i)}
                  onClick={() => {
                    a.run()
                    onClose()
                  }}
                >
                  <Search size={13} aria-hidden="true" />
                  {a.label}
                  {a.hint ? <span className="palette-kbd">{a.hint}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="palette-empty">Tidak ada hasil untuk “{query}”.</p>
        )}
      </div>
    </div>
  )
}
