import { useEffect, useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'
import { formatDateTime, formatRelative, initials } from '@/lib/utils'
import { ACTION_LABELS, ACTION_ICONS, ACTION_COLORS, ENTITY_TYPE_COLORS, STATUS_CONFIG } from '@/lib/constants'
import { StatusBadge } from '@/components/requests/StatusBadge'
import { PriorityChip } from '@/components/requests/PriorityChip'
import { Eye, X, Search, XCircle, Pencil, ArrowRight } from 'lucide-react'

const ENTITY_TYPES = ['Request','User','SLAPolicy','Comment']

const DIFF_EXCLUDE_KEYS = new Set(['id', 'client_id', 'createdAt', 'updatedAt'])

const FIELD_LABELS: Record<string, string> = {
  assigned_to_id: 'Assigned To',
  sla_policy_id: 'SLA Policy',
  is_internal: 'Internal Note',
  is_active: 'Active',
  response_time_min: 'Response Time (min)',
  resolution_time_min: 'Resolution Time (min)',
}

function fieldLabel(key: string) {
  return FIELD_LABELS[key] ?? key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function formatDiffValue(v: any) {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function DiffValue({ fieldKey, value }: { fieldKey: string; value: any }) {
  if (fieldKey === 'status' && typeof value === 'string') return <StatusBadge status={value} />
  if (fieldKey === 'priority' && typeof value === 'string') return <PriorityChip priority={value} />
  return <span className="font-mono text-xs text-slate-700">{formatDiffValue(value)}</span>
}

function DiffRow({ fieldKey, oldVal, newVal }: { fieldKey: string; oldVal: any; newVal: any }) {
  const hasOld = oldVal !== undefined
  const hasNew = newVal !== undefined
  const changed = hasOld && hasNew && JSON.stringify(oldVal) !== JSON.stringify(newVal)
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg hover:bg-slate-50">
      <span className="text-xs font-medium text-slate-500 shrink-0">{fieldLabel(fieldKey)}</span>
      <div className="flex items-center gap-2 min-w-0">
        {changed && (
          <>
            <span className="opacity-50"><DiffValue fieldKey={fieldKey} value={oldVal} /></span>
            <ArrowRight className="w-3 h-3 text-slate-300 shrink-0" />
          </>
        )}
        <DiffValue fieldKey={fieldKey} value={hasNew ? newVal : oldVal} />
        {!hasOld && hasNew && (
          <span className="text-[10px] uppercase tracking-wide text-green-600 font-semibold">new</span>
        )}
      </div>
    </div>
  )
}

function DiffFields({ oldValue, newValue }: { oldValue: any; newValue: any }) {
  const keys = Object.keys(newValue ?? oldValue ?? {}).filter(k => !DIFF_EXCLUDE_KEYS.has(k))
  if (keys.length === 0) return <p className="text-sm text-slate-400 px-3 py-4">No field changes recorded</p>
  return (
    <div className="divide-y divide-slate-50">
      {keys.map(k => (
        <DiffRow key={k} fieldKey={k} oldVal={oldValue?.[k]} newVal={newValue?.[k]} />
      ))}
    </div>
  )
}

function StatusTimeline({ requestId }: { requestId: string }) {
  const [events, setEvents] = useState<any[] | null>(null)

  useEffect(() => {
    let cancelled = false
    setEvents(null)
    api.get('/audit', { params: { request_id: requestId, limit: 100 } }).then((res: any) => {
      if (cancelled) return
      const items = (res.data.items as any[])
        .filter(l => l.new_value?.status)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      setEvents(items)
    })
    return () => { cancelled = true }
  }, [requestId])

  if (!events) return <p className="text-xs text-slate-400 px-3 py-3">Loading timeline…</p>
  if (events.length === 0) return null

  return (
    <div className="px-3 py-3">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Status Timeline — Full Movement</p>
      {events.map((ev, i) => {
        const status = ev.new_value.status as keyof typeof STATUS_CONFIG
        const cfg = STATUS_CONFIG[status]
        const isLast = i === events.length - 1
        return (
          <div key={ev.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${cfg?.dot ?? 'bg-slate-300'}`} />
              {!isLast && <span className="w-px flex-1 bg-slate-200" />}
            </div>
            <div className={`min-w-0 ${isLast ? 'pb-1' : 'pb-4'}`}>
              <div className="flex items-center gap-2">
                <StatusBadge status={status} />
                {isLast && <span className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">Current</span>}
              </div>
              <p className="text-xs text-slate-400 mt-1">{formatDateTime(ev.createdAt)} · {ev.user?.name ?? 'System'}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function AuditPage() {
  const { canAccess } = useAuth()
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState<{ items: any[]; total: number; totalPages: number }>({ items: [], total: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [diffEntry, setDiffEntry] = useState<any>(null)

  const page = Number(params.get('page') || 1)
  const entity_type = params.get('entity_type') || ''
  const action = params.get('action') || ''

  const load = useCallback(() => {
    setLoading(true)
    const q: Record<string,string> = { page: String(page), limit: '50' }
    if (entity_type) q.entity_type = entity_type
    if (action) q.action = action
    api.get('/audit', { params: q }).then((res: any) => setData(res.data)).finally(() => setLoading(false))
  }, [page, entity_type, action])

  useEffect(() => { load() }, [load])

  if (!canAccess(100)) return (
    <div className="h-64 flex items-center justify-center">
      <div className="text-center">
        <p className="text-slate-500 text-sm">You don't have permission to view audit logs.</p>
      </div>
    </div>
  )

  const setFilter = (k: string, v: string) => { const n = new URLSearchParams(params); if(v) n.set(k,v); else n.delete(k); n.delete('page'); setParams(n) }
  const clearFilters = () => setParams(new URLSearchParams())
  const hasFilters = !!(entity_type || action)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Audit Log</h1>
        <p className="text-slate-500 text-sm mt-0.5">{data.total} events</p>
      </div>

      <div className="flex gap-3 flex-wrap items-center">
        <select value={entity_type} onChange={e => setFilter('entity_type', e.target.value)}
          className="input-field text-sm rounded-lg px-3 py-2 text-slate-700">
          <option value="">All Entity Types</option>
          {ENTITY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input value={action} onChange={e => setFilter('action', e.target.value)} placeholder="Filter by action…"
            className="input-field pl-8 pr-3 py-2 text-sm rounded-lg w-52" />
        </div>
        {hasFilters && (
          <button onClick={clearFilters} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
            <XCircle className="w-3.5 h-3.5" /> Clear filters
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-soft overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {['Timestamp','Actor','Action','Entity','Changes'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : data.items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No events found</td></tr>
            ) : data.items.map(log => {
              const Icon = ACTION_ICONS[log.action] ?? Pencil
              const color = ACTION_COLORS[log.action] ?? 'bg-slate-200 text-slate-600'
              const entityColor = ENTITY_TYPE_COLORS[log.entity_type] ?? 'bg-slate-100 text-slate-600'
              const entityCell = (
                <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${entityColor}`}>
                  {log.entity_type}
                  <span className="font-mono opacity-70">{String(log.entity_id).slice(0,8)}…</span>
                </span>
              )
              return (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="text-xs text-slate-600 font-medium">{formatDateTime(log.createdAt)}</p>
                    <p className="text-xs text-slate-400">{formatRelative(log.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="avatar-chip w-6 h-6 rounded-full text-[10px]">
                        {log.user ? initials(log.user.name) : '?'}
                      </div>
                      <span className="text-slate-700">{log.user?.name ?? <span className="text-slate-300">System</span>}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono font-medium ${color}`}>
                      <Icon className="w-3 h-3" />
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {log.request_id ? (
                      <Link to={`/requests/${log.request_id}`} className="hover:opacity-75 transition-opacity">{entityCell}</Link>
                    ) : entityCell}
                  </td>
                  <td className="px-4 py-3">
                    {(log.old_value || log.new_value) ? (
                      <button onClick={() => setDiffEntry(log)}
                        className="flex items-center gap-1 text-xs text-teal-600 hover:bg-teal-50 px-2 py-1 -mx-2 -my-1 rounded-lg transition-colors">
                        <Eye className="w-3 h-3" /> View Diff
                      </button>
                    ) : <span className="text-slate-300 text-xs">—</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {data.totalPages > 1 && (
        <div className="flex items-center gap-3 justify-center">
          <button disabled={page<=1} onClick={()=>setFilter('page',String(page-1))} className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">← Prev</button>
          <span className="text-sm text-slate-600">Page {page} of {data.totalPages}</span>
          <button disabled={page>=data.totalPages} onClick={()=>setFilter('page',String(page+1))} className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">Next →</button>
        </div>
      )}

      {diffEntry && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setDiffEntry(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${ACTION_COLORS[diffEntry.action] ?? 'bg-slate-200 text-slate-600'}`}>
                  {(() => { const Icon = ACTION_ICONS[diffEntry.action] ?? Pencil; return <Icon className="w-4 h-4" /> })()}
                </div>
                <div>
                  <p className="font-semibold text-slate-800 font-mono text-sm">{diffEntry.action}</p>
                  <p className="text-xs text-slate-400">{formatDateTime(diffEntry.createdAt)} · {diffEntry.user?.name ?? 'System'}</p>
                </div>
              </div>
              <button onClick={() => setDiffEntry(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-3 max-h-[28rem] overflow-auto">
              <DiffFields oldValue={diffEntry.old_value} newValue={diffEntry.new_value} />
              {diffEntry.request_id && diffEntry.new_value?.status && (
                <>
                  <div className="border-t border-slate-100 mt-2" />
                  <StatusTimeline requestId={diffEntry.request_id} />
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
