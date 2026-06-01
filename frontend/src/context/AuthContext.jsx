import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [giris, setGiris] = useState(false)
  const [yukleniyor, setYukleniyor] = useState(true)

  const checkAuth = useCallback(async () => {
    try {
      const res = await api.get('/api/auth/me')
      setGiris(Boolean(res.data.giris))
      return Boolean(res.data.giris)
    } catch {
      setGiris(false)
      return false
    }
  }, [])

  useEffect(() => {
    checkAuth().finally(() => setYukleniyor(false))
  }, [checkAuth])

  const login = async (kullanici, sifre) => {
    const res = await api.post('/api/auth/login', { kullanici, sifre })
    if (res.data.basari) {
      setGiris(true)
      return { basari: true }
    }
    throw new Error(res.data.mesaj || 'Giriş başarısız')
  }

  const logout = async () => {
    try {
      await api.post('/api/auth/logout')
    } catch {
      /* ignore */
    }
    setGiris(false)
  }

  return (
    <AuthContext.Provider value={{ giris, yukleniyor, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth AuthProvider içinde kullanılmalı')
  return ctx
}
