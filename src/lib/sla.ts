import { addMinutes } from 'date-fns'

export type RequestWithSLA = {
  createdAt: Date | string
  status: string
  resolvedAt?: Date | string | null
  slaPolicy: {
    responseTimeMin: number
    resolutionTimeMin: number
  } | null
}

export function getSLADeadline(request: RequestWithSLA) {
  if (!request.slaPolicy) return { responseDeadline: null, resolutionDeadline: null }
  const created = new Date(request.createdAt)
  return {
    responseDeadline: addMinutes(created, request.slaPolicy.responseTimeMin),
    resolutionDeadline: addMinutes(created, request.slaPolicy.resolutionTimeMin),
  }
}

export function getSLAStatus(request: RequestWithSLA): 'ok' | 'warning' | 'breached' | 'none' {
  if (!request.slaPolicy) return 'none'
  if (request.status === 'RESOLVED' || request.status === 'CLOSED') return 'ok'

  const { resolutionDeadline } = getSLADeadline(request)
  if (!resolutionDeadline) return 'none'

  const now = new Date()
  if (now > resolutionDeadline) return 'breached'

  const totalMs = resolutionDeadline.getTime() - new Date(request.createdAt).getTime()
  const remainingMs = resolutionDeadline.getTime() - now.getTime()
  const percentRemaining = remainingMs / totalMs

  return percentRemaining <= 0.2 ? 'warning' : 'ok'
}

export function checkSLABreach(request: RequestWithSLA): boolean {
  return getSLAStatus(request) === 'breached'
}

export function getSLAConsumedPercent(request: RequestWithSLA): number {
  if (!request.slaPolicy) return 0
  const { resolutionDeadline } = getSLADeadline(request)
  if (!resolutionDeadline) return 0

  if (request.status === 'RESOLVED' || request.status === 'CLOSED') return 100

  const totalMs = resolutionDeadline.getTime() - new Date(request.createdAt).getTime()
  const elapsedMs = Date.now() - new Date(request.createdAt).getTime()
  return Math.min(100, Math.round((elapsedMs / totalMs) * 100))
}
