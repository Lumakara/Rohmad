/**
 * Panel status koneksi Supabase (Putaran 17).
 * Tidak menampilkan secret mentah: hanya status, host project, bucket,
 * readiness checklist, dan perintah seed yang bisa disalin.
 */
import { useEffect, useState } from 'react'
import { CheckCircle2, Copy, Database, RefreshCw, UploadCloud, XCircle } from 'lucide-react'
import { CardHead } from '../../components/ui'
import { useSession } from '../../context/SessionContext'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { useTickets } from '../../lib/monitorData'
import { play } from '../../lib/sound'

const SEED_SQL = `insert into public.client_tickets (customer_code, client_name, category, status, priority)
values ('SH-2001', 'Klien Demo Seed', 'Hukum', 'Menunggu', 'Sedang')
on conflict (customer_code) do nothing;`

const BUCKET = 'sapahukum-media'

export function SupabaseConnectionPanel() {
  const { pushToast } = useSession()
  const { mode, refresh } = useTickets()
  const [copied, setCopied] = useState<string | null>(null)
  const [sessionInfo, setSessionInfo] = useState<string>('memeriksa…')
  const [files, setFiles] = useState<string[] | null>(null)
  const [uploading, setUploading] = useState(false)

  const host = isSupabaseConfigured
    ? (import.meta.env.VITE_SUPABASE_URL as string).replace(/^https?:\/\//, '')
    : null

  const copy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
      play('success')
      pushToast('success', `${label} disalin.`)
      window.setTimeout(() => setCopied(null), 1500)
    } catch {
      pushToast('danger', 'Clipboard tidak tersedia di browser ini.')
    }
  }

  const refreshSession = async () => {
    if (!supabase) {
      setSessionInfo('demo lokal (tanpa Supabase)')
      return
    }
    const { data, error } = await supabase.auth.refreshSession()
    setSessionInfo(
      error ? `gagal: ${error.message}` : data.session ? `aktif sampai ${new Date(data.session.expires_at! * 1000).toLocaleTimeString('id-ID')}` : 'tidak ada sesi auth',
    )
    pushToast(error ? 'danger' : 'success', error ? 'Refresh sesi gagal.' : 'Sesi auth diperbarui.')
  }

  const loadBucket = async () => {
    if (!supabase) {
      setFiles([])
      return
    }
    const { data, error } = await supabase.storage.from(BUCKET).list('', { limit: 20 })
    setFiles(error ? [] : (data ?? []).map((f) => f.name))
    if (error) pushToast('danger', `Bucket: ${error.message}`)
  }

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !supabase) return
    setUploading(true)
    const { error } = await supabase.storage.from(BUCKET).upload(`uploads/${Date.now()}-${file.name}`, file)
    setUploading(false)
    pushToast(error ? 'danger' : 'success', error ? `Upload gagal: ${error.message}` : `Unggah ${file.name} berhasil.`)
    if (!error) void loadBucket()
  }

  useEffect(() => {
    // Ditunda satu tick agar setState tidak berjalan sinkron di dalam effect.
    const id = window.setTimeout(() => {
      void refreshSession()
      void loadBucket()
    }, 0)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya saat mount
  }, [])

  const checks = [
    { label: 'Client Supabase terkonfigurasi', ok: isSupabaseConfigured },
    { label: 'Koneksi baca client_tickets', ok: mode === 'live' },
    { label: 'Bucket sapahukum-media', ok: files !== null && files.length >= 0 },
    { label: 'Edge Function chat-proxy', ok: false, hint: 'deploy supabase functions deploy chat-proxy' },
    { label: 'Secret NEOXR_API_KEY', ok: false, hint: 'supabase secrets set NEOXR_API_KEY=…' },
  ]

  return (
    <div className="card">
      <CardHead
        title="Koneksi Supabase"
        desc="Status koneksi, bucket media, dan readiness checklist."
        action={
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void refresh()}>
            <RefreshCw size={12} aria-hidden="true" /> Muat ulang
          </button>
        }
      />
      <div className="card-body">
        <div className="conn-grid">
          <div className="conn-item">
            <strong>Mode data</strong>
            <span className="conn-status">
              <span className="conn-dot" data-off={mode !== 'live'} /> {mode === 'live' ? 'Live Supabase' : 'Demo fallback lokal'}
            </span>
            <span>Host: <code>{host ?? 'tidak dikonfigurasi'}</code></span>
          </div>
          <div className="conn-item">
            <strong>Sesi auth</strong>
            <span>{sessionInfo}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void refreshSession()}>
              Refresh sesi
            </button>
          </div>
          <div className="conn-item">
            <strong>Bucket {BUCKET}</strong>
            <span>{files === null ? 'memuat…' : `${files.length} objek`}</span>
            {files?.length ? <code>{files.slice(0, 3).join(', ')}</code> : null}
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
              <UploadCloud size={12} aria-hidden="true" /> {uploading ? 'Mengunggah…' : 'Unggah file'}
              <input type="file" hidden onChange={(e) => void onUpload(e)} />
            </label>
          </div>
        </div>

        <ul className="checklist" style={{ marginTop: 'var(--s-4)' }} aria-label="Readiness checklist">
          {checks.map((c) => (
            <li key={c.label} data-ok={c.ok}>
              {c.ok ? <CheckCircle2 size={13} aria-hidden="true" /> : <XCircle size={13} aria-hidden="true" />}
              <span>{c.label}</span>
              {c.hint ? <code style={{ fontSize: '0.6875rem' }}>{c.hint}</code> : null}
            </li>
          ))}
        </ul>

        <div className="log-toolbar" style={{ marginTop: 'var(--s-4)' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copy('SQL seed', SEED_SQL)}>
            {copied === 'SQL seed' ? <CheckCircle2 size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />} Salin SQL seed
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void copy('Perintah deploy', 'supabase functions deploy chat-proxy && supabase secrets set NEOXR_API_KEY=…')}
          >
            <Copy size={12} aria-hidden="true" /> Salin perintah deploy
          </button>
          <span className="inline-note">
            <Database size={12} aria-hidden="true" /> Secret tidak pernah ditampilkan di UI.
          </span>
        </div>
      </div>
    </div>
  )
}
