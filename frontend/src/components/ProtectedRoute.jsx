import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function ProtectedRoute({ children }) {
  const { giris, yukleniyor } = useAuth()

  if (yukleniyor) {
    return (
      <div className="page-loading">
        <div className="spinner-border text-accent" role="status">
          <span className="visually-hidden">Yükleniyor...</span>
        </div>
      </div>
    )
  }

  if (!giris) {
    return <Navigate to="/admin/login" replace />
  }

  return children
}

export default ProtectedRoute
