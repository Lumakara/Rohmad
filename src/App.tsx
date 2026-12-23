import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { PublicLayout, Toaster } from './layouts/PublicLayout'

/* --- Publik ------------------------------------------------------------- */
const Home = lazy(() => import('./pages/public/Home'))
const Services = lazy(() => import('./pages/public/Services'))
const About = lazy(() => import('./pages/public/About'))
const ServiceDetail = lazy(() => import('./pages/public/ServiceDetail'))
const Articles = lazy(() => import('./pages/public/Articles'))
const ArticleDetail = lazy(() => import('./pages/public/ArticleDetail'))
const Contact = lazy(() => import('./pages/public/Contact'))
const Consultation = lazy(() => import('./pages/public/Consultation'))
const Login = lazy(() => import('./pages/public/Login'))
const Profile = lazy(() => import('./pages/public/Profile'))
const NotFound = lazy(() => import('./pages/public/NotFound'))

/* --- Dashboard internal ------------------------------------------------- */
const AdminGate = lazy(() => import('./layouts/AdminGate'))
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminConsultations = lazy(() => import('./pages/admin/Consultations'))
const AdminClients = lazy(() => import('./pages/admin/Clients'))
const AdminMatters = lazy(() => import('./pages/admin/Matters'))
const AdminAssignments = lazy(() => import('./pages/admin/Assignments'))
const AdminAppointments = lazy(() => import('./pages/admin/Appointments'))
const AdminPayments = lazy(() => import('./pages/admin/Payments'))
const AdminContent = lazy(() => import('./pages/admin/Content'))
const AdminTeam = lazy(() => import('./pages/admin/Team'))
const AdminMonitoring = lazy(() => import('./pages/admin/Monitoring'))
const AdminSettings = lazy(() => import('./pages/admin/Settings'))

/** Pertahankan slug saat memindahkan rute lama (`/wawasan/:slug` → `/artikel/:slug`). */
function RedirectSlug({ to }: { to: string }) {
  const { slug } = useParams()
  return <Navigate to={slug ? `${to}/${slug}` : to} replace />
}

function RouteFallback() {
  return (
    <>
      <span className="route-loader-bar" aria-hidden="true" />
      <div className="container" style={{ paddingBlock: 'var(--s-16)' }}>
        <div className="skeleton" aria-live="polite" aria-busy="true">
          <span className="skeleton-line" style={{ width: '32%' }} />
          <span className="skeleton-line" style={{ width: '74%' }} />
          <span className="skeleton-line" style={{ width: '58%' }} />
        </div>
        <span className="loader-dots" style={{ marginTop: 'var(--s-5)' }} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="visually-hidden">Memuat halaman…</span>
      </div>
    </>
  )
}

export function App() {
  return (
    <>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Publik */}
          <Route path="/" element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="tentang" element={<About />} />
            <Route path="layanan" element={<Services />} />
            {/* Alias pusat katalog — rute alternatif tetap mengarah rapi ke /layanan. */}
            <Route path="layanan-khusus" element={<Navigate to="/layanan" replace />} />
            <Route path="katalog-layanan" element={<Navigate to="/layanan" replace />} />
            <Route path="layanan/:slug" element={<ServiceDetail />} />
            <Route path="artikel" element={<Articles />} />
            <Route path="artikel/:slug" element={<ArticleDetail />} />
            {/* Rute lama /wawasan dialihkan permanen ke /artikel. */}
            <Route path="wawasan" element={<Navigate to="/artikel" replace />} />
            <Route path="wawasan/:slug" element={<RedirectSlug to="/artikel" />} />
            <Route path="kontak" element={<Contact />} />
            <Route path="konsultasi" element={<Consultation />} />
            {/* Halaman cek status publik dihapus; status perkara kini di portal klien. */}
            <Route path="status" element={<Navigate to="/profil" replace />} />
            <Route path="monitoring-demo" element={<Navigate to="/#monitor" replace />} />
            <Route path="masuk" element={<Login />} />
            <Route path="profil" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Rute lama dialihkan ke profil klien. */}
          <Route path="/portal" element={<Navigate to="/profil" replace />} />

          {/* Dashboard internal */}
          <Route path="/admin" element={<AdminGate />}>
            <Route index element={<AdminDashboard />} />
            <Route path="permintaan" element={<AdminConsultations />} />
            <Route path="klien" element={<AdminClients />} />
            <Route path="perkara" element={<AdminMatters />} />
            <Route path="penugasan" element={<AdminAssignments />} />
            <Route path="jadwal" element={<AdminAppointments />} />
            <Route path="pembayaran" element={<AdminPayments />} />
            <Route path="konten" element={<AdminContent />} />
            <Route path="tim" element={<AdminTeam />} />
            <Route path="monitoring" element={<AdminMonitoring />} />
            <Route path="pengaturan" element={<AdminSettings />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
    </>
  )
}
