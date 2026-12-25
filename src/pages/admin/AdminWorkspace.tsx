/**
 * Workspace admin: SATU rute ADMIN_BASE. Section aktif di query `?s=<key acak>`,
 * dipetakan lewat SECTION_KEY. Key yang tidak dikenal → Dashboard.
 * Section yang tidak diizinkan role aktif tidak dirender sama sekali.
 */
import { Suspense, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSession } from '../../context/SessionContext'
import { navGroupsForRole } from '../../lib/roles'
import { slugFromKey } from '../../lib/adminRoutes'
import { DEFAULT_SECTION, sectionById } from './sections'

export default function AdminWorkspace() {
  const [params] = useSearchParams()
  const { activeRole } = useSession()

  /* Key acak di ?s= → slug modul; key asing dianggap Dashboard. */
  const requested = slugFromKey(params.get('s')) ?? DEFAULT_SECTION

  /* Section yang boleh dilihat role aktif — sumbernya sama dengan sidebar. */
  const allowed = useMemo(() => {
    const ids = new Set<string>([DEFAULT_SECTION])
    for (const g of navGroupsForRole(activeRole)) {
      for (const item of g.items) ids.add(item.id)
    }
    return ids
  }, [activeRole])

  const section = sectionById(allowed.has(requested) ? requested : DEFAULT_SECTION)
  const { Component } = section
  return (
    <Suspense fallback={<p className="sim-note">Memuat modul…</p>}>
      <Component key={section.id} />
    </Suspense>
  )
}
