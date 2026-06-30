import Link from 'next/link'
import { AlertTriangle, CheckCircle } from 'lucide-react'
import { PriorityChip } from '@/components/requests/PriorityChip'
import { formatRelative } from '@/lib/utils'

interface BreachedRequest {
  id: string
  title: string
  priority: string
  createdAt: string | Date
}

export function SLABreachAlert({ requests }: { requests: BreachedRequest[] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-red-500" />
        <h3 className="font-semibold text-slate-900 text-sm">Active SLA Breaches</h3>
        {requests.length > 0 && (
          <span className="ml-auto bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">
            {requests.length}
          </span>
        )}
      </div>
      <div className="divide-y divide-slate-50">
        {requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <CheckCircle className="w-8 h-8 text-green-400 mb-2" />
            <p className="text-sm font-medium text-slate-600">All requests within SLA</p>
            <p className="text-xs text-slate-400">No active breaches</p>
          </div>
        ) : (
          requests.slice(0, 8).map((r) => (
            <Link
              key={r.id}
              href={`/requests/${r.id}`}
              className="flex items-start gap-3 px-5 py-3 hover:bg-slate-50 transition-colors"
            >
              <PriorityChip priority={r.priority} />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-800 font-medium truncate">{r.title}</p>
                <p className="text-xs text-red-500 mt-0.5">
                  Breached {formatRelative(r.createdAt)}
                </p>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
