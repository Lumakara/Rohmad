import { Link } from 'react-router-dom'
import { ArrowRight, CalendarClock, Eye, Wallet } from 'lucide-react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Service } from '../data/types'
import { categoryById } from '../data/services'
import { servicePhoto, servicePhotoFallback } from '../data/media'
import { estimateDuration } from '../lib/services'
import { formatIdr, t } from '../lib/i18n'

/**
 * Kartu katalog layanan (gaya e-commerce): foto, badge kategori, estimasi,
 * harga "mulai dari", dan dua aksi — pratinjau cepat atau langsung konsultasi.
 *
 * Interaksi 3D tilt hanya aktif pada pointer halus (mouse); sentuh tidak
 * menggeser kartu sehingga tombol tetap mudah ditekan di 390x844.
 * prefers-reduced-motion → tanpa tilt (CSS menonaktifkan transform).
 */
export default function ServiceCard({
  service,
  onPreview,
}: {
  service: Service
  onPreview?: (service: Service) => void
}) {
  const category = categoryById(service.categoryId)
  const photo = servicePhoto[service.slug] ?? servicePhotoFallback
  const duration = estimateDuration(service)

  /* Micro-tilt: maks ±6deg, flat (tanpa glow). Reset saat pointer keluar. */
  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--svc-ry', `${(px * 12).toFixed(2)}deg`)
    el.style.setProperty('--svc-rx', `${(-py * 12).toFixed(2)}deg`)
  }
  const reset = (e: ReactPointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty('--svc-ry', '0deg')
    e.currentTarget.style.setProperty('--svc-rx', '0deg')
  }

  return (
    <article
      className="svc-card svc-card-photo"
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      <Link className="svc-photo" to={`/layanan/${service.slug}`} tabIndex={-1} aria-hidden="true">
        <img src={photo} alt="" loading="lazy" decoding="async" />
        <span className="svc-photo-badge">{category?.name ?? 'Layanan'}</span>
        {service.popular ? <span className="svc-photo-flag">Populer</span> : null}
      </Link>

      <div className="svc-body">
        <span className="svc-badge">{category?.name ?? 'Layanan'}</span>
        <h3 className="svc-title">
          <Link to={`/layanan/${service.slug}`}>{service.title}</Link>
        </h3>
        <p className="svc-tagline">{service.tagline}</p>

        <div className="svc-facts">
          <span className="svc-fact">
            <CalendarClock size={13} aria-hidden="true" /> {duration}
          </span>
          <span className="svc-fact">
            <Wallet size={13} aria-hidden="true" /> {t.common.priceFrom}{' '}
            <strong>{service.priceFrom ? formatIdr(service.priceFrom) : 'konsultasi'}</strong>
          </span>
        </div>

        <div className="svc-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onPreview?.(service)}
            aria-label={`Pratinjau cepat ${service.title}`}
          >
            <Eye size={15} aria-hidden="true" /> Pratinjau
          </button>
          <Link className="btn btn-cta btn-sm" to={`/konsultasi?layanan=${service.slug}`}>
            Konsultasi <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}
