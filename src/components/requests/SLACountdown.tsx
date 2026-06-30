'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface SLAPolicy {
  responseTimeMin: number
  resolutionTimeMin: number
}

interface RequestForSLA {
  createdAt: Date | string
  status: string
  slaPolicy?: SLAPolicy | null
}

function computeCountdown(request: RequestForSLA) {
  if (!request.slaPolicy) return { text: 'No SLA', status: 'none' as const }
  if (request.status === 'RESOLVED' || request.status === 'CLOSED') {
    return { text: 'Resolved', status: 'ok' as const }
  }

  const created = new Date(request.createdAt).getTime()
  const deadlineMs = created + request.slaPolicy.resolutionTimeMin * 60 * 1000
  const remaining = deadlineMs - Date.now()

  if (remaining <= 0) return { text: 'BREACHED', status: 'breached' as const }

  const totalMs = request.slaPolicy.resolutionTimeMin * 60 * 1000
  const percentRemaining = remaining / totalMs

  const h = Math.floor(remaining / 3600000)
  const m = Math.floor((remaining % 3600000) / 60000)
  const s = Math.floor((remaining % 60000) / 1000)

  const text = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  const status = percentRemaining <= 0.2 ? ('warning' as const) : ('ok' as const)

  return { text, status }
}

export function SLACountdown({ request }: { request: RequestForSLA }) {
  const [state, setState] = useState(() => computeCountdown(request))

  useEffect(() => {
    if (!request.slaPolicy || request.status === 'RESOLVED' || request.status === 'CLOSED') return

    const id = setInterval(() => {
      setState(computeCountdown(request))
    }, 1000)
    return () => clearInterval(id)
  }, [request])

  return (
    <span
      className={cn(
        'font-mono text-xs font-semibold',
        state.status === 'breached' && 'text-red-600',
        state.status === 'warning' && 'text-amber-600',
        state.status === 'ok' && 'text-green-600',
        state.status === 'none' && 'text-slate-400'
      )}
    >
      {state.text}
    </span>
  )
}
