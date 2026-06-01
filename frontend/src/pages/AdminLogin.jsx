import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { showError } from '../utils/swal'

function AdminLogin() {
  const [kullanici, setKullanici] = useState('')
  const [sifre, setSifre] = useState('')
  const [yukleniyor, setYukleniyor] = useState(false)
  const navigate = useNavigate()
  const { giris, yukleniyor: authYukleniyor, login } = useAuth()

  useEffect(() => {
    if (!authYukleniyor && giris) {
      navigate('/admin', { replace: true })
    }
  }, [giris, authYukleniyor, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (yukleniyor) return
    setYukleniyor(true)
    try {
      await login(kullanici, sifre)
      navigate('/admin', { replace: true })
    } catch (error) {
      await showError(
        'Giriş başarısız',
        error.response?.data?.mesaj || error.message || 'Kullanıcı adı veya şifre hatalı.'
      )
    } finally {
      setYukleniyor(false)
    }
  }

  if (authYukleniyor) {
    return (
      <div className="page-loading">
        <div className="spinner-border text-accent" role="status" />
      </div>
    )
  }

  return (
    <div className="login-page">
      <div className="login-split">
        <div className="login-brand">
          <div className="login-brand-inner">
            <div className="brand-logo">İK</div>
            <h1>Akıllı İşe Alım</h1>
            <p className="login-tagline">
              İnsan kaynakları ekibi için aday takip ve değerlendirme paneli
            </p>
            <ul className="login-features">
              <li>Aday listesi ve kayıt yönetimi</li>
              <li>Uygunluk kararlarını inceleme</li>
              <li>Manuel ekleme ve düzenleme</li>
            </ul>
          </div>
        </div>
        <div className="login-form-panel">
          <div className="glass-card login-card">
            <h2>İK Paneli Girişi</h2>
            <p className="text-muted-custom mb-4">Yönetici hesabınızla devam edin</p>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">Kullanıcı Adı</label>
                <input
                  type="text"
                  className="form-control form-control-dark"
                  value={kullanici}
                  onChange={(e) => setKullanici(e.target.value)}
                  required
                  autoComplete="username"
                  placeholder="admin"
                />
              </div>
              <div className="mb-4">
                <label className="form-label">Şifre</label>
                <input
                  type="password"
                  className="form-control form-control-dark"
                  value={sifre}
                  onChange={(e) => setSifre(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                />
              </div>
              <button
                type="submit"
                className="btn btn-brand w-100 d-flex align-items-center justify-content-center gap-2"
                disabled={yukleniyor}
              >
                {yukleniyor && (
                  <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                )}
                {yukleniyor ? 'Giriş yapılıyor...' : 'Panele Giriş Yap'}
              </button>
            </form>
            <p className="demo-hint mt-3 mb-0">Demo: admin / password</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminLogin
