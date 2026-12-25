import re, pathlib, sys

root = pathlib.Path(r'C:\Users\shisi\roh\src')

def edit(rel, pairs):
    p = root / rel
    s = p.read_text(encoding='utf-8')
    for old, new in pairs:
        if old not in s:
            print(f'MISS {rel}: {old[:70]!r}')
            continue
        s = s.replace(old, new, 1)
    p.write_text(s, encoding='utf-8')
    print(f'ok {rel}')

# ---- AdminLayout ----
edit('layouts/AdminLayout.tsx', [
    ("import { CommandPalette } from '../components/admin/CommandPalette'",
     "import { CommandPalette } from '../components/admin/CommandPalette'\nimport { ADMIN_BASE, adminPath } from '../lib/adminRoutes'"),
    ('<Link className="brand" to="/admin" aria-label="Dashboard internal SapaHukum" onClick={onNavigate}>',
     '<Link className="brand" to={ADMIN_BASE} aria-label="Dashboard internal SapaHukum" onClick={onNavigate}>'),
    ("const href = item.id === 'dashboard' ? '/admin' : `/admin?s=${item.id}`",
     "const href = adminPath(item.id as Parameters<typeof adminPath>[0])"),
    ("loc.pathname === '/admin' && !loc.search",
     "loc.pathname === ADMIN_BASE && !loc.search"),
    ("const isDashboard = pathname === '/admin' || pathname === '/admin/monitoring'",
     "const isDashboard = pathname === ADMIN_BASE"),
])

# ---- team.ts landingPath ----
edit('data/team.ts', [
    ("import type { Advocate, StaffMember, TeamMemberRole } from './types'",
     "import type { Advocate, StaffMember, TeamMemberRole } from './types'\nimport { adminPath } from '../lib/adminRoutes'"),
    ("landingPath: '/admin',", "landingPath: adminPath('dashboard'),"),
    ("landingPath: '/admin?s=permintaan',", "landingPath: adminPath('permintaan'),"),
    ("landingPath: '/admin?s=perkara',", "landingPath: adminPath('perkara'),"),
    ("landingPath: '/admin?s=jadwal',", "landingPath: adminPath('jadwal'),"),
])

# ---- QuickActions ----
edit('components/admin/QuickActions.tsx', [
    ("import { useEffect, useState } from 'react'",
     "import { useEffect, useState } from 'react'\nimport { adminPath } from '../../lib/adminRoutes'"),
    ("onGoto('/admin?s=monitoring')", "onGoto(adminPath('monitoring'))"),
])

# ---- Dashboard links (legacy pathname -> query) ----
edit('pages/admin/Dashboard.tsx', [
    ('to="/admin/perkara"', 'to={adminPath(\'perkara\')}'),
    ('to="/admin/permintaan"', 'to={adminPath(\'permintaan\')}'),
    ('to="/admin/penugasan"', 'to={adminPath(\'penugasan\')}'),
])

# ---- internal-notes comment ----
edit('data/internal-notes.ts', [
    (" *  - Hanya route /admin/* yang boleh mengimpor modul ini.",
     " *  - Hanya route dashboard internal (ADMIN_BASE) yang boleh mengimpor modul ini."),
])
