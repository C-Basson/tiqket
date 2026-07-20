import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ticket, ShieldCheck, Clock, AlertTriangle, Pencil, ArrowUpRight } from 'lucide-react'
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import api from '@/services/api'
import { cn, formatRelative, formatDateTime, formatDuration } from '@/lib/utils'
import { ACTION_LABELS, ACTION_ICONS, ACTION_COLORS, STATUS_CONFIG } from '@/lib/constants'
import { PriorityChip } from '@/components/requests/PriorityChip'
import { StatusBadge } from '@/components/requests/StatusBadge'
import { useSocket } from '@/hooks/useSocket'

interface Stats {
  open_count: number
  in_progress_count: number
  active_breaches: number
  active_with_sla: number
  sla_health_pct: number
  avg_first_response_min: number
  avg_response_target_min: number | null
  chart_data: { date: string; created: number; resolved: number }[]
  breached_requests: { id: string; title: string; priority: string; created_at: string }[]
  recent_activity: { id: string; action: string; entity_type: string; entity_id: string; request_id?: string | null; createdAt: string; user?: { name: string }; new_value?: { status?: string } | null }[]
}

type Tone = 'brand' | 'green' | 'amber' | 'red' | 'slate'

const TONE_STYLES: Record<Tone, { text: string; icon: string }> = {
  brand:  { text: 'text-teal-600',   icon: 'bg-teal-50 text-teal-600' },
  green:  { text: 'text-green-600',  icon: 'bg-green-50 text-green-600' },
  amber:  { text: 'text-amber-600',  icon: 'bg-amber-50 text-amber-600' },
  red:    { text: 'text-red-600',    icon: 'bg-red-50 text-red-600' },
  slate:  { text: 'text-slate-600',  icon: 'bg-slate-100 text-slate-500' },
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null
  const max = Math.max(...data, 1)
  const min = Math.min(...data, 0)
  const range = max - min || 1
  const w = 72, h = 28
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w
    const y = h - ((v - min) / range) * h
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function StatCard({ icon: Icon, label, value, tone, footer }: { icon: any; label: string; value: string | number; tone: Tone; footer?: React.ReactNode }) {
  const { text, icon } = TONE_STYLES[tone]
  return (
    <div className="group bg-white border border-slate-200/70 rounded-2xl p-5 shadow-soft hover:shadow-glow hover:border-teal-200 transition-all duration-200">
      <div className="flex items-center gap-3 mb-3.5">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${icon}`}>
          <Icon className="w-5 h-5" />
        </div>
        <p className="text-sm text-slate-500 font-medium">{label}</p>
      </div>
      <p className={`text-3xl font-bold tracking-tight ${text}`}>{value}</p>
      {footer && <div className="flex items-center justify-between mt-3">{footer}</div>}
    </div>
  )
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-md px-3 py-2 text-xs">
      <p className="font-medium text-slate-700 mb-1.5">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2 py-0.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
          <span className="text-slate-500">{p.name}</span>
          <span className="font-semibold text-slate-800 ml-auto tabular-nums">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

export function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [activityFilter, setActivityFilter] = useState<string>('ALL')

  function loadStats() {
    api.get('/dashboard').then((res: any) => setStats(res.data)).finally(() => setLoading(false))
  }

  useEffect(() => { loadStats() }, [])
  useSocket((event) => { if (event.startsWith('ticket:')) loadStats() })

  if (loading) return <div className="text-slate-500 text-sm">Loading dashboard…</div>
  if (!stats) return null

  const healthTone: Tone = stats.sla_health_pct >= 90 ? 'green' : stats.sla_health_pct >= 70 ? 'amber' : 'red'
  const breachTone: Tone = stats.active_breaches > 0 ? 'red' : 'slate'

  const activityStatuses = (Object.keys(STATUS_CONFIG) as (keyof typeof STATUS_CONFIG)[])
    .filter(key => stats.recent_activity.some(log => log.new_value?.status === key))
  const filteredActivity = activityFilter === 'ALL'
    ? stats.recent_activity
    : stats.recent_activity.filter(log => log.new_value?.status === activityFilter)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Service desk overview</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard icon={Ticket} label="Open Requests" value={stats.open_count + stats.in_progress_count} tone="brand"
          footer={<>
            <span className="text-xs text-slate-400">Last 7 days</span>
            <Sparkline data={stats.chart_data.map(d => d.created)} color="#0d9488" />
          </>} />
        <StatCard icon={ShieldCheck} label="SLA Health" value={`${stats.sla_health_pct}%`} tone={healthTone}
          footer={
            <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold',
              stats.active_breaches > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700')}>
              {stats.active_breaches > 0 ? `${stats.active_breaches} breached now` : 'All within SLA'}
            </span>
          } />
        <StatCard icon={Clock} label="Avg First Response" value={stats.avg_first_response_min ? formatDuration(stats.avg_first_response_min) : '—'} tone="slate"
          footer={<span className="text-xs text-slate-400">{stats.avg_response_target_min ? `Target < ${formatDuration(stats.avg_response_target_min)}` : 'This month'}</span>} />
        <StatCard icon={AlertTriangle} label="Active Breaches" value={stats.active_breaches} tone={breachTone}
          footer={<span className="text-xs text-slate-400">{stats.active_with_sla} tickets tracked</span>} />
      </div>

      <div className="grid grid-cols-5 gap-4">
        <div className="col-span-3 bg-white border border-slate-200/70 rounded-2xl p-5 shadow-soft">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Requests — Last 7 Days</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.chart_data} barCategoryGap="30%" barGap={2}>
              <defs>
                <linearGradient id="createdGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2dd4bf" />
                  <stop offset="100%" stopColor="#0d9488" />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} allowDecimals={false} width={28} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#475569' }} iconType="circle" iconSize={8} />
              <Bar dataKey="created"  name="Created"  fill="url(#createdGradient)" radius={[4, 4, 0, 0]} maxBarSize={20} />
              <Bar dataKey="resolved" name="Resolved" fill="#22c55e" radius={[4, 4, 0, 0]} maxBarSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="col-span-2 bg-white border border-slate-200/70 rounded-2xl shadow-soft overflow-hidden">
          <div className="px-5 py-4 border-b border-red-100 bg-red-50/70 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Active Breaches
            </h2>
            {stats.breached_requests.length > 0 && (
              <span className="text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                {stats.breached_requests.length}
              </span>
            )}
          </div>
          <div className="divide-y divide-slate-100 max-h-56 overflow-auto">
            {stats.breached_requests.length === 0 ? (
              <div className="px-5 py-6 text-center text-sm text-green-600">All requests within SLA ✓</div>
            ) : stats.breached_requests.map(r => (
              <Link key={r.id} to={`/requests/${r.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                <PriorityChip priority={r.priority} />
                <span className="text-sm text-slate-700 truncate flex-1">{r.title}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200/70 rounded-2xl shadow-soft">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-slate-700 shrink-0">Recent Activity</h2>
          <Link to="/audit" className="text-xs text-teal-600 hover:underline flex items-center gap-1 shrink-0">View all →</Link>
        </div>

        {activityStatuses.length > 0 && (
          <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={() => setActivityFilter('ALL')}
              className={cn(
                'px-2.5 py-1 rounded-full text-xs font-medium border transition-colors shrink-0',
                activityFilter === 'ALL'
                  ? 'bg-teal-600 text-white border-transparent'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:text-slate-700'
              )}
            >
              All
            </button>
            {activityStatuses.map(key => {
              const cfg = STATUS_CONFIG[key]
              const active = activityFilter === key
              return (
                <button
                  key={key}
                  onClick={() => setActivityFilter(key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors shrink-0',
                    active
                      ? 'bg-teal-600 text-white border-transparent'
                      : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:text-slate-700'
                  )}
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', active ? 'bg-white' : cfg.dot)} />
                  {cfg.label}
                </button>
              )
            })}
          </div>
        )}

        <div className="p-2">
          {filteredActivity.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-slate-400">No activity to show</div>
          ) : filteredActivity.map(log => {
            const Icon = ACTION_ICONS[log.action] ?? Pencil
            const color = ACTION_COLORS[log.action] ?? 'bg-slate-200 text-slate-600'
            const status = log.new_value?.status
            const content = (
              <>
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 leading-relaxed">
                    <span className="font-medium text-slate-900">{log.user?.name ?? 'System'}</span>
                    {' '}{ACTION_LABELS[log.action] ?? log.action}{' '}
                    <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-xs font-mono align-middle">{log.entity_type}</span>
                    {status && (
                      <span className="inline-block align-middle ml-1.5">
                        <StatusBadge status={status} />
                      </span>
                    )}
                  </p>
                </div>
                <span title={formatDateTime(log.createdAt)} className="text-xs text-slate-400 shrink-0 whitespace-nowrap tabular-nums">
                  {formatRelative(log.createdAt)}
                </span>
              </>
            )
            const rowClass = 'flex items-start gap-3 px-3 py-2.5 rounded-xl transition-colors'
            return log.request_id ? (
              <Link key={log.id} to={`/requests/${log.request_id}`} className={`${rowClass} hover:bg-slate-50`}>
                {content}
              </Link>
            ) : (
              <div key={log.id} className={rowClass}>{content}</div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
