import { useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Activity,
  ArrowRight,
  ClipboardList,
  Gauge,
  ListChecks,
  PieChart,
  TrendingUp,
} from 'lucide-react'
import { AnimatedCounter, StaggerGrid, StaggerItem } from './MotionPrimitives'
import { SplitText } from './Bits'
import { matters } from '../data/operations'
import { serviceCategories, services } from '../data/services'
import { matterStatusMap } from '../lib/status'

const ACTIVE = ['baru', 'menunggu-konfirmasi', 'terjadwal', 'menunggu-informasi', 'dalam-penanganan']

/** 12 bulan nilai penyelesaian (ilustratif) — dipotong sesuai rentang. */
const monthlySeries = [
  { label: 'Jan', value: 2 },
  { label: 'Feb', value: 3 },
  { label: 'Mar', value: 4 },
  { label: 'Apr', value: 3 },
  { label: 'Mei', value: 5 },
  { label: 'Jun', value: 4 },
  { label: 'Jul', value: 3 },
  { label: 'Agu', value: 5 },
  { label: 'Sep', value: 4 },
  { label: 'Okt', value: 7 },
  { label: 'Nov', value: 6 },
  { label: 'Des', value: 9 },
]

const ranges = [
  { id: '1bln', label: '1bln', months: 1 },
  { id: '4bln', label: '4bln', months: 4 },
  { id: '8bln', label: '8bln', months: 8 },
  { id: '1thn', label: '1thn', months: 12 },
] as const
type RangeId = (typeof ranges)[number]['id']

const donutPalette = ['#F5DABF', '#18544F', '#8A1E29', '#E3ECEB', '#B8876A', '#6E8F8C']

const categoryOfMatter = (serviceSlug: string) =>
  services.find((s) => s.slug === serviceSlug)?.categoryId

const shortLabel = (id: string) =>
  serviceCategories.find((c) => c.id === id)?.name.split(' ')[0] ?? id

const KpiCard = ({ kpi }: { kpi: { value: number; suffix: string; label: string; icon: typeof Activity } }) => {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const [pressed, setPressed] = useState(false)
  const Icon = kpi.icon

  /* Micro-tilt: geser pointer → rotateX/rotateY kecil (maks ±6deg), flat. */
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse') return
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    if (!inside) {
      reset()
      return
    }
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--kpi-ry', `${(px * 12).toFixed(2)}deg`)
    el.style.setProperty('--kpi-rx', `${(-py * 12).toFixed(2)}deg`)
  }
  const reset = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--kpi-ry', '0deg')
    el.style.setProperty('--kpi-rx', '0deg')
  }

  return (
    <div
      ref={ref}
      className={`monitor-kpi${pressed ? ' is-pressed' : ''}`}
      tabIndex={0}
      role="group"
      aria-label={`${kpi.label}: ${kpi.value}${kpi.suffix}`}
      onPointerMove={onMove}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return
        reset()
        setPressed(false)
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onBlur={() => setPressed(false)}
    >
      <span className="monitor-kpi-icon" aria-hidden="true">
        <Icon size={15} />
      </span>
      <AnimatedCounter value={kpi.value} suffix={kpi.suffix} className="monitor-kpi-value" />
      <span>{kpi.label}</span>
    </div>
  )
}

export default function Monitor() {
  const [params, setParams] = useSearchParams()
  const reduce = useReducedMotion()
  const category = params.get('kategori') ?? 'semua'
  const statusFilter = params.get('status')

  const setQuery = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    setParams(next, { replace: true })
  }

  const filteredMatters = useMemo(
    () =>
      category === 'semua'
        ? matters
        : matters.filter((m) => categoryOfMatter(m.serviceSlug) === category),
    [category],
  )

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const m of filteredMatters) {
      const label = matterStatusMap[m.status].label
      counts.set(label, (counts.get(label) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
  }, [filteredMatters])

  const donutSegments = useMemo(() => {
    const total = statusCounts.reduce((sum, s) => sum + s.value, 0) || 1
    const radius = 54
    const circumference = 2 * Math.PI * radius
    return statusCounts
      .reduce<{ rows: { label: string; value: number; dash: string; offset: number; color: string }[]; acc: number }>(
        (state, s, i) => {
          const length = (s.value / total) * circumference
          state.rows.push({
            ...s,
            dash: `${length} ${circumference - length}`,
            offset: -state.acc,
            color: donutPalette[i % donutPalette.length],
          })
          state.acc += length
          return state
        },
        { rows: [], acc: 0 },
      )
      .rows
  }, [statusCounts])

  /** Progres rata-rata + jumlah perkara per kategori (sumber donut kategori). */
  const categoryStats = useMemo(
    () =>
      serviceCategories
        .map((cat) => {
          const list = matters.filter((m) => categoryOfMatter(m.serviceSlug) === cat.id)
          const avg = list.length
            ? Math.round(list.reduce((sum, m) => sum + m.progressPercent, 0) / list.length)
            : 0
          return { id: cat.id, label: shortLabel(cat.id), value: list.length, avg }
        })
        .filter((row) => row.value > 0),
    [],
  )

  const categoryDonut = useMemo(() => {
    const total = categoryStats.reduce((sum, s) => sum + s.value, 0) || 1
    const radius = 54
    const circumference = 2 * Math.PI * radius
    return categoryStats
      .reduce<{ rows: { id: string; label: string; value: number; avg: number; dash: string; offset: number; color: string }[]; acc: number }>(
        (state, s, i) => {
          const length = (s.value / total) * circumference
          state.rows.push({
            ...s,
            dash: `${length} ${circumference - length}`,
            offset: -state.acc,
            color: donutPalette[i % donutPalette.length],
          })
          state.acc += length
          return state
        },
        { rows: [], acc: 0 },
      )
      .rows
  }, [categoryStats])

  const categoryAvg = useMemo(
    () =>
      categoryStats.length
        ? Math.round(categoryStats.reduce((s, c) => s + c.avg, 0) / categoryStats.length)
        : 0,
    [categoryStats],
  )

  const [range, setRange] = useState<RangeId>('8bln')

  const trend = useMemo(() => {
    const months = ranges.find((r) => r.id === range)?.months ?? 8
    return monthlySeries.slice(-months)
  }, [range])

  const sparkline = useMemo(() => {
    const w = 320
    const h = 96
    const max = Math.max(...trend.map((t) => t.value), 1)
    const step = trend.length > 1 ? w / (trend.length - 1) : 0
    const points = trend.map((t, i) => ({
      x: trend.length > 1 ? i * step : w / 2,
      y: h - (t.value / max) * (h - 12) - 6,
      ...t,
    }))
    const line = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ')
    return { w, h, points, line }
  }, [trend])

  const referenceList = useMemo(() => {
    const seen = new Set<string>()
    return filteredMatters.filter((m) => {
      if (statusFilter && matterStatusMap[m.status].label !== statusFilter) return false
      if (seen.has(m.reference)) return false
      seen.add(m.reference)
      return true
    })
  }, [filteredMatters, statusFilter])

  const activeMatters = matters.filter((m) => ACTIVE.includes(m.status)).length
  const avgProgress = Math.round(
    matters.reduce((sum, m) => sum + m.progressPercent, 0) / matters.length,
  )

  const kpis = [
    { value: activeMatters, suffix: '', label: 'Perkara aktif', icon: Activity },
    { value: avgProgress, suffix: '%', label: 'Rata-rata progres', icon: Gauge },
    { value: matters.length, suffix: '', label: 'Referensi terlacak', icon: ListChecks },
  ]

  return (
    <section id="monitor" className="monitor-section" aria-labelledby="monitor-title">
      <div className="container">
        <div className="monitor-head">
          <div>
            <div className="eyebrow-block">
              <span className="eyebrow eyebrow-light">Live Progres</span>
              <p className="eyebrow-desc">Pantau progres tiap perkara dengan jelas.</p>
            </div>
            <h2 id="monitor-title" className="monitor-title">
              <SplitText text="Pantau perjalanan perkara," />{' '}
              <span>
                <SplitText text="transparan setiap tahap." delay={0.12} />
              </span>
            </h2>
          </div>
          <StaggerGrid className="monitor-kpis">
            {kpis.map((kpi) => (
              <StaggerItem key={kpi.label} className="monitor-kpi-cell">
                <KpiCard kpi={kpi} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>

        <StaggerGrid className="monitor-grid" amount={0.05}>
          {/* --- Donut distribusi status --- */}
          <StaggerItem className="monitor-panel">
            <div className="monitor-chart-card">
              <div className="monitor-chart-title">
                <PieChart size={16} aria-hidden="true" /> Live Progres
              </div>
              {statusCounts.length === 0 ? (
                <p className="monitor-empty">Belum ada perkara pada kategori ini.</p>
              ) : (
                <div className="donut-wrap">
                  <div className="donut-chart">
                    <svg viewBox="0 0 140 140" role="img" aria-label="Distribusi status perkara">
                      <circle
                        cx="70"
                        cy="70"
                        r="54"
                        fill="none"
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth="16"
                      />
                      {donutSegments.map((seg, i) => (
                        <motion.circle
                          key={seg.label}
                          cx="70"
                          cy="70"
                          r="54"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={statusFilter === seg.label ? 20 : 16}
                          strokeDasharray={seg.dash}
                          strokeDashoffset={seg.offset}
                          strokeLinecap="butt"
                          transform="rotate(-90 70 70)"
                          opacity={statusFilter && statusFilter !== seg.label ? 0.35 : 1}
                          initial={reduce ? false : { opacity: 0 }}
                          animate={{ opacity: statusFilter && statusFilter !== seg.label ? 0.35 : 1 }}
                          transition={{ duration: 0.35, delay: reduce ? 0 : i * 0.06 }}
                          style={{ cursor: 'pointer' }}
                          onClick={() =>
                            setQuery({ status: statusFilter === seg.label ? null : seg.label })
                          }
                        />
                      ))}
                    </svg>
                    <div className="donut-center">
                      <strong>{filteredMatters.length}</strong>
                      <span>perkara</span>
                    </div>
                  </div>
                  <ul className="donut-legend">
                    {donutSegments.map((seg) => {
                      const active = statusFilter === seg.label
                      return (
                        <li key={seg.label}>
                          <button
                            type="button"
                            className={`donut-legend-btn${active ? ' is-active' : ''}`}
                            aria-pressed={active}
                            onClick={() => setQuery({ status: active ? null : seg.label })}
                          >
                            <span
                              className="donut-swatch"
                              style={{ background: seg.color }}
                              aria-hidden="true"
                            />
                            {seg.label}
                            <strong>{seg.value}</strong>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              <AnimatePresence initial={false}>
                {statusFilter ? (
                  <motion.div
                    className="monitor-refs"
                    initial={reduce ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={reduce ? undefined : { opacity: 0, height: 0 }}
                  >
                    {referenceList.length === 0 ? (
                      <p className="monitor-empty">Tidak ada referensi dengan status ini.</p>
                    ) : (
                      referenceList.map((m) => (
                        <Link key={m.reference} className="quickref" to="/profil">
                          {m.reference}
                        </Link>
                      ))
                    )}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* --- Tren penyelesaian dengan filter rentang --- */}
            <div className="monitor-chart-card">
              <div className="monitor-chart-title">
                <TrendingUp size={16} aria-hidden="true" /> Tren penyelesaian bulanan
                <div className="trend-ranges" role="group" aria-label="Rentang grafik tren">
                  {ranges.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className={`trend-range${range === r.id ? ' is-active' : ''}`}
                      aria-pressed={range === r.id}
                      onClick={() => setRange(r.id)}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="spark-wrap">
                <svg
                  viewBox={`0 0 ${sparkline.w} ${sparkline.h}`}
                  className="spark-svg"
                  role="img"
                  aria-label={`Tren penyelesaian perkara ${range === '1thn' ? '12' : range.replace('bln', '')} bulan terakhir`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.path
                      key={range}
                      d={sparkline.line}
                      fill="none"
                      stroke="var(--cream, #f5dabf)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      initial={reduce ? false : { opacity: 0, pathLength: 0 }}
                      animate={{ opacity: 1, pathLength: 1 }}
                      exit={reduce ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.55, ease: [0.2, 0.6, 0.25, 1] }}
                    />
                  </AnimatePresence>
                  {sparkline.points.map((p, i) => (
                    <motion.circle
                      key={`${range}-${p.label}`}
                      cx={p.x}
                      cy={p.y}
                      r="3"
                      fill="#F5DABF"
                      initial={reduce ? false : { opacity: 0, scale: 0.4 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: reduce ? 0 : 0.1 + i * 0.04 }}
                    />
                  ))}
                </svg>
                <div className="spark-axis" aria-hidden="true">
                  {trend.map((t) => (
                    <span key={t.label}>{t.label}</span>
                  ))}
                </div>
              </div>
            </div>
          </StaggerItem>

          {/* --- Donut progres per kategori + CTA cek status --- */}
          <StaggerItem className="monitor-panel">
            <div className="monitor-chart-card monitor-chart-tall">
              <div className="monitor-chart-title">
                <Gauge size={16} aria-hidden="true" /> Progres per kategori
              </div>
              {categoryDonut.length === 0 ? (
                <p className="monitor-empty">Belum ada perkara pada kategori ini.</p>
              ) : (
                <div className="donut-wrap">
                  <div className="donut-chart">
                    <svg viewBox="0 0 140 140" role="img" aria-label="Progres rata-rata per kategori">
                      <circle
                        cx="70"
                        cy="70"
                        r="54"
                        fill="none"
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth="16"
                      />
                      {categoryDonut.map((seg, i) => (
                        <motion.circle
                          key={seg.id}
                          cx="70"
                          cy="70"
                          r="54"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={category === seg.id ? 20 : 16}
                          strokeDasharray={seg.dash}
                          strokeDashoffset={seg.offset}
                          strokeLinecap="butt"
                          transform="rotate(-90 70 70)"
                          opacity={category !== 'semua' && category !== seg.id ? 0.32 : 1}
                          initial={reduce ? false : { opacity: 0 }}
                          animate={{ opacity: category !== 'semua' && category !== seg.id ? 0.32 : 1 }}
                          transition={{ duration: 0.3, delay: reduce ? 0 : i * 0.06 }}
                          style={{ cursor: 'pointer' }}
                          onClick={() =>
                            setQuery({ kategori: category === seg.id ? null : seg.id })
                          }
                        />
                      ))}
                    </svg>
                    <div className="donut-center">
                      <strong>{categoryAvg}%</strong>
                      <span>rata-rata</span>
                    </div>
                  </div>
                  <ul className="donut-legend">
                    {categoryDonut.map((seg) => {
                      const active = category === seg.id
                      return (
                        <li key={seg.id}>
                          <button
                            type="button"
                            className={`donut-legend-btn${active ? ' is-active' : ''}`}
                            aria-pressed={active}
                            onClick={() => setQuery({ kategori: active ? null : seg.id })}
                          >
                            <span
                              className="donut-swatch"
                              style={{ background: seg.color }}
                              aria-hidden="true"
                            />
                            {seg.label}
                            <strong>{seg.avg}%</strong>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </div>

            <div className="monitor-cta-card">
              <span className="monitor-cta-mark" aria-hidden="true">
                <ClipboardList size={22} />
              </span>
              <h3>Lacak Status Anda</h3>
              <p>
                Timeline tahapan, status dokumen, dan jadwal berikutnya ada di Portal Klien Anda.
              </p>
              <Link className="btn btn-cta btn-block" to="/profil">
                Buka Portal Klien <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </StaggerItem>
        </StaggerGrid>

        <p className="monitor-footnote">
          <span className="monitor-footnote-dot" aria-hidden="true" /> Area publik hanya menampilkan
          ringkasan yang telah disetujui.
        </p>
      </div>
    </section>
  )
}
