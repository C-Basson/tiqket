import { useState, FormEvent } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { LOGO_URL } from '@/lib/constants'

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) return <Navigate to="/" replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err: any) {
      setError(err.error || 'Invalid credentials')
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-grid-glow flex items-center justify-center p-4" style={{ backgroundColor: '#f6f7fb' }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src={LOGO_URL} alt="Tiqket" className="w-24 h-24 mx-auto mb-4 object-contain" />
          <h1 className="text-2xl font-extrabold tracking-tight"><span className="text-slate-900">TiQ</span><span className="text-teal-600">ket</span></h1>
          <p className="text-slate-500 text-sm mt-0.5">PlateIQ Support Desk</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-soft">
          <div>
            <label className="block text-slate-700 text-sm font-medium mb-1.5">Email</label>
            <input
              type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="input-field w-full rounded-lg px-3 py-2.5 text-sm placeholder-slate-400"
              placeholder="you@example.com" required
            />
          </div>
          <div>
            <label className="block text-slate-700 text-sm font-medium mb-1.5">Password</label>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)}
              className="input-field w-full rounded-lg px-3 py-2.5 text-sm placeholder-slate-400"
              placeholder="••••••••" required
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button
            type="submit" disabled={loading}
            className="btn-primary w-full py-2.5 rounded-lg text-sm"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="text-center text-slate-400 text-xs mt-6">
          Demo: admin@tiqket.dev / Admin123!
        </p>
      </div>
    </div>
  )
}
