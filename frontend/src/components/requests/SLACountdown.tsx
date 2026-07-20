import { useEffect, useState } from 'react'
import { cn, formatCountdown } from '@/lib/utils'
import { getSLADeadline, getSLAStatus } from '@/lib/sla'

interface Props {
  request: {
    createdAt: string
    status: string
    slaPolicy?: { response_time_min: number; resolution_time_min: number } | null
  }
}

export function SLACountdown({ request }: Props) {
  const [, setTick] = useState(0)

  useEffect(() => {
    if (!request.slaPolicy || ['RESOLVED', 'CLOSED'].includes(request.status)) return
    const id = setInterval(() => setTick(t => t + 1), 1000)
    return () => clearInterval(id)
  }, [request.slaPolicy, request.status])

  if (!request.slaPolicy) return <span className="text-xs text-gray-400">No SLA</span>
  if (request.status === 'RESOLVED' || request.status === 'CLOSED') {
    return <span className="text-xs text-green-600 font-medium">Resolved</span>
  }

  const { resolutionDeadline } = getSLADeadline(request)
  const slaStatus = getSLAStatus(request)

  if (!resolutionDeadline) return <span className="text-xs text-gray-400">—</span>

  return (
    <span className={cn('text-xs font-mono font-semibold', {
      'text-green-600': slaStatus === 'ok',
      'text-amber-600': slaStatus === 'warning',
      'text-red-600 animate-pulse': slaStatus === 'breached',
    })}>
      {formatCountdown(resolutionDeadline)}
    </span>
  )
}
