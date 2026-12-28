import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Seo } from '../../components/Seo'
import { Alert, SectionHead } from '../../components/ui'
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react'
import { RevealSection } from '../../components/MotionPrimitives'
import { Marquee, SpotlightCard } from '../../components/Bits'
import { PublicHero } from '../../components/PublicHero'
import { emailJsStatus, sendContactEmail } from '../../lib/emailjs'
import { isBlank } from '../../lib/validation'
import type { Errors } from '../../lib/validation'
import { useSession } from '../../context/SessionContext'

const contacts: { label: string; value: string; note: string; icon: typeof MapPin }[] = [
  {
    label: 'Alamat kantor',
    value: 'Depok, Jawa Barat',
    note: 'Kunjungan kantor dilakukan dengan perjanjian agar tim yang tepat dapat menerima Anda.',
    icon: MapPin,
  },
  {
    label: 'Telepon kantor',
    value: '0858-1379-6900',
    note: 'Gunakan formulir konsultasi bila ingin dihubungi terlebih dahulu.',
    icon: Phone,
  },
  {
    label: 'WhatsApp',
    value: '0858-1379-6900',
    note: 'Kanal percakapan awal dengan tim Rohmad.',
    icon: MessageCircle,
  },
  {
    label: 'Email',
    value: 'humanbyy19@gmail.com',
    note: 'Gunakan formulir di bawah untuk permintaan awal agar tercatat rapi.',
    icon: Mail,
  },
]

const hours: { day: string; value: string }[] = [
  { day: 'Senin – Jumat', value: '09.00 – 17.00' },
  { day: 'Sabtu', value: '09.00 – 13.00 (dengan perjanjian)' },
  { day: 'Minggu & hari libur', value: 'Tutup' },
]

const CATEGORIES = [
  'Hukum umum',
  'Perdata',
  'Pidana',
  'Bisnis & perusahaan',
  'Properti',
  'Administrasi',
] as const

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Kartu kontak untuk marquee: seluruh kartu berhenti saat di-hover/disentuh. */
function ContactMarqueeCard({ item }: { item: (typeof contacts)[number] }) {
  const Icon = item.icon
  return (
    <SpotlightCard className="contact-marquee-card">
      <div className="contact-marquee-inner">
        <span className="feature-mark" aria-hidden="true" style={{ marginBottom: 0 }}>
          <Icon size={20} />
        </span>
        <div>
          <h3>{item.label}</h3>
          <p className="contact-value">{item.value}</p>
          <p className="inline-note">{item.note}</p>
        </div>
      </div>
    </SpotlightCard>
  )
}

function ContactForm() {
  const { pushToast } = useSession()
  const status = emailJsStatus()
  const [form, setForm] = useState({ name: '', email: '', category: CATEGORIES[0], subject: '', message: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const set = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (isBlank(form.name)) next.name = 'Nama wajib diisi.'
    if (isBlank(form.email)) next.email = 'Email wajib diisi.'
    else if (!EMAIL_RE.test(form.email)) next.email = 'Format email tidak valid.'
    if (isBlank(form.subject)) next.subject = 'Subjek wajib diisi.'
    if (isBlank(form.message)) next.message = 'Pesan wajib diisi.'
    else if (form.message.trim().length < 12) next.message = 'Pesan minimal 12 karakter.'

    setErrors(next)
    if (Object.keys(next).length > 0) {
      pushToast('danger', 'Periksa kembali kolom yang ditandai.')
      return
    }
    if (!status.ready) {
      pushToast('info', status.message)
      return
    }

    setSending(true)
    const result = await sendContactEmail({
      name: form.name.trim(),
      email: form.email.trim(),
      category: form.category,
      subject: form.subject.trim(),
      message: form.message.trim(),
    })
    setSending(false)
    if (result.ok) {
      setSent(true)
      setForm({ name: '', email: '', category: CATEGORIES[0], subject: '', message: '' })
      pushToast('success', 'Pesan terkirim. Tim akan membalas melalui email Anda.')
    } else {
      pushToast('danger', result.error)
    }
  }

  return (
    <div className="card card-pad contact-form-card">
      <h3 className="contact-h3">Kirim pesan</h3>
      <p className="inline-note" style={{ marginTop: 'var(--s-2)' }}>
        Jangan kirim dokumen identitas atau berkas perkara melalui kanal umum. Tim akan meminta
        dokumen melalui jalur resmi setelah kebutuhan Anda ditinjau.
      </p>

      <p
        className={`emailjs-status${status.ready ? ' is-ready' : ''}`}
        role="status"
        aria-live="polite"
      >
        {sent ? 'Pesan terakhir berhasil terkirim.' : status.message}
      </p>

      <form className="contact-form" onSubmit={(e) => void submit(e)} noValidate>
        <div className="form-row">
          <div className={`field${errors.name ? ' has-error' : ''}`}>
            <label className="field-label" htmlFor="c-name">
              Nama <span className="req">*</span>
            </label>
            <input
              id="c-name"
              className="input"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'c-name-error' : undefined}
              autoComplete="name"
            />
            {errors.name ? (
              <span className="field-error" id="c-name-error" role="alert">
                {errors.name}
              </span>
            ) : null}
          </div>
          <div className={`field${errors.email ? ' has-error' : ''}`}>
            <label className="field-label" htmlFor="c-email">
              Email <span className="req">*</span>
            </label>
            <input
              id="c-email"
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'c-email-error' : undefined}
              autoComplete="email"
            />
            {errors.email ? (
              <span className="field-error" id="c-email-error" role="alert">
                {errors.email}
              </span>
            ) : null}
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label className="field-label" htmlFor="c-category">
              Kategori
            </label>
            <select
              id="c-category"
              className="input"
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className={`field${errors.subject ? ' has-error' : ''}`}>
            <label className="field-label" htmlFor="c-subject">
              Subjek <span className="req">*</span>
            </label>
            <input
              id="c-subject"
              className="input"
              value={form.subject}
              onChange={(e) => set('subject', e.target.value)}
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={errors.subject ? 'c-subject-error' : undefined}
            />
            {errors.subject ? (
              <span className="field-error" id="c-subject-error" role="alert">
                {errors.subject}
              </span>
            ) : null}
          </div>
        </div>

        <div className={`field${errors.message ? ' has-error' : ''}`}>
          <label className="field-label" htmlFor="c-message">
            Pesan <span className="req">*</span>
          </label>
          <textarea
            id="c-message"
            className="input"
            rows={5}
            value={form.message}
            onChange={(e) => set('message', e.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'c-message-error' : undefined}
          />
          {errors.message ? (
            <span className="field-error" id="c-message-error" role="alert">
              {errors.message}
            </span>
          ) : null}
        </div>

        <button
          type="submit"
          className="btn btn-cta"
          disabled={sending || !status.ready}
          aria-describedby="c-submit-note"
        >
          {sending ? 'Mengirim…' : 'Kirim pesan'} <Send size={15} aria-hidden="true" />
        </button>
        <span id="c-submit-note" className="inline-note">
          {status.ready
            ? 'Pesan dikirim melalui EmailJS dan dibalas pada hari kerja.'
            : 'Tombol aktif setelah EmailJS dikonfigurasi (lihat Setup Manual di README).'}
        </span>
      </form>
    </div>
  )
}

export default function Contact() {
  return (
    <>
      <Seo
        title="Hubungi Rohmad"
        description="Sampaikan kebutuhan hukum Anda melalui formulir Rohmad. Tim menindaklanjuti melalui kontak yang Anda berikan."
        path="/kontak"
      />
      <PublicHero
        eyebrow="Kontak"
        bg="/media/b-h3.webp"
        title="Hubungi Rohmad"
        lead="Sampaikan kebutuhan Anda melalui formulir di bawah agar tercatat dan ditangani tim yang tepat. Untuk pertanyaan singkat, Anda juga dapat menggunakan asisten CS di pojok kanan bawah halaman."
        actions={[
          { label: 'Ajukan konsultasi', to: '/konsultasi' },
          { label: 'Lihat layanan', to: '/layanan', variant: 'ghost', arrow: false },
        ]}
      />

      <section className="section-tight">
        <div className="container">
          {/* Kartu kontak bergerak kanan → kiri, berhenti saat hover/sentuh. */}
          <Marquee
            className="contact-marquee"
            speed={46}
            pauseOnHover
            items={contacts.map((item) => (
              <ContactMarqueeCard key={item.label} item={item} />
            ))}
          />
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="split">
            <RevealSection>
              <SectionHead eyebrow="Jam layanan" title="Waktu operasional kantor">
                <p>
                  Di luar jam operasional, permintaan konsultasi tetap dapat diajukan melalui
                  formulir dan akan ditindaklanjuti pada hari kerja berikutnya.
                </p>
              </SectionHead>
              <div className="card">
                <div className="card-body">
                  <dl className="detail-list">
                    {hours.map((hour) => (
                      <div key={hour.day}>
                        <dt>
                          <Clock size={13} aria-hidden="true" /> {hour.day}
                        </dt>
                        <dd>{hour.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </RevealSection>

            <RevealSection delay={0.1} className="stack-sm">
              <ContactForm />

              <div className="card card-pad">
                <h3 className="contact-h3">Jalur yang tersedia</h3>
                <ul className="list-plain" style={{ marginTop: 'var(--s-3)' }}>
                  <li>Formulir kontak email dengan konfirmasi status kirim.</li>
                  <li>Formulir konsultasi awal dengan konfirmasi nomor referensi.</li>
                  <li>Katalog layanan dan halaman detail tiap layanan.</li>
                  <li>Portal klien untuk dokumen, jadwal, dan komunikasi.</li>
                </ul>
                <div className="cluster" style={{ marginTop: 'var(--s-4)' }}>
                  <Link className="btn btn-cta" to="/konsultasi">
                    Konsultasi awal
                  </Link>
                  <Link className="btn btn-secondary" to="/layanan">
                    Lihat layanan
                  </Link>
                </div>
              </div>

              <Alert tone="info" title="Kerahasiaan">
                Jangan mengirim dokumen identitas atau berkas perkara melalui kanal umum. Tim akan
                meminta dokumen melalui jalur resmi setelah kebutuhan Anda ditinjau.
              </Alert>
            </RevealSection>
          </div>
        </div>
      </section>
    </>
  )
}
