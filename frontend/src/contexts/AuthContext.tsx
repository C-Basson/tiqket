import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from '@/services/api'

interface AuthUser {
  id: string
  name: string
  email: string
  role_level: number
  client_id: string
}

interface AuthContextType {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  canAccess: (maxLevel: number) => boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('tiqket_token')
    if (!token) { setIsLoading(false); return }
    api.get('/auth/me').then((res: any) => {
      setUser(res.data)
    }).catch(() => {
      localStorage.removeItem('tiqket_token')
    }).finally(() => setIsLoading(false))
  }, [])

  async function login(email: string, password: string) {
    const res: any = await api.post('/auth/login', { email, password })
    localStorage.setItem('tiqket_token', res.data.token)
    setUser(res.data.user)
  }

  function logout() {
    localStorage.removeItem('tiqket_token')
    setUser(null)
  }

  const canAccess = (maxLevel: number) => !!user && user.role_level <= maxLevel

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout, canAccess }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
