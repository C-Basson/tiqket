import { useState, useEffect, FormEvent } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import api from '@/services/api'
import { formatDuration } from '@/lib/utils'

const CATEGORIES = ['BUG','FEATURE_REQUEST','QUESTION','BILLING','INTEGRATION','OTHER']
const PRIORITIES = ['CRITICAL','HIGH','MEDIUM','LOW']

export function SLAFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const [form, setForm] = useState({ name:'', description:'', category:'', priority:'', response_time_min:'', resolution_time_min:'', is_active: true })
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    api.get(`/sla/${id}`).then((res: any) => {
      const p = res.data
      setForm({ name: p.name, description: p.description||'', category: p.category||'', priority: p.priority||'', response_time_min: String(p.response_time_min), resolution_time_min: String(p.resolution_time_min), is_active: p.is_active })
    }).finally(() => setLoading(false))
  }, [id])

  const set = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }))

  async function save(e: FormEvent) {
    e.preventDefault(); setError('')
    const body = { ...form, response_time_min: Number(form.response_time_min), resolution_time_min: Number(form.resolution_time_min), category: form.category || null, priority: form.priority || null }
    setSaving(true)
    try {
      if (isEdit) { await api.patch(`/sla/${id}`, body) }
      else { await api.post('/sla', body) }
      navigate('/sla')
    } catch (err: any) { setError(err.error || 'Save failed') }
    finally { setSaving(false) }
  }

  const responseMins = Number(form.response_time_min)
  const resolutionMins = Number(form.resolution_time_min)

  if (loading) return <div className="text-slate-500 text-sm">Loading…</div>

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/sla" className="text-slate-400 hover:text-slate-600"><ArrowLeft className="w-4 h-4" /></Link>
        <h1 className="text-xl font-bold text-slate-900">{isEdit ? 'Edit' : 'New'} SLA Policy</h1>
      </div>

      <form onSubmit={save} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-soft space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Name <span className="text-red-500">*</span></label>
          <input value={form.name} onChange={e => set('name', e.target.value)} required
            className="input-field w-full rounded-lg px-3 py-2.5 text-sm"
            placeholder="e.g. IT Critical" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
          <textarea value={form.description} onChange={e => set('description', e.target.value)} rows={2}
            className="input-field w-full rounded-lg px-3 py-2.5 text-sm resize-none"
            placeholder="Optional notes about this policy" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
            <select value={form.category} onChange={e => set('category', e.target.value)}
              className="input-field w-full rounded-lg px-3 py-2.5 text-sm">
              <option value="">All Categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_',' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
            <select value={form.priority} onChange={e => set('priority', e.target.value)}
              className="input-field w-full rounded-lg px-3 py-2.5 text-sm">
              <option value="">All Priorities</option>
              {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Response Time <span className="text-red-500">*</span></label>
            <div className="relative">
              <input type="number" value={form.response_time_min} onChange={e => set('response_time_min', e.target.value)} min="1" required
                className="input-field w-full rounded-lg px-3 py-2.5 text-sm pr-16" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">minutes</span>
            </div>
            {responseMins > 0 && <p className="text-xs text-slate-400 mt-1">= {formatDuration(responseMins)}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Resolution Time <span className="text-red-500">*</span></label>
            <div className="relative">
              <input type="number" value={form.resolution_time_min} onChange={e => set('resolution_time_min', e.target.value)} min="1" required
                className="input-field w-full rounded-lg px-3 py-2.5 text-sm pr-16" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">minutes</span>
            </div>
            {resolutionMins > 0 && <p className="text-xs text-slate-400 mt-1">= {formatDuration(resolutionMins)}</p>}
          </div>
        </div>

        {responseMins > 0 && resolutionMins > 0 && (
          <div className="bg-teal-50 border border-teal-100 rounded-lg p-3 text-xs text-teal-700">
            Based on this policy: first response within <strong>{formatDuration(responseMins)}</strong>, resolved within <strong>{formatDuration(resolutionMins)}</strong>
            {(form.category || form.priority) && ` — applies to ${form.category||'all categories'} × ${form.priority||'all priorities'}`}
          </div>
        )}

        {isEdit && (
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={e => set('is_active', e.target.checked)} className="rounded" />
            Active
          </label>
        )}

        {error && <p className="text-red-500 text-sm">{error}</p>}
        <div className="flex gap-3 pt-1">
          <Link to="/sla" className="px-4 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">Cancel</Link>
          <button type="submit" disabled={saving}
            className="btn-primary flex-1 py-2.5 rounded-lg text-sm">
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Policy'}
          </button>
        </div>
      </form>
    </div>
  )
}
