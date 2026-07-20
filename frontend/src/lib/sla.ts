import { addMinutes, differenceInMilliseconds } from 'date-fns'

interface SLAPolicy {
  response_time_min: number
  resolution_time_min: number
}

interface RequestWithSLA {
  createdAt: string | Date
  status: string
  resolved_at?: string | Date | null
  slaPolicy?: SLAPolicy | null
}

export function getSLADeadline(request: RequestWithSLA) {
  if (!request.slaPolicy) return { responseDeadline: null, resolutionDeadline: null }
  const created = new Date(request.createdAt)
  return {
    responseDeadline:   addMinutes(created, request.slaPolicy.response_time_min),
    resolutionDeadline: addMinutes(created, request.slaPolicy.resolution_time_min),
  }
}

export function getSLAStatus(request: RequestWithSLA): 'ok' | 'warning' | 'breached' | 'none' {
  if (!request.slaPolicy) return 'none'
  if (request.status === 'RESOLVED' || request.status === 'CLOSED') return 'ok'
  const { resolutionDeadline } = getSLADeadline(request)
  if (!resolutionDeadline) return 'none'
  const now = new Date()
  if (now > resolutionDeadline) return 'breached'
  const created = new Date(request.createdAt)
  const totalMs = differenceInMilliseconds(resolutionDeadline, created)
  const remainingMs = differenceInMilliseconds(resolutionDeadline, now)
  return (remainingMs / totalMs) <= 0.2 ? 'warning' : 'ok'
}

export function getSLAConsumedPercent(request: RequestWithSLA): number {
  if (!request.slaPolicy) return 0
  const { resolutionDeadline } = getSLADeadline(request)
  if (!resolutionDeadline) return 0
  const created = new Date(request.createdAt)
  const totalMs = differenceInMilliseconds(resolutionDeadline, created)
  const elapsedMs = differenceInMilliseconds(new Date(), created)
  return Math.min(100, Math.round((elapsedMs / totalMs) * 100))
}

interface SLAPolicyOption {
  id: string
  category: string | null
  priority: string | null
  response_time_min: number
  resolution_time_min: number
  is_active: boolean
}

// Mirrors the specificity order in backend/src/services/slaService.js assignSLAPolicy:
// exact (category+priority) > category-only > priority-only > catch-all
export function matchSLAPolicy(policies: SLAPolicyOption[], category: string, priority: string): SLAPolicyOption | null {
  const active = policies.filter(p => p.is_active)
  return (
    active.find(p => p.category === category && p.priority === priority) ??
    active.find(p => p.category === category && !p.priority) ??
    active.find(p => !p.category && p.priority === priority) ??
    active.find(p => !p.category && !p.priority) ??
    null
  )
}
