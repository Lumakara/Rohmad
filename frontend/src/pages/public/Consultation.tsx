import { useState } from 'react'
import { ArrowRight, CalendarClock, Check, FileText, MessageCircle, PenLine, Wallet } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert, Field } from '../../components/ui'
import { PillTabs } from '../../components/MotionPrimitives'
import { estimateDuration } from '../../lib/services'
import { serviceCategories, serviceBySlug, services } from '../../data/services'
import { formatIdr, t } from '../../lib/i18n'
import { useSession } from '../../context/SessionContext'
import { hasSensitiveHint, isBlank, minLen, type Errors } from '../../lib/validation'
import { submitConsultation } from '../../lib/consultation'
import { Seo } from '../../components/Seo'

type Channel = 'formulir' | 'whatsapp' | 'booking'

const channels: { id: Channel; title: string; body: string; icon: typeof PenLine; note: string }[] = [
  {
    id: 'formulir',
    title: 'Formulir Online',
    body: 'Isi informasi kontak minimum dan kategori kebutuhan. Admin menindaklanjuti melalui kontak yang Anda berikan.',
    icon: PenLine,
    note: 'Admin meninjau ringkasan Anda dan menghubungi melalui kontak yang diberikan.',
  },
  {
    id: 'booking',
    title: 'Booking Jadwal',
    body: 'Pilih slot konsultasi awal yang tersedia. Tim mengonfirmasi jadwal sebelum pertemuan.',
    icon: CalendarClock,
    note: 'Konfirmasi jadwal dikirim tim admin setelah slot ditinjau.',
  },
  {
    id: 'whatsapp',
    title: 'WhatsApp',
    body: 'Alur percakapan singkat untuk pertanyaan awal sebelum konsultasi resmi.',
    icon: MessageCircle,
    note: 'Nomor WhatsApp resmi dikonfirmasi melalui halaman kontak.',
  },
]

const timeframes = ['Secepatnya', 'Dalam 1–2 minggu', 'Dalam 1 bulan', 'Belum ada tenggat']

export default function Consultation() {
  const [params] = useSearchParams()
  const preselected = params.get('layanan')
  const preselectedService = preselected ? serviceBySlug(preselected) : undefined

  const { clientSignedIn, pushToast } = useSession()

  const [channel, setChannel] = useState<Channel>('formulir')
  const [submitted, setSubmitted] = useState<{ reference: string; channel: Channel } | null>(null)
  const [sending, setSending] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [serviceSlug, setServiceSlug] = useState(preselectedService?.slug ?? '')
  const [form, setForm] = useState({
    name: '',
    contact: '',
    category: preselectedService?.categoryId ?? '',
    timeframe: '',
    summary: preselectedService
      ? `Ingin berkonsultasi mengenai ${preselectedService.title.toLowerCase()}.`
      : '',
    consent: false,
  })

  const activeChannel = channels.find((c) => c.id === channel)!
  const activeService = serviceSlug ? serviceBySlug(serviceSlug) : undefined

  /** ?layanan=: pilih layanan di formulir tanpa mengisi ulang dari nol. */
  const pickService = (slug: string) => {
    setServiceSlug(slug)
    const svc = serviceBySlug(slug)
    if (!svc) return
    setForm((prev) => ({
      ...prev,
      category: svc.categoryId,
      summary: `Ingin berkonsultasi mengenai ${svc.title.toLowerCase()}.`,
    }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next.category
      delete next.summary
      return next
    })
  }

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!prev[key as string]) return prev
      const next = { ...prev }
      delete next[key as string]
      return next
    })
  }

  const validate = () => {
    const next: Errors = {}
    if (isBlank(form.name)) next.name = 'Nama panggilan wajib diisi.'
    else if (!minLen(form.name, 2)) next.name = 'Nama terlalu pendek.'

    if (isBlank(form.contact)) next.contact = 'Kontak wajib diisi agar admin dapat menindaklanjuti.'
    else if (!minLen(form.contact, 6)) next.contact = 'Kontak terlalu pendek.'

    if (!form.category) next.category = 'Pilih kategori kebutuhan.'

    if (isBlank(form.summary)) next.summary = 'Ceritakan singkat situasi Anda.'
    else if (!minLen(form.summary, 20))
      next.summary = 'Tambahkan sedikit konteks (minimal 20 karakter).'
    else if (hasSensitiveHint(form.summary))
      next.summary =
        'Mohon tidak mencantumkan NIK, nomor rekening, atau kata sandi pada tahap awal.'

    if (!form.consent) next.consent = 'Konfirmasi bahwa Anda memahami ketentuan prototype.'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) {
      pushToast('danger', 'Formulir belum lengkap. Periksa kolom yang ditandai.')
      return
    }
    if (sending) return
    setSending(true)
    /* Referensi acak, bukan berurutan: tidak bisa ditebak dari nomor sebelumnya. */
    const reference = `KON-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`
    const res = await submitConsultation({
      reference,
      name: form.name,
      contact: form.contact,
      channel,
      categoryId: form.category,
      situation: form.summary,
      timeframe: form.timeframe,
    })
    setSending(false)
    if (!res.ok) {
      pushToast('danger', `Permintaan gagal dikirim: ${res.error}`)
      return
    }
    setSubmitted({ reference: res.reference, channel })
    pushToast('success', `Permintaan konsultasi tercatat dengan referensi ${res.reference}.`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const ActiveIcon = activeChannel.icon

  return (
    <>
      <Seo
        title="Ajukan konsultasi awal"
        description="Mulai dari cerita singkat: isi informasi kontak minimum dan kategori kebutuhan. Tidak perlu akun, tidak perlu mengunggah dokumen."
        path="/konsultasi"
      />
      <div className="page-hero">
        <div className="container">
          <div className="page-hero-bg" style={{ backgroundImage: 'url(/media/b-h2.webp)' }} />
          <span className="eyebrow">Konsultasi awal</span>
          <h1 style={{ marginTop: 'var(--s-3)' }}>Mulai dari cerita singkat, bukan dokumen</h1>
          <p className="lead">
            Tahap awal ini hanya meminta informasi kontak minimum dan kategori kebutuhan. Tidak perlu
            akun, tidak perlu mengunggah dokumen, dan jangan menuliskan data sensitif.
          </p>
        </div>
      </div>

      <section className="section-tight">
        <div className="container">
          {!clientSignedIn ? (
            <div className="login-gate-wrap">
              <div className="card card-pad login-gate">
                <span className="eyebrow">Akses konsultasi</span>
                <h2 style={{ marginTop: 'var(--s-3)' }}>Masuk untuk mengajukan konsultasi</h2>
                <p className="text-soft" style={{ marginTop: 'var(--s-3)' }}>
                  Konsultasi awal tersedia untuk pengguna portal. Masuk atau daftar untuk
                  menyimpan riwayat permintaan dan memantau progres.
                </p>
                <div className="cluster" style={{ marginTop: 'var(--s-5)', gap: 'var(--s-3)' }}>
                  <Link className="btn btn-cta btn-lg" to="/masuk">
                    Masuk ke portal
                  </Link>
                  <Link className="btn btn-secondary btn-lg" to="/masuk?mode=daftar">
                    Buat akun baru
                  </Link>
                </div>
              </div>
            </div>
          ) : submitted ? (
            <div className="form-narrow">
              <div className="card card-pad">
                <span className="eyebrow">Permintaan diterima</span>
                <h2 style={{ marginTop: 'var(--s-3)', fontSize: 'var(--text-xl)' }}>
                  Permintaan konsultasi Anda sudah tercatat
                </h2>
                <p className="text-soft" style={{ marginTop: 'var(--s-3)' }}>
                  Nomor referensi Anda: <strong className="mono">{submitted.reference}</strong>.
                  Simpan nomor ini untuk menanyakan perkembangan permintaan Anda.
                </p>
                <dl className="detail-list" style={{ marginTop: 'var(--s-5)' }}>
                  <div>
                    <dt>Jalur</dt>
                    <dd>{channels.find((c) => c.id === submitted.channel)?.title}</dd>
                  </div>
                  <div>
                    <dt>Langkah berikutnya</dt>
                    <dd>
                      Admin pelayanan meninjau ringkasan Anda dan menghubungi melalui kontak yang
                      diberikan dalam 1 hari kerja.
                    </dd>
                  </div>
                  <div>
                    <dt>Pada tahap ini</dt>
                    <dd>
                      Anda belum perlu mengunggah dokumen apa pun. Tim akan meminta dokumen hanya
                      setelah kebutuhan Anda ditinjau.
                    </dd>
                  </div>
                </dl>
                <div className="cluster" style={{ marginTop: 'var(--s-6)' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setSubmitted(null)
                      setForm({
                        name: '',
                        contact: '',
                        category: '',
                        timeframe: '',
                        summary: '',
                        consent: false,
                      })
                    }}
                  >
                    Ajukan permintaan lain
                  </button>
                  <Link className="btn btn-cta" to="/#monitor">
                    Lihat pemantauan progres
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="consult-split">
              <div>
                <PillTabs
                  items={channels.map((item, i) => ({
                    id: item.id,
                    label: (
                      <>
                        <span className="step-num-sm" aria-hidden="true">
                          {i + 1}
                        </span>
                        <item.icon size={16} aria-hidden="true" /> {item.title}
                      </>
                    ),
                  }))}
                  value={channel}
                  onChange={setChannel}
                  label="Pilih kanal konsultasi"
                  layoutGroup="consult"
                />

                <div className="channel-info">
                  <h3>
                    <ActiveIcon size={18} aria-hidden="true" /> {activeChannel.title}
                  </h3>
                  <p>{activeChannel.body}</p>
                  <span className="inline-note">{activeChannel.note}</span>
                </div>

                {channel === 'formulir' ? (
                  <form className="form-section" onSubmit={handleSubmit} noValidate>
                    <div className="form-row">
                      <Field
                        id="c-name"
                        label="Nama panggilan"
                        required
                        hint="Cukup nama yang nyaman dipakai admin untuk menyapa Anda."
                        error={errors.name}
                      >
                        <input
                          id="c-name"
                          className="input"
                          value={form.name}
                          onChange={(e) => set('name', e.target.value)}
                          aria-invalid={Boolean(errors.name)}
                          aria-describedby={errors.name ? 'c-name-error' : 'c-name-hint'}
                          autoComplete="nickname"
                        />
                      </Field>

                      <Field
                        id="c-contact"
                        label="Kontak (telepon atau email)"
                        required
                        hint="Isi placeholder bila hanya mencoba alur. Data tidak dikirim ke mana pun."
                        error={errors.contact}
                      >
                        <input
                          id="c-contact"
                          className="input"
                          value={form.contact}
                          onChange={(e) => set('contact', e.target.value)}
                          aria-invalid={Boolean(errors.contact)}
                          aria-describedby={errors.contact ? 'c-contact-error' : 'c-contact-hint'}
                          placeholder="contoh: 08xx-xxxx-xxxx atau nama@contoh.invalid"
                          autoComplete="off"
                        />
                      </Field>
                    </div>

                    <div className="form-row">
                      <Field
                        id="c-service"
                        label="Layanan (opsional)"
                        optional
                        hint="Pilih layanan agar ringkasan & dokumen awal langsung terisi."
                      >
                        <select
                          id="c-service"
                          className="select"
                          value={serviceSlug}
                          onChange={(e) => (e.target.value ? pickService(e.target.value) : setServiceSlug(''))}
                        >
                          <option value="">Belum memilih layanan tertentu</option>
                          {services.map((svc) => (
                            <option key={svc.slug} value={svc.slug}>
                              {svc.title}
                            </option>
                          ))}
                        </select>
                      </Field>

                      <Field
                        id="c-category"
                        label="Kategori kebutuhan"
                        required
                        error={errors.category}
                      >
                        <select
                          id="c-category"
                          className="select"
                          value={form.category}
                          onChange={(e) => set('category', e.target.value)}
                          aria-invalid={Boolean(errors.category)}
                          aria-describedby={errors.category ? 'c-category-error' : undefined}
                        >
                          <option value="">Pilih kategori…</option>
                          {serviceCategories.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>

                    <div className="form-row">
                      <Field id="c-timeframe" label="Perkiraan waktu" optional hint="Tidak wajib diisi.">
                        <select
                          id="c-timeframe"
                          className="select"
                          value={form.timeframe}
                          onChange={(e) => set('timeframe', e.target.value)}
                        >
                          <option value="">Belum ditentukan</option>
                          {timeframes.map((time) => (
                            <option key={time} value={time}>
                              {time}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>

                    <Field
                      id="c-summary"
                      label="Ringkasan situasi"
                      required
                      hint="Tulis 2–4 kalimat dalam bahasa sehari-hari. Jangan cantumkan NIK, nomor rekening, atau dokumen."
                      error={errors.summary}
                    >
                      <textarea
                        id="c-summary"
                        className="textarea"
                        value={form.summary}
                        onChange={(e) => set('summary', e.target.value)}
                        aria-invalid={Boolean(errors.summary)}
                        aria-describedby={errors.summary ? 'c-summary-error' : 'c-summary-hint'}
                        placeholder="Contoh: Saya ingin tahu langkah awal karena utang usaha belum dibayar sejak delapan bulan lalu."
                        maxLength={600}
                      />
                    </Field>
                    <p className="inline-note" style={{ marginTop: '-0.5rem' }}>
                      {form.summary.length}/600 karakter · data dapat dilihat tim admin pada sistem
                      nyata, jadi tulis seperlunya saja.
                    </p>

                    <Field
                      id="c-consent"
                      label="Konfirmasi"
                      required
                      error={errors.consent}
                      hint="Dua hal yang perlu Anda pahami sebelum mengirim."
                    >
                      <label className="check">
                        <input
                          id="c-consent"
                          type="checkbox"
                          checked={form.consent}
                          onChange={(e) => set('consent', e.target.checked)}
                          aria-invalid={Boolean(errors.consent)}
                        />
                        <span>
                          Saya memahami bahwa konsultasi awal bukan jaminan penerimaan perkara maupun
                          hasil tertentu.
                        </span>
                      </label>
                    </Field>

                    <div className="form-actions">
                      <button type="submit" className="btn btn-cta">
                        Kirim permintaan <ArrowRight size={16} aria-hidden="true" />
                      </button>
                      <Link className="btn btn-quiet" to="/layanan">
                        Baca layanan dulu
                      </Link>
                    </div>
                  </form>
                ) : (
                  <>
                    <Alert tone="warn" title={`${activeChannel.title} belum terhubung`}>
                      Kanal ini belum aktif sepenuhnya. Nomor WhatsApp resmi dan ketersediaan slot
                      dikonfirmasi tim admin. Gunakan formulir bila ingin mengajukan permintaan
                      sekarang.
                    </Alert>
                    <div className="card card-pad" style={{ marginTop: 'var(--s-4)' }}>
                      <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-md)' }}>
                        Yang bisa Anda lakukan sekarang
                      </h3>
                      <ul className="check-list" style={{ marginTop: 'var(--s-3)' }}>
                        <li>
                          <Check size={16} aria-hidden="true" /> Gunakan formulir untuk mengajukan
                          permintaan konsultasi secara lengkap.
                        </li>
                        <li>
                          <Check size={16} aria-hidden="true" /> Baca detail layanan untuk memahami
                          tahapan sebelum menghubungi.
                        </li>
                        <li>
                          <Check size={16} aria-hidden="true" /> Lihat pemantauan progres untuk
                          gambaran tahapan perkara.
                        </li>
                      </ul>
                      <div className="cluster" style={{ marginTop: 'var(--s-4)' }}>
                        <button
                          type="button"
                          className="btn btn-cta"
                          onClick={() => setChannel('formulir')}
                        >
                          Beralih ke formulir
                        </button>
                        <Link className="btn btn-secondary" to="/kontak">
                          Lihat halaman kontak
                        </Link>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <aside className="detail-aside">
                {activeService ? (
                  <div className="card card-pad sticky-card">
                    <span className="eyebrow">Layanan dipilih</span>
                    <h3 className="detail-h3">{activeService.title}</h3>
                    <p className="inline-note" style={{ marginBottom: 'var(--s-4)' }}>
                      {activeService.tagline}
                    </p>
                    <dl className="quick-facts">
                      <div>
                        <dt>
                          <Wallet size={14} aria-hidden="true" /> {t.common.priceFrom}
                        </dt>
                        <dd>
                          {activeService.priceFrom
                            ? formatIdr(activeService.priceFrom)
                            : 'Dikonfirmasi setelah konsultasi'}
                        </dd>
                      </div>
                      <div>
                        <dt>Estimasi durasi</dt>
                        <dd>{estimateDuration(activeService)}</dd>
                      </div>
                    </dl>
                    <span className="matter-section-label">
                      <FileText size={14} aria-hidden="true" /> Dokumen awal
                    </span>
                    <ul className="doc-checklist doc-checklist-sm">
                      {activeService.preparation.map((doc) => (
                        <li key={doc}>
                          <span className="doc-check">
                            <Check size={12} aria-hidden="true" />
                          </span>
                          {doc}
                        </li>
                      ))}
                    </ul>
                    <div className="cluster" style={{ marginTop: 'var(--s-4)' }}>
                      <Link className="btn btn-secondary btn-block" to={`/layanan/${activeService.slug}`}>
                        Lihat detail layanan
                      </Link>
                      <button
                        type="button"
                        className="btn btn-quiet btn-block"
                        onClick={() => {
                          setServiceSlug('')
                          setForm((prev) => ({ ...prev, category: '', summary: '' }))
                        }}
                      >
                        Hapus pilihan layanan
                      </button>
                    </div>
                    <p className="inline-note" style={{ marginTop: 'var(--s-3)' }}>
                      Biaya ilustratif — bukan harga final.
                    </p>
                  </div>
                ) : (
                  <div className="card card-pad sticky-card">
                    <h3 className="detail-h3">Apa yang terjadi setelah dikirim</h3>
                    <p className="inline-note" style={{ marginTop: 'var(--s-2)' }}>
                      Pada sistem nyata: admin meninjau ringkasan, menghubungi Anda, lalu menentukan
                      apakah kebutuhan dapat ditangani dan advokat mana yang sesuai.
                    </p>
                    <h3 className="detail-h3" style={{ marginTop: 'var(--s-5)' }}>
                      Biaya konsultasi
                    </h3>
                    <p className="inline-note" style={{ marginTop: 'var(--s-2)' }}>
                      Belum ditetapkan pada prototype. Biaya akhir, bila ada, ditentukan setelah
                      konsultasi dan penilaian kompleksitas.
                    </p>
                    <h3 className="detail-h3" style={{ marginTop: 'var(--s-5)' }}>
                      Kerahasiaan
                    </h3>
                    <p className="inline-note" style={{ marginTop: 'var(--s-2)' }}>
                      Catatan internal tim hukum disimpan terpisah dan tidak pernah tampil di portal
                      klien.
                    </p>
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
