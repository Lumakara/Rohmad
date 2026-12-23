/**
 * MagicBento admin: grid kartu metrik dengan sorotan flat saat pointer
 * melintas + stagger masuk. Menghormati prefers-reduced-motion.
 */
import { useCallback } from 'react'
import type { ReactNode } from 'react'
import { useReducedMotion } from 'framer-motion'

export interface BentoItem {
  id: string
  label: string
  value: string
  hint: string
  icon?: ReactNode
  to?: string
}

export function MagicBento({ items, render }: { items: BentoItem[]; render?: (item: BentoItem) => ReactNode }) {
  const reduce = useReducedMotion()

  const highlight = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, on: boolean) => {
      if (reduce) return
      const card = (e.target as HTMLElement).closest<HTMLElement>('[data-bento-cell]')
      if (!card) return
      card.classList.toggle('is-lit', on)
    },
    [reduce],
  )

  return (
    <div
      className="magic-bento"
      onPointerOver={(e) => highlight(e, true)}
      onPointerLeave={(e) => highlight(e, false)}
    >
      {items.map((item, i) => (
        <div
          key={item.id}
          className="magic-bento-cell"
          data-bento-cell
          style={{ ['--i' as string]: i }}
        >
          {render ? (
            render(item)
          ) : (
            <>
              <span className="magic-bento-label">
                {item.icon}
                {item.label}
              </span>
              <strong className="magic-bento-value">{item.value}</strong>
              <span className="magic-bento-hint">{item.hint}</span>
            </>
          )}
        </div>
      ))}
    </div>
  )
}
