import { useState } from 'react'
import { Bot } from 'lucide-react'
import { Alert, CardHead, Field } from '../../components/ui'
import { useSession } from '../../context/SessionContext'
import { demoRoles } from '../../data/team'
import { canWrite } from '../../lib/roles'
import { AdminHead, RoleGate } from './shared'
import { SupabaseConnectionPanel } from '../../components/admin/SupabaseConnectionPanel'

interface ToggleDef {
  id: string
  label: string
  hint: string
  defaultOn: boolean
}

const publicToggles: ToggleDef[] = [
  {
    id: 'layanan',
    label: 'Katalog layanan publik',
    hint: 'Menampilkan halaman katalog dan detail layanan.',
    defaultOn: true,
  },
  {
    id: 'konsultasi',
    label: 'Form konsultasi awal',
    hint: 'Menerima permintaan konsultasi tanpa akun.',
    defaultOn: true,
  },
  {
    id: 'monitoring',
    label: 'Pemantauan progres publik',
    hint: 'Panel pemantauan progres di beranda.',
    defaultOn: true,
  },
  {
    id: 'artikel',
    label: 'Artikel edukasi',
    hint: 'Artikel edukasi umum yang tayang di situs publik.',
    defaultOn: true,
  },
]

export default function AdminSettings() {
  const { pushToast } = useSession()
  const [toggles, setToggles] = useState<Record<string, boolean>>(
    Object.fromEntries(publicToggles.map((t) => [t.id, t.defaultOn])),
  )
  const [info, setInfo] = useState({
    displayName: 'SapaHukum',
    tagline: 'Kantor hukum & layanan digital',
    whatsapp: '',
    email: '',
    address: '',
  })
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    pushToast('info', 'Pengaturan disimpan pada sesi ini.')
  }

  return (
    <>
      <AdminHead
        title="Pengaturan"
        desc="Konfigurasi tampilan publik, informasi kantor, dan koneksi asisten CS AI."
      />

      <RoleGate roles={['super-admin']} module="pengaturan">
        <Alert tone="warn" title="Informasi kontak menunggu persetujuan pemilik produk">
          Alamat, email, nomor telepon, dan nomor WhatsApp resmi perlu konfirmasi sebelum
          dipublikasikan sebagai kontak layanan.
        </Alert>

        <div className="settings-split" style={{ marginTop: 'var(--s-5)' }}>
          <div className="stack-sm">
            <form className="card card-pad" onSubmit={save} noValidate>
              <CardHead title="Informasi dasar" desc="Dipakai pada header, footer, dan metadata." />
              <div style={{ marginTop: 'var(--s-4)' }} className="stack-sm">
                <Field id="set-name" label="Nama tampilan">
                  <input
                    id="set-name"
                    className="input"
                    value={info.displayName}
                    onChange={(e) => setInfo((f) => ({ ...f, displayName: e.target.value }))}
                  />
                </Field>
                <Field id="set-tagline" label="Tagline">
                  <input
                    id="set-tagline"
                    className="input"
                    value={info.tagline}
                    onChange={(e) => setInfo((f) => ({ ...f, tagline: e.target.value }))}
                  />
                </Field>
                <div className="form-row">
                  <Field id="set-wa" label="Nomor WhatsApp" hint="Isi setelah nomor resmi disetujui.">
                    <input
                      id="set-wa"
                      className="input"
                      value={info.whatsapp}
                      placeholder="+62 8xx-xxxx-xxxx"
                      onChange={(e) => setInfo((f) => ({ ...f, whatsapp: e.target.value }))}
                    />
                  </Field>
                  <Field id="set-email" label="Email resmi">
                    <input
                      id="set-email"
                      className="input"
                      type="email"
                      value={info.email}
                      placeholder="kontak@sapahukum.id"
                      onChange={(e) => setInfo((f) => ({ ...f, email: e.target.value }))}
                    />
                  </Field>
                </div>
                <Field id="set-address" label="Alamat kantor">
                  <textarea
                    id="set-address"
                    className="textarea"
                    value={info.address}
                    placeholder="Alamat kantor resmi"
                    onChange={(e) => setInfo((f) => ({ ...f, address: e.target.value }))}
                  />
                </Field>
                <div className="cluster">
                  <button className="btn btn-cta" type="submit">
                    Simpan pengaturan
                  </button>
                </div>
              </div>
            </form>

            <div className="card card-pad">
              <CardHead
                title="Asisten CS AI"
                desc="Koneksi AI dikelola di server (Neoxr via Edge Function chat-proxy), bukan di browser."
                action={
                  <span className="ai-status is-ready" aria-live="polite">
                    <Bot size={13} aria-hidden="true" />
                    Terhubung via Neoxr
                  </span>
                }
              />
              <div className="stack-sm" style={{ marginTop: 'var(--s-4)' }}>
                <p className="inline-note">
                  Base URL, API key, dan model tidak perlu diisi di sini. Kredensial hanya ada di
                  server; chat publik memanggil Edge Function <code>chat-proxy</code>.
                </p>
                <p className="inline-note">
                  Bila proxy Neoxr gagal atau belum ter-deploy, chat tetap menjawab dari panduan
                  internal layanan SapaHukum.
                </p>
              </div>
            </div>
          </div>

          <div className="stack-sm">
            <SupabaseConnectionPanel />
            <div className="card">
              <CardHead title="Modul publik" desc="Aktifkan atau nonaktifkan modul pada sesi ini." />
              <div className="card-body stack-sm">
                {publicToggles.map((t) => (
                  <label key={t.id} className="check" style={{ alignItems: 'flex-start' }}>
                    <input
                      type="checkbox"
                      checked={toggles[t.id]}
                      onChange={(e) => {
                        const checked = e.target.checked
                        setToggles((prev) => ({ ...prev, [t.id]: checked }))
                        pushToast('info', `${t.label} ${checked ? 'diaktifkan' : 'dinonaktifkan'}.`)
                      }}
                    />
                    <span>
                      <strong>{t.label}</strong>
                      <br />
                      <span className="inline-note">{t.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="card">
              <CardHead title="Matriks role" desc="Pembagian wewenang modul internal." />
              <div className="card-body stack-sm">
                {demoRoles.map((r) => (
                  <div key={r.id}>
                    <strong>{r.label}</strong>
                    <p className="inline-note">
                      {[
                        'permintaan',
                        'klien',
                        'perkara',
                        'penugasan',
                        'jadwal',
                        'pembayaran',
                        'konten',
                        'tim',
                        'pengaturan',
                      ]
                        .filter((mod) => canWrite(r.id, mod))
                        .join(', ')}
                    </p>
                  </div>
                ))}
                <p className="inline-note">
                  Izin pada sistem produksi wajib ditegakkan di server, bukan hanya dari tampilan
                  menu.
                </p>
              </div>
            </div>
          </div>
        </div>
      </RoleGate>
    </>
  )
}
