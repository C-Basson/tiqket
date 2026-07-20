import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import api from '@/services/api'
import { StatusBadge } from '@/components/requests/StatusBadge'
import { PriorityChip } from '@/components/requests/PriorityChip'
import { SLACountdown } from '@/components/requests/SLACountdown'
import { formatRelative } from '@/lib/utils'
import { useSocket } from '@/hooks/useSocket'

const STATUSES = ['OPEN','IN_PROGRESS','PENDING','RESOLVED','CLOSED']
const PRIORITIES = ['CRITICAL','HIGH','MEDIUM','LOW']
const CATEGORIES = ['BUG','FEATURE_REQUEST','QUESTION','BILLING','INTEGRATION','OTHER']

export function RequestsPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [data, setData] = useState<{ items: any[]; total: number; totalPages: number }>({ items: [], total: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)

  const page = Number(params.get('page') || 1)
  const status   = params.get('status')   || ''
  const priority = params.get('priority') || ''
  const category = params.get('category') || ''
  const search   = params.get('search')   || ''

  const load = useCallback(() => {
    setLoading(true)
    const q: Record<string,string> = { page: String(page) }
    if (status)   q.status   = status
    if (priority) q.priority = priority
    if (category) q.category = category
    if (search)   q.search   = search
    api.get('/requests', { params: q }).then((res: any) => setData(res.data)).finally(() => setLoading(false))
  }, [page, status, priority, category, search])

  useEffect(() => { load() }, [load])
  useSocket((event) => { if (event.startsWith('ticket:')) load() })

  const setFilter = (key: string, val: string) => {
    const next = new URLSearchParams(params)
    if (val) next.set(key, val); else next.delete(key)
    next.delete('page')
    setParams(next)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Requests</h1>
          <p className="text-slate-500 text-sm mt-0.5">{data.total} total</p>
        </div>
        <Link to="/requests/new" className="btn-primary flex items-center gap-2 text-sm px-4 py-2 rounded-lg">
          <Plus className="w-4 h-4" /> New Request
        </Link>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            value={search} onChange={e => setFilter('search', e.target.value)}
            placeholder="Search requests…"
            className="input-field pl-8 pr-3 py-2 text-sm rounded-lg w-52"
          />
        </div>
        {([['status', STATUSES], ['priority', PRIORITIES], ['category', CATEGORIES]] as [string, string[]][]).map(([key, opts]) => (
          <select key={key} value={params.get(key) || ''} onChange={e => setFilter(key, e.target.value)}
            className="input-field text-sm rounded-lg px-3 py-2 text-slate-700">
            <option value="">All {key.charAt(0).toUpperCase() + key.slice(1)}s</option>
            {opts.map(o => <option key={o} value={o}>{o.replace('_',' ')}</option>)}
          </select>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {['ID','Title','Requester','Category','Priority','Status','Assigned To','SLA','Created'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400 text-sm">Loading…</td></tr>
            ) : data.items.length === 0 ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400 text-sm">No requests found</td></tr>
            ) : data.items.map(r => (
              <tr key={r.id} onClick={() => navigate(`/requests/${r.id}`)} className="hover:bg-slate-50 cursor-pointer transition-colors">
                <td className="px-4 py-3 font-mono text-xs text-slate-400">{r.id.slice(0,8)}</td>
                <td className="px-4 py-3 font-medium text-slate-800 max-w-xs truncate">{r.title}</td>
                <td className="px-4 py-3 text-slate-600">{r.createdBy?.name ?? '—'}</td>
                <td className="px-4 py-3 text-slate-500 text-xs">{r.category.replace('_',' ')}</td>
                <td className="px-4 py-3"><PriorityChip priority={r.priority} /></td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-3 text-slate-500">{r.assignedTo?.name ?? <span className="text-slate-300">Unassigned</span>}</td>
                <td className="px-4 py-3"><SLACountdown request={r} /></td>
                <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{formatRelative(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.totalPages > 1 && (
        <div className="flex items-center gap-3 justify-center">
          <button disabled={page <= 1} onClick={() => setFilter('page', String(page-1))} className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">← Prev</button>
          <span className="text-sm text-slate-600">Page {page} of {data.totalPages}</span>
          <button disabled={page >= data.totalPages} onClick={() => setFilter('page', String(page+1))} className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">Next →</button>
        </div>
      )}
    </div>
  )
}
