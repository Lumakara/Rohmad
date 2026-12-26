/*
 * Adaptasi kartu Uiverse "spicy-rat-83".
 * From Uiverse.io by Smit-Prajapati - https://uiverse.io/Smit-Prajapati/spicy-rat-83
 * MIT License, Copyright (c) Smit-Prajapati (Smit Prajapati)
 *
 * Diadaptasi untuk SapaHukum:
 * - class di-scope dengan prefix `sr83-` agar tidak bentrok dengan `.card` global.
 * - palet flat: bordo / deep green / cream, tanpa gradient & glow.
 * - @keyframes trail di-override flat (border solid, bukan linear-gradient).
 * - prefers-reduced-motion: animasi hover dimatikan.
 */
import { useId } from 'react'
import type { ReactNode } from 'react'

/** Mark SapaHukum: huruf S, H, dan garis bawah bertumpuk, flat cream. */
function SapaHukumMark() {
  return (
    <svg viewBox="0 0 29.667 31.69" role="img" aria-label="SapaHukum" className="sr83-mark">
      <path
        d="M12.827,1.628A1.561,1.561,0,0,1,14.31,0h2.964a1.561,1.561,0,0,1,1.483,1.628v11.9a9.252,9.252,0,0,1-2.432,6.852q-2.432,2.409-6.963,2.409T2.4,20.452Q0,18.094,0,13.669V1.628A1.561,1.561,0,0,1,1.483,0h2.98A1.561,1.561,0,0,1,5.947,1.628V13.191a5.635,5.635,0,0,0,.85,3.451,3.153,3.153,0,0,0,2.632,1.094,3.032,3.032,0,0,0,2.582-1.076,5.836,5.836,0,0,0,.816-3.486Z"
        fill="currentColor"
      />
      <path
        d="M29.297,20.857a1.561,1.561,0,0,1-1.483,1.628h-2.98a1.561,1.561,0,0,1-1.483-1.628V1.628A1.561,1.561,0,0,1,24.834,0h2.98a1.561,1.561,0,0,1,1.483,1.628Z"
        fill="currentColor"
      />
      <path
        d="M0,28.055A1.561,1.561,0,0,1,1.483,26.427h26.7a1.561,1.561,0,0,1,1.483,1.628v2.006a1.561,1.561,0,0,1-1.483,1.628H1.483A1.561,1.561,0,0,1,0,30.062Z"
        fill="currentColor"
      />
    </svg>
  )
}

export function SpicyCard({
  eyebrow,
  title,
  meta,
  footer = 'SapaHukum',
  actions,
  className = '',
}: {
  eyebrow: string
  title: string
  meta?: string
  footer?: string
  actions?: ReactNode
  className?: string
}) {
  const id = useId()
  return (
    <div className={`sr83-card ${className}`.trim()} data-sr83={id}>
      <div className="sr83-border" aria-hidden="true" />
      <div className="sr83-content">
        <div className="sr83-logo">
          <div className="sr83-logo1">
            <SapaHukumMark />
          </div>
          <div className="sr83-logo2">
            <SapaHukumMark />
          </div>
          <span className="sr83-trail" aria-hidden="true" />
        </div>
        <span className="sr83-bottom-text">{footer}</span>
        <div className="sr83-logo-bottom-text" aria-hidden="true">
          {footer}
        </div>
      </div>
      <div className="sr83-copy">
        <span className="sr83-eyebrow">{eyebrow}</span>
        <strong className="sr83-title">{title}</strong>
        {meta ? <span className="sr83-meta">{meta}</span> : null}
        {actions ? <div className="sr83-actions">{actions}</div> : null}
      </div>
    </div>
  )
}
