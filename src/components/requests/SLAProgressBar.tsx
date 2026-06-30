import { cn } from '@/lib/utils'
import { getSLAConsumedPercent, getSLAStatus, getSLADeadline, type RequestWithSLA } from '@/lib/sla'
import { SLA_STATUS_CONFIG } from '@/lib/constants'
import { formatDateTime } from '@/lib/utils'

export function SLAProgressBar({ request }: { request: RequestWithSLA }) {
  if (!request.slaPolicy) return null

  const status = getSLAStatus(request)
  const percent = getSLAConsumedPercent(request)
  const config = SLA_STATUS_CONFIG[status]
  const { responseDeadline, resolutionDeadline } = getSLADeadline(request)

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">SLA Status</span>
        <span className={cn('text-sm font-semibold', config.color)}>{config.label}</span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2">
        <div
          className={cn('h-2 rounded-full transition-all', config.bar)}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-slate-500">
        {responseDeadline && (
          <span>Response by: {formatDateTime(responseDeadline)}</span>
        )}
        {resolutionDeadline && (
          <span>Resolve by: {formatDateTime(resolutionDeadline)}</span>
        )}
      </div>
    </div>
  )
}
