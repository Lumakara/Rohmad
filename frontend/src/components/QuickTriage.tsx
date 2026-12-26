import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Compass } from 'lucide-react'
import { serviceCategories } from '../data/services'
import { categoryShort, urgencyOptions, urgencyTarget } from '../lib/triage'

/** Aksi cepat: pilih kebutuhan + urgensi → langsung ke layanan yang relevan. */
export default function QuickTriage({
  variant = 'inline',
  onDone,
}: {
  variant?: 'inline' | 'floating'
  onDone?: () => void
}) {
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const [category, setCategory] = useState('')
  const [urgency, setUrgency] = useState('segera')

  const target = useMemo(() => urgencyTarget(category, urgency), [category, urgency])

  return (
    <motion.div
      className={`triage triage-${variant}`}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.2, 0.6, 0.25, 1] }}
    >
      <div className="triage-field">
        <label htmlFor={`triage-cat-${variant}`}>
          <Compass size={13} aria-hidden="true" /> Kebutuhan Anda
        </label>
        <select
          id={`triage-cat-${variant}`}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Pilih jenis masalah…</option>
          {serviceCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {categoryShort[c.id] ?? c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="triage-field">
        <label htmlFor={`triage-urg-${variant}`}>Urgensi</label>
        <select
          id={`triage-urg-${variant}`}
          value={urgency}
          onChange={(e) => setUrgency(e.target.value)}
        >
          {urgencyOptions.map((u) => (
            <option key={u.id} value={u.id}>
              {u.label}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        className="btn btn-cta triage-btn"
        onClick={() => {
          navigate(target)
          onDone?.()
        }}
      >
        Temukan Layanan <ArrowRight size={17} aria-hidden="true" />
      </button>
    </motion.div>
  )
}
