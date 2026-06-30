'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { StatusBadge } from './StatusBadge'
import { PriorityChip } from './PriorityChip'
import { CategoryBadge } from './CategoryBadge'
import { SLACountdown } from './SLACountdown'
import { getInitials, formatRelative } from '@/lib/utils'
import { ChevronUp, ChevronDown, MessageSquare } from 'lucide-react'

interface User {
  id: string
  name: string
  email: string
}

interface SLAPolicy {
  responseTimeMin: number
  resolutionTimeMin: number
}

interface Request {
  id: string
  title: string
  category: string
  priority: string
  status: string
  createdAt: Date | string
  createdBy: User
  assignedTo?: User | null
  slaPolicy?: SLAPolicy | null
  _count: { comments: number }
}

interface RequestTableProps {
  data: Request[]
  total: number
  page: number
  totalPages: number
}

export function RequestTable({ data, total, page, totalPages }: RequestTableProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const sortBy = searchParams.get('sortBy') ?? 'createdAt'
  const sortDir = searchParams.get('sortDir') ?? 'desc'

  const handleSort = (field: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (sortBy === field) {
      params.set('sortDir', sortDir === 'asc' ? 'desc' : 'asc')
    } else {
      params.set('sortBy', field)
      params.set('sortDir', 'desc')
    }
    router.push(`${pathname}?${params.toString()}`)
  }

  const setPage = (p: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(p))
    router.push(`${pathname}?${params.toString()}`)
  }

  const SortIcon = ({ field }: { field: string }) => {
    if (sortBy !== field) return <ChevronDown className="w-3 h-3 text-slate-300" />
    return sortDir === 'asc' ? (
      <ChevronUp className="w-3 h-3 text-blue-500" />
    ) : (
      <ChevronDown className="w-3 h-3 text-blue-500" />
    )
  }

  const thClass = 'px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider'
  const sortableTh = (label: string, field: string) => (
    <th className={thClass}>
      <button
        onClick={() => handleSort(field)}
        className="flex items-center gap-1 hover:text-slate-700 transition-colors"
      >
        {label}
        <SortIcon field={field} />
      </button>
    </th>
  )

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className={thClass}>ID</th>
              {sortableTh('Title', 'title')}
              <th className={thClass}>Requester</th>
              <th className={thClass}>Category</th>
              {sortableTh('Priority', 'priority')}
              {sortableTh('Status', 'status')}
              <th className={thClass}>Assigned To</th>
              <th className={thClass}>SLA</th>
              {sortableTh('Created', 'createdAt')}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-12 text-slate-500 text-sm">
                  No requests found
                </td>
              </tr>
            ) : (
              data.map((req) => (
                <tr
                  key={req.id}
                  onClick={() => router.push(`/requests/${req.id}`)}
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                      {req.id.slice(0, 8)}
                    </span>
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-slate-800 truncate">{req.title}</span>
                      {req._count.comments > 0 && (
                        <span className="flex items-center gap-0.5 text-xs text-slate-400 shrink-0">
                          <MessageSquare className="w-3 h-3" />
                          {req._count.comments}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 text-xs font-medium shrink-0">
                        {getInitials(req.createdBy.name)}
                      </div>
                      <span className="text-sm text-slate-600 truncate max-w-[100px]">{req.createdBy.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <CategoryBadge category={req.category} />
                  </td>
                  <td className="px-4 py-3">
                    <PriorityChip priority={req.priority} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={req.status} />
                  </td>
                  <td className="px-4 py-3">
                    {req.assignedTo ? (
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-medium shrink-0">
                          {getInitials(req.assignedTo.name)}
                        </div>
                        <span className="text-xs text-slate-600 truncate max-w-[80px]">{req.assignedTo.name}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <SLACountdown request={req} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {formatRelative(req.createdAt)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}
          </p>
          <div className="flex gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1.5 text-xs rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Prev
            </button>
            <span className="px-3 py-1.5 text-xs text-slate-600">
              {page} / {totalPages}
            </span>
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
