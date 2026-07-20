import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <div className="h-screen flex items-center justify-center text-slate-500">Loading…</div>
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />
}
