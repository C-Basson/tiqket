import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'
import { formatDuration } from '@/lib/utils'

export function SLAPage() {
  const { canAccess } = useAuth()
  const navigate = useNavigate()
  const [policies, setPolicies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  function load() {
    api.get('/sla').then((res: any) => setPolicies(res.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  async function toggleActive(id: string, current: boolean) {
    await api.patch(`/sla/${id}`, { is_active: !current })
    load()
  }

  async function deletePolicy(id: string) {
    if (!confirm('Deactivate this policy?')) return
    await api.delete(`/sla/${id}`)
    load()
  }

  const overall = policies.length
    ? Math.round(policies.reduce((a, p) => a + (p.compliance_pct ?? 100), 0) / policies.length)
    : 100

  const circumference = 2 * Math.PI * 40
  const stroke = circumference - (overall / 100) * circumference
  const ringColor = overall >= 90 ? '#22c55e' : overall >= 70 ? '#f59e0b' : '#ef4444'

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">SLA Policies</h1>
          <p className="text-slate-500 text-sm mt-0.5">{policies.length} policies</p>
        </div>
        {canAccess(200) && (
          <Link to="/sla/new" className="btn-primary flex items-center gap-2 text-sm px-4 py-2 rounded-lg">
            <Plus className="w-4 h-4" /> New Policy
          </Link>
        )}
      </div>

      <div className="flex items-center gap-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-soft">
        <svg width="100" height="100" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="10" />
          <circle cx="50" cy="50" r="40" fill="none" stroke={ringColor} strokeWidth="10"
            strokeDasharray={circumference} strokeDashoffset={stroke}
            strokeLinecap="round" transform="rotate(-90 50 50)" className="transition-all duration-700" />
          <text x="50" y="54" textAnchor="middle" fontSize="16" fontWeight="bold" fill={ringColor}>{overall}%</text>
        </svg>
        <div>
          <p className="text-lg font-bold text-slate-800">Overall SLA Compliance</p>
          <p className="text-sm text-slate-500">Across all {policies.filter(p=>p.is_active).length} active policies</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-soft overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {['Policy','Category','Priority','Response','Resolution','Active Req.','Compliance','Status',''].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : policies.map(p => {
              const pct = p.compliance_pct ?? 100
              const pctColor = pct >= 90 ? 'bg-green-100 text-green-700' : pct >= 70 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{p.name}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{p.category?.replace('_',' ') || <span className="text-slate-300">All</span>}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{p.priority || <span className="text-slate-300">All</span>}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDuration(p.response_time_min)}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDuration(p.resolution_time_min)}</td>
                  <td className="px-4 py-3 text-slate-600">{p.active_requests}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${pctColor}`}>{pct}%</span></td>
                  <td className="px-4 py-3">
                    <button onClick={() => canAccess(200) && toggleActive(p.id, p.is_active)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${p.is_active ? 'bg-green-500' : 'bg-slate-300'}`}>
                      <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${p.is_active ? 'translate-x-4' : 'translate-x-0.5'}`} />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => navigate(`/sla/${p.id}`)} className="text-slate-400 hover:text-teal-600"><Pencil className="w-3.5 h-3.5" /></button>
                      {canAccess(100) && <button onClick={() => deletePolicy(p.id)} className="text-slate-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
