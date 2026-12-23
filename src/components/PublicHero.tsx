import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Breadcrumb } from './ui'
import { Magnetic } from './MotionPrimitives'

export interface HeroAction {
  label: string
  to?: string
  href?: string
  variant?: 'cta' | 'ghost' | 'secondary'
  arrow?: boolean
}

/**
 * Hero halaman publik yang seragam dengan hero Beranda:
 * latar solid Deep Green (bukan gradasi), eyebrow opsional, judul, lead, CTA.
 * Tanpa kartu pembungkus; judul & aksi langsung di aliran konten.
 */
export function PublicHero({
  eyebrow,
  title,
  lead,
  crumbs,
  actions = [],
  children,
  className = '',
}: {
  eyebrow?: string
  title: ReactNode
  lead?: ReactNode
  crumbs?: { label: string; to?: string }[]
  actions?: HeroAction[]
  children?: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()

  return (
    <section className={`hero hero-photo public-hero${className ? ` ${className}` : ''}`}>
      <div className="hero-media" aria-hidden="true">
        <div className="hero-bg" />
        <div className="hero-overlay" />
      </div>
      <div className="container hero-inner">
        {crumbs ? <Breadcrumb items={crumbs} /> : null}
        <motion.div
          className="hero-copy"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          {eyebrow ? <span className="hero-eyebrow">{eyebrow}</span> : null}
          <h1 className="hero-title">{title}</h1>
          {lead ? <p className="hero-lead">{lead}</p> : null}
          {actions.length ? (
            <div className="hero-actions">
              {actions.map((action, i) => {
                const cls = `btn btn-${action.variant ?? (i === 0 ? 'cta' : 'hero-ghost')} btn-lg`
                const inner = (
                  <>
                    {action.label}
                    {action.arrow ?? i === 0 ? <ArrowRight size={18} aria-hidden="true" /> : null}
                  </>
                )
                return action.href ? (
                  <a key={action.label} className={cls} href={action.href}>
                    {inner}
                  </a>
                ) : (
                  <Magnetic key={action.label} strength={i === 0 ? 8 : 5}>
                    <Link className={cls} to={action.to ?? '/'}>
                      {inner}
                    </Link>
                  </Magnetic>
                )
              })}
            </div>
          ) : null}
          {children}
        </motion.div>
      </div>
    </section>
  )
}
