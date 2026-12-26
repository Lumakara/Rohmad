/**
 * Status koneksi data (Putaran 20B): Live / Polling / Demo.
 * - Live: Supabase Realtime (postgres_changes) aktif.
 * - Polling: tanpa realtime; data ditarik berkala, berhenti saat tab tersembunyi.
 * - Demo: Supabase tidak dikonfigurasi, memakai seed lokal.
 */
import type { RealtimeState } from '../../lib/monitorData'

const LABEL: Record<RealtimeState, { text: string; hint: string }> = {
  live: { text: 'Live', hint: 'Perubahan data langsung tersinkron via Supabase Realtime.' },
  polling: { text: 'Polling', hint: 'Realtime belum aktif; data ditarik berkala (pause saat tab tersembunyi).' },
  demo: { text: 'Demo', hint: 'Supabase belum dikonfigurasi; memakai data contoh lokal.' },
}

export function RealtimeBadge({ state }: { state: RealtimeState }) {
  const meta = LABEL[state]
  return (
    <span className="conn-status realtime-badge" data-state={state} title={meta.hint}>
      <span className="conn-dot" data-off={state !== 'live'} />
      {meta.text}
      <span className="visually-hidden"> — {meta.hint}</span>
    </span>
  )
}
