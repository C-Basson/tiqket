import Link from 'next/link'
import { getInitials, formatRelative } from '@/lib/utils'
import { ACTION_CONFIG } from '@/lib/constants'

interface AuditLogEntry {
  id: string
  action: string
  entityType: string
  entityId: string
  createdAt: string | Date
  user?: { name: string } | null
  request?: { id: string; title: string } | null
}

function actionDescription(log: AuditLogEntry): string {
  const actor = log.user?.name ?? 'System'
  switch (log.action) {
    case 'REQUEST_CREATED': return `${actor} created a new request`
    case 'STATUS_CHANGED': return `${actor} updated request status`
    case 'COMMENT_ADDED': return `${actor} added a comment`
    case 'REQUEST_UPDATED': return `${actor} updated request details`
    case 'REQUEST_ASSIGNED': return `${actor} assigned a request`
    case 'SLA_POLICY_CREATED': return `${actor} created an SLA policy`
    case 'SLA_POLICY_UPDATED': return `${actor} updated an SLA policy`
    case 'SLA_POLICY_DELETED': return `${actor} deactivated an SLA policy`
    default: return `${actor} performed ${log.action}`
  }
}

export function ActivityFeed({ logs }: { logs: AuditLogEntry[] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 text-sm">Recent Activity</h3>
        <Link href="/audit" className="text-xs text-blue-600 hover:text-blue-700 font-medium">
          View all →
        </Link>
      </div>
      <div className="divide-y divide-slate-50">
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">No activity yet</p>
        ) : (
          logs.map((log) => {
            const config = ACTION_CONFIG[log.action] ?? { label: log.action, color: 'bg-gray-100 text-gray-600' }
            return (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 text-xs font-semibold shrink-0">
                  {log.user ? getInitials(log.user.name) : 'SY'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700">
                    {actionDescription(log)}
                    {log.request && (
                      <>
                        {' on '}
                        <Link
                          href={`/requests/${log.request.id}`}
                          className="text-blue-600 hover:underline font-medium"
                        >
                          {log.request.title}
                        </Link>
                      </>
                    )}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${config.color}`}>
                      {config.label}
                    </span>
                    <span className="text-xs text-slate-400">{formatRelative(log.createdAt)}</span>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
