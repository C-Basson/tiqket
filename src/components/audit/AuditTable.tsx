'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { formatDateTime, getInitials } from '@/lib/utils'
import { ACTION_CONFIG } from '@/lib/constants'
import { DiffViewer } from './DiffViewer'

interface AuditLog {
  id: string
  action: string
  entityType: string
  entityId: string
  createdAt: string | Date
  oldValue?: Record<string, unknown> | null
  newValue?: Record<string, unknown> | null
  user?: { id: string; name: string } | null
  request?: { id: string; title: string } | null
}

interface AuditTableProps {
  data: AuditLog[]
  total: number
  page: number
  totalPages: number
}

export function AuditTable({ data, total, page, totalPages }: AuditTableProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const setPage = (p: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(p))
    router.push(`${pathname}?${params.toString()}`)
  }

  const thClass = 'px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider'

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className={thClass}>Timestamp</th>
              <th className={thClass}>Actor</th>
              <th className={thClass}>Action</th>
              <th className={thClass}>Entity</th>
              <th className={thClass}>Changes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-slate-500 text-sm">No audit logs found</td>
              </tr>
            ) : (
              data.map((log) => {
                const config = ACTION_CONFIG[log.action] ?? { label: log.action, color: 'bg-gray-100 text-gray-600' }
                return (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      {log.user ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 text-xs font-medium shrink-0">
                            {getInitials(log.user.name)}
                          </div>
                          <span className="text-sm text-slate-700 truncate max-w-[100px]">{log.user.name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">System</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${config.color}`}>
                        {config.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-slate-500 mr-1">{log.entityType}</span>
                      {log.request ? (
                        <Link
                          href={`/requests/${log.request.id}`}
                          className="text-xs text-blue-600 hover:underline truncate max-w-[140px] inline-block"
                        >
                          {log.request.title}
                        </Link>
                      ) : (
                        <span className="font-mono text-xs text-slate-500">{log.entityId.slice(0, 8)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <DiffViewer oldValue={log.oldValue} newValue={log.newValue} />
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Showing {(page - 1) * 50 + 1}–{Math.min(page * 50, total)} of {total}
          </p>
          <div className="flex gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1.5 text-xs rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Prev
            </button>
            <span className="px-3 py-1.5 text-xs text-slate-600">{page} / {totalPages}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1.5 text-xs rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
