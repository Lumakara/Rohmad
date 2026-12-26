import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Check, FileText, ShieldCheck, Wallet } from 'lucide-react'
import { Alert, Breadcrumb, EmptyState } from '../../components/ui'
import { PillTabs } from '../../components/MotionPrimitives'
import { estimateDuration } from '../../lib/services'
import { categoryById, serviceBySlug, services } from '../../data/services'
import { formatIdr, t } from '../../lib/i18n'

type TabId = 'ringkasan' | 'dokumen' | 'estimasi'

const tabs: { id: TabId; label: string }[] = [
  { id: 'ringkasan', label: 'Ringkasan & Alur' },
  { id: 'dokumen', label: 'Dokumen Syarat' },
  { id: 'estimasi', label: 'Estimasi & FAQ' },
]

const faqs = [
  {
    q: 'Apakah saya memilih advokat sendiri?',
    a: 'Tidak. Admin menugaskan advokat berdasarkan kebutuhan dan ketersediaan tim. Anda tidak perlu menebak siapa yang tepat.',
  },
  {
    q: 'Apakah biaya yang tercantum harga final?',
    a: 'Bukan. Nominal yang tampil adalah harga mulai dari. Biaya akhir ditentukan setelah konsultasi dan penilaian kompleksitas perkara.',
  },
  {
    q: 'Apakah proses dijamin berhasil?',
    a: 'Tidak ada jaminan hasil perkara. Kami menjelaskan pilihan langkah dan tahapan secara umum.',
  },
]

export default function ServiceDetail() {
  const { slug } = useParams()
  const [tab, setTab] = useState<TabId>('ringkasan')
  const reduce = useReducedMotion()
  const service = slug ? serviceBySlug(slug) : undefined

  if (!service) {
    return (
      <div className="section">
        <div className="container">
          <EmptyState
            title="Layanan tidak ditemukan"
            body="Tautan mungkin sudah berubah. Kembali ke katalog untuk memilih layanan lain."
            action={
              <Link className="btn btn-cta" to="/layanan">
                Kembali ke katalog
              </Link>
            }
          />
        </div>
      </div>
    )
  }

  const category = categoryById(service.categoryId)
  const related = services
    .filter((s) => s.categoryId === service.categoryId && s.slug !== service.slug)
    .slice(0, 3)

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <Breadcrumb
            items={[
              { label: 'Beranda', to: '/' },
              { label: 'Layanan Hukum', to: '/layanan' },
              ...(category
                ? [{ label: category.name, to: `/layanan?kategori=${category.id}` }]
                : []),
              { label: service.title },
            ]}
          />
          {category ? <span className="eyebrow">{category.name}</span> : null}
          <h1 style={{ marginTop: 'var(--s-3)' }}>{service.title}</h1>
          <p className="lead">{service.summary}</p>
        </div>
      </div>

      <section className="section-tight">
        <div className="container detail-split">
          <div>
            <PillTabs
              items={tabs}
              value={tab}
              onChange={setTab}
              label="Informasi layanan"
              layoutGroup="detail"
              withPanels
            />

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                id={`panel-${tab}`}
                role="tabpanel"
                aria-labelledby={`tab-${tab}`}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                {tab === 'ringkasan' ? (
                  <div className="stack-lg">
                    <div className="card card-pad">
                      <h2 className="detail-h2">Situasi yang sering muncul</h2>
                      <ul className="check-list">
                        {service.commonSituations.map((item) => (
                          <li key={item}>
                            <Check size={16} aria-hidden="true" /> {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="card card-pad">
                      <h2 className="detail-h2">Tahapan umum</h2>
                      <ol className="timeline-steps">
                        {service.steps.map((step, i) => (
                          <li key={step.title}>
                            <span className="timeline-num">{i + 1}</span>
                            <div>
                              <h4>{step.title}</h4>
                              <p>{step.detail}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div className="card card-pad">
                      <h2 className="detail-h2">Cakupan layanan</h2>
                      <ul className="plain-list">
                        {service.scope.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : tab === 'dokumen' ? (
                  <div className="stack-lg">
                    <div className="card card-pad">
                      <h2 className="detail-h2">
                        <FileText size={18} aria-hidden="true" /> Dokumen yang perlu disiapkan
                      </h2>
                      <p className="inline-note" style={{ marginTop: 'var(--s-2)' }}>
                        Jangan mengirim dokumen atau uraian sensitif sebelum diminta melalui jalur
                        resmi.
                      </p>
                      <ul className="doc-checklist">
                        {service.preparation.map((item) => (
                          <li key={item}>
                            <span className="doc-check">
                              <Check size={14} aria-hidden="true" />
                            </span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Alert tone="warn" title="Batasan informasi">
                      Uraian di halaman ini bersifat umum dan informatif. Halaman ini bukan nasihat
                      hukum atas situasi tertentu dan tidak menjanjikan hasil perkara.
                    </Alert>
                  </div>
                ) : (
                  <div className="stack-lg">
                    <div className="card card-pad">
                      <h2 className="detail-h2">
                        <Wallet size={18} aria-hidden="true" /> Estimasi awal
                      </h2>
                      <div className="estimate-grid">
                        <div className="estimate-box">
                          <span>{t.common.priceFrom}</span>
                          <strong>
                            {service.priceFrom ? formatIdr(service.priceFrom) : 'Setelah konsultasi'}
                          </strong>
                          <small>Biaya akhir menyusul setelah penilaian</small>
                        </div>
                        <div className="estimate-box">
                          <span>Estimasi durasi</span>
                          <strong>{estimateDuration(service)}</strong>
                          <small>Bergantung kompleksitas</small>
                        </div>
                      </div>
                      <p className="inline-note" style={{ marginTop: 'var(--s-4)' }}>
                        {service.priceFrom
                          ? 'Nominal di atas adalah harga mulai dari. Biaya akhir ditentukan setelah konsultasi dan penilaian kompleksitas.'
                          : 'Nominal belum ditetapkan. Biaya disampaikan setelah konsultasi dan penilaian kebutuhan.'}
                      </p>
                    </div>
                    <div className="card card-pad">
                      <h2 className="detail-h2">
                        <ShieldCheck size={18} aria-hidden="true" /> Pertanyaan umum
                      </h2>
                      <dl className="faq-list">
                        {faqs.map((f) => (
                          <div key={f.q}>
                            <dt>{f.q}</dt>
                            <dd>{f.a}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Sticky action card */}
          <aside className="detail-aside">
            <div className="card card-pad sticky-card">
              <span className="eyebrow">Layanan</span>
              <h3 className="detail-h3">{service.title}</h3>
              <dl className="quick-facts">
                <div>
                  <dt>Estimasi durasi</dt>
                  <dd>{estimateDuration(service)}</dd>
                </div>
                <div>
                  <dt>{t.common.priceFrom}</dt>
                  <dd>
                    {service.priceFrom ? formatIdr(service.priceFrom) : 'Setelah konsultasi'}
                  </dd>
                </div>
                <div>
                  <dt>Dokumen awal</dt>
                  <dd>{service.preparation.length} item</dd>
                </div>
              </dl>
              <Link className="btn btn-cta btn-block" to={`/konsultasi?layanan=${service.slug}`}>
                Konsultasi Layanan Ini <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                className="btn btn-secondary btn-block"
                to="/layanan"
                style={{ marginTop: 'var(--s-2)' }}
              >
                Kembali ke katalog
              </Link>
              <p className="inline-note" style={{ marginTop: 'var(--s-3)' }}>
                Konsultasi awal bukan jaminan penerimaan perkara. Ketersediaan layanan dikonfirmasi
                admin.
              </p>
            </div>

            {related.length > 0 ? (
              <div className="card card-pad">
                <h3 className="detail-h3">Layanan terkait</h3>
                <ul className="related-list">
                  {related.map((item) => (
                    <li key={item.slug}>
                      <Link to={`/layanan/${item.slug}`}>{item.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </aside>
        </div>
      </section>
    </>
  )
}
