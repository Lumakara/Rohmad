import type { ReactNode } from 'react'
import { Alert } from '../../components/ui'
import { useSession } from '../../context/SessionContext'
import { canWrite } from '../../lib/roles'
import type { RoleId } from '../../data/types'

export function AdminHead({
  title,
  desc,
  children,
}: {
  title: string
  desc: string
  children?: ReactNode
}) {
  return (
    <div className="admin-page-head">
      <div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {children ? <div className="cluster">{children}</div> : null}
    </div>
  )
}

/** Gate tampilan berbasis role — hanya simulasi frontend. */
export function RoleGate({
  roles,
  module,
  children,
}: {
  roles: RoleId[]
  module: string
  children: ReactNode
}) {
  const { activeRole } = useSession()
  const label = roles.join(', ')
  if (!roles.includes(activeRole)) {
    return (
      <Alert tone="warn" title="Role simulasi tidak memiliki akses ke modul ini">
        Modul ini hanya ditampilkan untuk role: {label}. Buka menu lain, atau ubah role simulasi di
        panel kiri. Pembatasan ini hanya simulasi tampilan frontend, bukan kontrol akses.
      </Alert>
    )
  }
  return (
    <>
      {!canWrite(activeRole, module) ? (
        <div style={{ marginBottom: 'var(--s-5)' }}>
          <Alert tone="info" title="Mode lihat saja">
            Role simulasi Anda hanya dapat melihat data pada modul ini.
          </Alert>
        </div>
      ) : null}
      {children}
    </>
  )
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="admin-empty">
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  )
}
