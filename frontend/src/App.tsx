import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { PublicLayout, Toaster } from './layouts/PublicLayout'
import { ADMIN_BASE } from './lib/adminRoutes'

/* --- Publik ------------------------------------------------------------- */
const Home = lazy(() => import('./pages/public/Home'))
const Services = lazy(() => import('./pages/public/Services'))
const ServiceDetail = lazy(() => import('./pages/public/ServiceDetail'))
const Articles = lazy(() => import('./pages/public/Articles'))
const ArticleDetail = lazy(() => import('./pages/public/ArticleDetail'))
const Contact = lazy(() => import('./pages/public/Contact'))
const Consultation = lazy(() => import('./pages/public/Consultation'))
const Login = lazy(() => import('./pages/public/Login'))
const Profile = lazy(() => import('./pages/public/Profile'))
const PrivacyPolicy = lazy(() => import('./pages/public/PrivacyPolicy'))
const TermsOfService = lazy(() => import('./pages/public/TermsOfService'))
const NotFound = lazy(() => import('./pages/public/NotFound'))

/* --- Dashboard internal ------------------------------------------------- */
const AdminGate = lazy(() => import('./layouts/AdminGate'))
const AdminWorkspace = lazy(() => import('./pages/admin/AdminWorkspace'))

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
            <Route path="tentang" element={<Navigate to="/" replace />} />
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
            <Route path="privacy-policy" element={<PrivacyPolicy />} />
            <Route path="termsofservice" element={<TermsOfService />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Rute lama dialihkan ke profil klien. */}
          <Route path="/portal" element={<Navigate to="/profil" replace />} />

          {/* Dashboard internal: satu rute acak, section lewat ?s=<key acak>. */}
          <Route path={ADMIN_BASE} element={<AdminGate />}>
            <Route index element={<AdminWorkspace />} />
            <Route path="*" element={<AdminWorkspace />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
    </>
  )
}
