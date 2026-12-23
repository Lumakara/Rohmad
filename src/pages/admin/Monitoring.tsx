/**
 * Monitoring ultra (Putaran 17).
 * - Telemetry card per provider: sparkline, p95/avg, error rate, fallback,
 *   kill-switch, ping manual + interval auto (30d / 1m / 5m / off).
 * - Log inspector: filter status, provider, cari pesan error, export JSON/CSV.
 * - Chat logs + masking privasi + topik populer + rasio fallback + transkrip.
 * - Grafik flat collapsible (SVG) + KPI strip collapsible.
 * - Hybrid tiket (tabel/kanban) + drawer.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, ChevronDown, Download, RefreshCw, Zap } from 'lucide-react'
import { AdminHead } from './shared'
import { Badge } from '../../components/ui'
import { BarChart, Collapsible, KpiStrip, Sparkline } from '../../components/admin/AdminWidgets'
import { TicketHybridPanel } from '../../components/admin/TicketHybridPanel'
import { RealtimeBadge } from '../../components/admin/RealtimeBadge'
import {
  NEOXR_FALLBACK,
  NEOXR_PRIMARY,
  maskSensitive,
  providerStats,
  readChatLogs,
  readHealthRows,
  runHealthCheck,
  summarizeHealth,
  useProviderToggles,
  useTickets,
  type ApiHealthRow,
} from '../../lib/monitorData'
import { play } from '../../lib/sound'

type Interval = '30d' | '1m' | '5m' | 'off'
const INTERVAL_MS: Record<Interval, number | null> = { '30d': 30_000, '1m': 60_000, '5m': 300_000, off: null }
const INTERVAL_KEY = 'sapahukum:ping-interval'

const providerLabel = (p: ApiHealthRow['provider']) => (p === 'gemini_chat' ? 'Gemini Chat' : 'Chat GPT-3')

export default function AdminMonitoring() {
  const [health, setHealth] = useState<ApiHealthRow[]>(() => readHealthRows())
  const [checking, setChecking] = useState(false)
  const [interval, setInterval_] = useState<Interval>(() => (localStorage.getItem(INTERVAL_KEY) as Interval) || '1m')
  const [kpiCollapsed, setKpiCollapsed] = useState(false)
  const [logStatus, setLogStatus] = useState<'semua' | '200' | 'error'>('semua')
  const [logProvider, setLogProvider] = useState<'semua' | ApiHealthRow['provider']>('semua')
  const [logQuery, setLogQuery] = useState('')
  const [chatQuery, setChatQuery] = useState('')
  const [transcript, setTranscript] = useState<string | null>(null)
  const { toggles, toggle } = useProviderToggles()
  const { realtimeState } = useTickets()

  const summary = useMemo(() => summarizeHealth(health), [health])
  const logs = useMemo(() => readChatLogs(), [health]) // eslint-disable-line react-hooks/exhaustive-deps -- log dibaca ulang tiap health berubah

  const latencyByProvider = useMemo(
    () => ({
      gemini_chat: health.filter((h) => h.provider === 'gemini_chat').slice(0, 12).map((h) => h.latencyMs ?? 0).reverse(),
      chatgpt_3: health.filter((h) => h.provider === 'chatgpt_3').slice(0, 12).map((h) => h.latencyMs ?? 0).reverse(),
    }),
    [health],
  )

  const statusDist = useMemo(() => {
    const map: Record<string, number> = {}
    for (const r of health) {
      const k = r.httpStatus !== 200 || r.errorMessage ? 'error' : '200'
      map[k] = (map[k] ?? 0) + 1
    }
    return Object.entries(map).map(([label, value]) => ({ label, value }))
  }, [health])

  const check = useCallback(async (silent = false) => {
    setChecking(true)
    if (!silent) play('click')
    await runHealthCheck()
    setHealth(readHealthRows())
    setChecking(false)
    if (!silent) play('success')
  }, [])

  /* Auto ping sesuai interval; berhenti saat tab tidak terlihat. */
  useEffect(() => {
    const ms = INTERVAL_MS[interval]
    if (!ms) return
    const tick = () => {
      if (document.visibilityState !== 'visible') return
      void check(true)
    }
    const first = window.setTimeout(tick, 0)
    const id = window.setInterval(tick, ms)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(id)
    }
  }, [interval, check])

  const setIntervalSafe = (next: Interval) => {
    setInterval_(next)
    try {
      localStorage.setItem(INTERVAL_KEY, next)
    } catch {
      /* diabaikan */
    }
  }

  /* Log inspector: baris health + filter. */
  const filteredHealth = useMemo(() => {
    const q = logQuery.trim().toLowerCase()
    return health.filter((r) => {
      const isErr = r.httpStatus !== 200 || Boolean(r.errorMessage)
      if (logStatus === '200' && isErr) return false
      if (logStatus === 'error' && !isErr) return false
      if (logProvider !== 'semua' && r.provider !== logProvider) return false
      if (q && !`${r.errorMessage ?? ''} ${r.httpStatus ?? ''} ${r.provider}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [health, logStatus, logProvider, logQuery])

  const exportLogs = (format: 'json' | 'csv') => {
    const rows = filteredHealth
    let blob: Blob
    let ext: string
    if (format === 'json') {
      blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' })
      ext = 'json'
    } else {
      const head = 'id,provider,httpStatus,latencyMs,isFallback,errorMessage,checkedAt'
      const body = rows
        .map((r) =>
          [r.id, r.provider, r.httpStatus ?? '', r.latencyMs ?? '', r.isFallback, JSON.stringify(r.errorMessage ?? ''), r.checkedAt].join(','),
        )
        .join('\n')
      blob = new Blob([`${head}\n${body}`], { type: 'text/csv' })
      ext = 'csv'
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `api-health-${new Date().toISOString().slice(0, 10)}.${ext}`
    a.click()
    URL.revokeObjectURL(url)
    play('success')
  }

  const chatFiltered = useMemo(() => {
    const q = chatQuery.trim().toLowerCase()
    return logs.filter((l) => !q || l.question.toLowerCase().includes(q))
  }, [logs, chatQuery])

  const topTopics = useMemo(() => {
    const words = ['waris', 'cerai', 'kontrak', 'tanah', 'pidana', 'utang', 'perusahaan', 'somasi', 'tenaga kerja']
    return words
      .map((w) => ({ label: w, value: logs.filter((l) => l.question.toLowerCase().includes(w)).length }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5)
  }, [logs])

  const fallbackRatio = logs.length ? Math.round((logs.filter((l) => l.isFallback).length / logs.length) * 100) : null

  return (
    <div className="admin-page">
      <AdminHead title="Monitoring" desc="Telemetri endpoint AI, log, chat, dan tiket klien dalam satu layar.">
        <RealtimeBadge state={realtimeState} />
        <div className="seg" role="group" aria-label="Interval ping otomatis">
          {(['30d', '1m', '5m', 'off'] as Interval[]).map((i) => (
            <button key={i} type="button" aria-pressed={interval === i} onClick={() => setIntervalSafe(i)}>
              {i === 'off' ? 'Off' : i}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-cta btn-sm" onClick={() => void check(false)} disabled={checking}>
          <RefreshCw size={14} className={checking ? 'spin' : undefined} aria-hidden="true" />
          {checking ? 'Memeriksa…' : 'Ping manual'}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          aria-expanded={!kpiCollapsed}
          onClick={() => setKpiCollapsed((v) => !v)}
        >
          <ChevronDown size={13} aria-hidden="true" /> KPI
        </button>
      </AdminHead>

      <KpiStrip
        collapsed={kpiCollapsed}
        cells={[
          { label: 'Uptime', value: summary.uptime === null ? '—' : `${summary.uptime}%`, hint: `${summary.total} pemeriksaan` },
          { label: 'Latensi p95', value: summary.p95Latency === null ? '—' : `${summary.p95Latency} ms`, hint: `rata-rata ${summary.avgLatency ?? '—'} ms` },
          { label: 'Error rate', value: summary.errorRate === null ? '—' : `${summary.errorRate}%`, hint: 'semua provider' },
          { label: 'Fallback', value: String(summary.fallbackCount), hint: `${summary.fallbackRate ?? 0}% dari total` },
        ]}
      />

      <div className="telemetry-grid">
        {(['gemini_chat', 'chatgpt_3'] as const).map((key) => {
          const stats = providerStats(health, key)
          const isPrimary = key === 'gemini_chat'
          const on = toggles[key]
          return (
            <article className="telemetry-card" key={key} data-degraded={!on || (stats.errorRate ?? 0) > 0}>
              <div className="telemetry-head">
                <div>
                  <h3>
                    {providerLabel(key)} {isPrimary ? '(primary)' : '(fallback)'}
                  </h3>
                  <span className="telemetry-url">{isPrimary ? NEOXR_PRIMARY : NEOXR_FALLBACK}</span>
                </div>
                <Badge tone={!on ? 'off' : (stats.errorRate ?? 0) > 0 ? 'wait' : 'done'}>
                  {!on ? 'Dimatikan' : (stats.errorRate ?? 0) > 0 ? 'Degraded' : 'Aktif'}
                </Badge>
              </div>
              <Sparkline values={stats.spark} label={`Sparkline latensi ${providerLabel(key)}`} />
              <dl className="telemetry-stats">
                <div>
                  <dt>p95</dt>
                  <dd>{stats.p95 ?? '—'}</dd>
                </div>
                <div>
                  <dt>avg</dt>
                  <dd>{stats.avg ?? '—'}</dd>
                </div>
                <div>
                  <dt>error</dt>
                  <dd>{stats.errorRate ?? '—'}%</dd>
                </div>
                <div>
                  <dt>fallback</dt>
                  <dd>{stats.fallback}</dd>
                </div>
              </dl>
              <div className="telemetry-row">
                <label className="monitor-toggle" style={{ margin: 0 }}>
                  <span>Kill-switch</span>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggle(key)}
                    aria-label={`${on ? 'Nonaktifkan' : 'Aktifkan'} ${providerLabel(key)}`}
                  />
                  <span className="monitor-toggle-track" aria-hidden="true" />
                </label>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void check(false)}>
                  <Zap size={11} aria-hidden="true" /> Ping
                </button>
              </div>
              {stats.lastError ? (
                <p className="monitor-error">
                  <AlertTriangle size={12} aria-hidden="true" /> {stats.lastError}
                </p>
              ) : (
                <p className="monitor-hint">
                  {isPrimary ? 'Dipakai lebih dulu; fallback otomatis bila error/timeout.' : 'Hanya dipanggil bila primary gagal.'}
                </p>
              )}
            </article>
          )
        })}
      </div>

      <Collapsible title="Grafik flat: latensi API per provider">
        <BarChart
          data={(latencyByProvider.gemini_chat.length ? latencyByProvider.gemini_chat : [0]).map((v, i) => ({
            label: `#${i + 1}`,
            value: v,
          }))}
          alt={(latencyByProvider.chatgpt_3.length ? latencyByProvider.chatgpt_3 : [0]).map((v) => ({ label: 'fb', value: v }))}
          label="Perbandingan latensi Gemini Chat dan Chat GPT-3"
          unit=" ms"
        />
        <div className="chart-legend">
          <span>Gemini Chat</span>
          <span className="alt">Chat GPT-3</span>
        </div>
      </Collapsible>

      <Collapsible title="Distribusi status HTTP pemeriksaan" defaultOpen={false}>
        <BarChart data={statusDist} label="Distribusi status HTTP" />
      </Collapsible>

      <section className="card monitor-panel">
        <header className="card-head">
          <h3>
            <Activity size={15} aria-hidden="true" /> Log inspector
          </h3>
        </header>
        <div className="log-inspector">
          <div className="log-toolbar">
            <select aria-label="Filter status" value={logStatus} onChange={(e) => setLogStatus(e.target.value as typeof logStatus)}>
              <option value="semua">Semua status</option>
              <option value="200">HTTP 200</option>
              <option value="error">Error / non-200</option>
            </select>
            <select
              aria-label="Filter provider"
              value={logProvider}
              onChange={(e) => setLogProvider(e.target.value as typeof logProvider)}
            >
              <option value="semua">Semua provider</option>
              <option value="gemini_chat">Gemini Chat</option>
              <option value="chatgpt_3">Chat GPT-3</option>
            </select>
            <input
              type="search"
              placeholder="Cari pesan error…"
              aria-label="Cari pesan error"
              value={logQuery}
              onChange={(e) => setLogQuery(e.target.value)}
            />
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => exportLogs('json')}>
              <Download size={11} aria-hidden="true" /> JSON
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => exportLogs('csv')}>
              <Download size={11} aria-hidden="true" /> CSV
            </button>
          </div>
          <div className="admin-table-wrap">
            <table className="log-table">
              <thead>
                <tr>
                  <th scope="col">Waktu</th>
                  <th scope="col">Provider</th>
                  <th scope="col">Status</th>
                  <th scope="col">Latensi</th>
                  <th scope="col">Pesan</th>
                </tr>
              </thead>
              <tbody>
                {filteredHealth.slice(0, 40).map((r) => (
                  <tr key={r.id}>
                    <td className="mono">{new Date(r.checkedAt).toLocaleTimeString('id-ID')}</td>
                    <td>{providerLabel(r.provider)}</td>
                    <td className={r.httpStatus === 200 && !r.errorMessage ? 'log-status-200' : 'log-status-err'}>
                      {r.httpStatus ?? 'ERR'}
                    </td>
                    <td>{r.latencyMs ?? '—'} ms</td>
                    <td>{r.errorMessage ?? (r.isFallback ? 'fallback' : 'ok')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filteredHealth.length ? <p className="empty-note">Belum ada log yang cocok.</p> : null}
          </div>
        </div>
      </section>

      <section className="card monitor-panel">
        <header className="card-head">
          <h3>Chat logs & privasi</h3>
          <span className="mono" style={{ fontSize: 'var(--text-xs)' }}>
            fallback {fallbackRatio === null ? '—' : `${fallbackRatio}%`}
          </span>
        </header>
        <div className="log-toolbar" style={{ marginBottom: 'var(--s-3)' }}>
          <input
            type="search"
            placeholder="Cari pertanyaan…"
            aria-label="Cari pertanyaan chat"
            value={chatQuery}
            onChange={(e) => setChatQuery(e.target.value)}
          />
        </div>
        {topTopics.length ? (
          <div className="chart-legend" style={{ marginBottom: 'var(--s-3)' }}>
            {topTopics.map((t) => (
              <span key={t.label}>
                {t.label} · {t.value}
              </span>
            ))}
          </div>
        ) : null}
        {chatFiltered.length ? (
          <div className="admin-table-wrap">
            <table className="log-table">
              <thead>
                <tr>
                  <th scope="col">Waktu</th>
                  <th scope="col">Pertanyaan (masked)</th>
                  <th scope="col">Provider</th>
                  <th scope="col">Latensi</th>
                  <th scope="col" />
                </tr>
              </thead>
              <tbody>
                {chatFiltered.slice(0, 20).map((l) => (
                  <tr key={l.id}>
                    <td className="mono">{new Date(l.createdAt).toLocaleTimeString('id-ID')}</td>
                    <td>{maskSensitive(l.question)}</td>
                    <td>
                      {l.provider ?? 'Lokal'} {l.isFallback ? <Badge tone="wait">fallback</Badge> : null}
                    </td>
                    <td>{l.latencyMs ?? '—'} ms</td>
                    <td>
                      <button type="button" className="btn-link" onClick={() => setTranscript(l.question)}>
                        transkrip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-note">Belum ada log chat. Terisi otomatis saat pengunjung memakai chatbot.</p>
        )}
      </section>

      {transcript ? (
        <>
          <div className="drawer-backdrop" onClick={() => setTranscript(null)} aria-hidden="true" />
          <aside className="drawer" role="dialog" aria-modal="true" aria-label="Transkrip chat">
            <div className="drawer-head">
              <h3>Transkrip</h3>
              <button type="button" className="btn-icon" aria-label="Tutup transkrip" onClick={() => setTranscript(null)}>
                ✕
              </button>
            </div>
            <div className="drawer-body">
              <p style={{ whiteSpace: 'pre-wrap' }}>{transcript}</p>
              <p className="monitor-hint">Tampilan admin menampilkan teks asli; halaman publik memakai masking.</p>
            </div>
          </aside>
        </>
      ) : null}

      <TicketHybridPanel />
    </div>
  )
}
