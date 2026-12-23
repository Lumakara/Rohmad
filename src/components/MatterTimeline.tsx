import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  FileCheck2,
  MapPin,
  Scale,
  ShieldCheck,
} from 'lucide-react'
import type { Matter } from '../data/types'
import { clientProgressNotes, documentsByMatter } from '../data/operations'
import { docStatusMap, matterStatusMap } from '../lib/status'
import { formatDateShort } from '../lib/i18n'

const stageDefs = ['Pendaftaran', 'Telaah awal', 'Penyiapan', 'Proses', 'Selesai']

const stageIndexOf = (progress: number) => {
  if (progress >= 100) return 4
  if (progress >= 60) return 3
  if (progress >= 35) return 2
  if (progress >= 15) return 1
  return 0
}

const nextAppointment: Record<string, string> = {
  'mtr-001': '19 Des 2026 · 10.00 · daring',
  'mtr-002': '18 Des 2026 · 09.30 · daring',
  'mtr-003': '22 Des 2026 · 14.00 · kantor',
  'mtr-004': '20 Des 2026 · 11.00 · daring',
  'mtr-005': 'Belum dijadwalkan',
}

/**
 * Panel hasil pelacakan satu perkara: timeline tahapan, progres, jadwal, dokumen,
 * dan catatan progres yang SUDAH disetujui klien. Hanya memakai data
 * `clientVisibleSummary` / `clientProgressNotes` — catatan internal tidak diimpor.
 */
export default function MatterTimeline({
  matter,
  animate = true,
  invoiceSlot,
}: {
  matter: Matter
  animate?: boolean
  /** Ringkasan invoice terkait (opsional), dirender di dalam kartu perkara. */
  invoiceSlot?: ReactNode
}) {
  const reduce = useReducedMotion()
  const stageIdx = stageIndexOf(matter.progressPercent)
  const notes = clientProgressNotes.filter((n) => n.matterId === matter.id).slice(0, 3)
  const docs = documentsByMatter(matter.id).slice(0, 4)

  return (
    <motion.div
      key={matter.reference}
      initial={animate && !reduce ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, y: -8 }}
      transition={{ duration: 0.26, ease: [0.2, 0.6, 0.25, 1] }}
    >
      <div className="matter-head">
        <div>
          <span className="monitor-mono">{matter.reference}</span>
          <h3>{matter.title}</h3>
        </div>
        <span className="badge badge-cream">{matterStatusMap[matter.status].label}</span>
      </div>

      <div className="matter-stage">
        {stageDefs.map((label, i) => {
          const done = i < stageIdx
          const active = i === stageIdx
          return (
            <motion.div
              key={label}
              className={`stage${done ? ' is-done' : ''}${active ? ' is-active' : ''}`}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: reduce ? 0 : i * 0.07 }}
            >
              <span className="stage-dot">
                {done ? (
                  <CheckCircle2 size={14} aria-hidden="true" />
                ) : (
                  <Circle size={10} aria-hidden="true" />
                )}
              </span>
              <span>{label}</span>
            </motion.div>
          )
        })}
      </div>

      <div className="matter-progress">
        <div className="matter-progress-bar">
          <motion.div
            className="matter-progress-fill"
            initial={reduce ? false : { width: 0 }}
            animate={{ width: `${matter.progressPercent}%` }}
            transition={{ duration: 0.8, ease: [0.2, 0.6, 0.25, 1], delay: 0.15 }}
          />
        </div>
        <div className="matter-progress-label">
          <span>Progres penanganan</span>
          <span>{matter.progressPercent}%</span>
        </div>
      </div>

      <p className="matter-summary">{matter.clientVisibleSummary}</p>

      <dl className="monitor-detail">
        <div>
          <dt>
            <Clock size={14} aria-hidden="true" /> Pembaruan terakhir
          </dt>
          <dd>{matter.lastUpdate}</dd>
        </div>
        <div>
          <dt>
            <MapPin size={14} aria-hidden="true" /> Jadwal berikutnya
          </dt>
          <dd>{nextAppointment[matter.id] ?? 'Belum dijadwalkan'}</dd>
        </div>
        <div>
          <dt>
            <CalendarClock size={14} aria-hidden="true" /> Langkah berikutnya
          </dt>
          <dd>{matter.nextStep}</dd>
        </div>
        <div>
          <dt>
            <ShieldCheck size={14} aria-hidden="true" /> Dibuka sejak
          </dt>
          <dd>{formatDateShort(matter.openedAt)}</dd>
        </div>
      </dl>

      <div className="matter-docs">
        <span className="matter-section-label">
          <FileCheck2 size={14} aria-hidden="true" /> Status dokumen
        </span>
        <ul>
          {docs.map((doc) => (
            <li key={doc.id}>
              <span>{doc.label}</span>
              <span className="badge badge-cream">{docStatusMap[doc.status].label}</span>
            </li>
          ))}
        </ul>
      </div>

      {invoiceSlot}

      <AnimatePresence initial={false}>
        {notes.length > 0 ? (
          <motion.div
            className="matter-notes"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <span className="matter-section-label">
              <Scale size={14} aria-hidden="true" /> Catatan progres klien
            </span>
            {notes.map((note) => (
              <div className="monitor-note" key={note.id}>
                <strong>{note.title}</strong>
                <span>{note.createdAt}</span>
                <p>{note.body}</p>
              </div>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  )
}
