import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar() {
  const { giris, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const isActive = (path) => location.pathname === path

  const handleLogout = async () => {
    await logout()
    navigate('/admin/login')
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-premium sticky-top">
      <div className="container">
        <Link className="navbar-brand" to="/">
          <span className="brand-icon">İK</span>
          Akıllı İşe Alım
        </Link>
        <button
          className="navbar-toggler border-secondary"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Menü"
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
            <li className="nav-item">
              <Link
                className={`nav-link ${isActive('/') ? 'active' : ''}`}
                to="/"
              >
                Ana Sayfa
              </Link>
            </li>
            <li className="nav-item">
              {giris ? (
                <Link
                  className={`nav-link ${isActive('/admin') ? 'active' : ''}`}
                  to="/admin"
                >
                  İK Paneli
                </Link>
              ) : (
                <Link
                  className={`nav-link ${isActive('/admin/login') ? 'active' : ''}`}
                  to="/admin/login"
                >
                  İK Paneli
                </Link>
              )}
            </li>
            {giris && (
              <li className="nav-item ms-lg-2">
                <button type="button" className="btn-nav-outline" onClick={handleLogout}>
                  Çıkış
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
