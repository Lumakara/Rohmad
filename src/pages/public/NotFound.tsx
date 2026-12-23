import { Link } from 'react-router-dom'
import { EmptyState } from '../../components/ui'

export default function NotFound() {
  return (
    <div className="section">
      <div className="container">
        <EmptyState
          title="Halaman tidak ditemukan"
          body="Alamat yang Anda buka tidak tersedia pada prototype ini. Gunakan navigasi di atas atau kembali ke beranda."
          action={
            <div className="cluster">
              <Link className="btn btn-primary" to="/">
                Kembali ke beranda
              </Link>
              <Link className="btn btn-secondary" to="/layanan">
                Lihat katalog layanan
              </Link>
            </div>
          }
        />
      </div>
    </div>
  )
}
