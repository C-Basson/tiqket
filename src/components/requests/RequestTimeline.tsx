import { formatDateTime } from '@/lib/utils'
import { ACTION_CONFIG } from '@/lib/constants'
import { getInitials } from '@/lib/utils'

interface AuditLog {
  id: string
  action: string
  createdAt: Date | string
  oldValue?: Record<string, unknown> | null
  newValue?: Record<string, unknown> | null
  user?: { name: string } | null
}

function describeLog(log: AuditLog): string {
  const actor = log.user?.name ?? 'System'
  switch (log.action) {
    case 'REQUEST_CREATED': return `${actor} created this request`
    case 'STATUS_CHANGED':
      return `${actor} changed status from ${log.oldValue?.status ?? '?'} → ${log.newValue?.status ?? '?'}`
    case 'COMMENT_ADDED': return `${actor} added a comment`
    case 'REQUEST_UPDATED': return `${actor} updated request details`
    case 'REQUEST_ASSIGNED':
      return `${actor} updated assignment`
    default: return `${actor} performed ${log.action}`
  }
}

export function RequestTimeline({ logs }: { logs: AuditLog[] }) {
  const sorted = [...logs].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  )

  return (
    <div className="space-y-0">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">Activity Timeline</h3>
      <div className="relative">
        <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-slate-100" />
        <div className="space-y-3">
          {sorted.map((log) => {
            const config = ACTION_CONFIG[log.action] ?? { label: log.action, color: 'bg-gray-100 text-gray-600' }
            return (
              <div key={log.id} className="relative flex items-start gap-4 pl-8">
                <div className="absolute left-0 w-7 h-7 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center text-xs font-semibold text-slate-500 shrink-0">
                  {log.user ? getInitials(log.user.name) : 'S'}
                </div>
                <div className="flex-1 pt-0.5">
                  <p className="text-sm text-slate-700">{describeLog(log)}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${config.color}`}>
                      {config.label}
                    </span>
                    <span className="text-xs text-slate-400">{formatDateTime(log.createdAt)}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
