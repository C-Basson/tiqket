const { addMinutes, differenceInMilliseconds } = require('date-fns')

function getSLADeadline(request) {
  if (!request.slaPolicy) return { responseDeadline: null, resolutionDeadline: null }
  const created = new Date(request.created_at || request.createdAt)
  return {
    responseDeadline: addMinutes(created, request.slaPolicy.response_time_min),
    resolutionDeadline: addMinutes(created, request.slaPolicy.resolution_time_min),
  }
}

function getSLAStatus(request) {
  if (!request.slaPolicy) return 'none'
  if (request.status === 'RESOLVED' || request.status === 'CLOSED') return 'ok'

  const { resolutionDeadline } = getSLADeadline(request)
  if (!resolutionDeadline) return 'none'

  const now = new Date()
  if (now > resolutionDeadline) return 'breached'

  const created = new Date(request.created_at || request.createdAt)
  const totalMs = differenceInMilliseconds(resolutionDeadline, created)
  const remainingMs = differenceInMilliseconds(resolutionDeadline, now)
  return (remainingMs / totalMs) <= 0.2 ? 'warning' : 'ok'
}

function checkSLABreach(request) {
  return getSLAStatus(request) === 'breached'
}

function getSLAConsumedPercent(request) {
  if (!request.slaPolicy) return 0
  const { resolutionDeadline } = getSLADeadline(request)
  if (!resolutionDeadline) return 0
  const created = new Date(request.created_at || request.createdAt)
  const totalMs = differenceInMilliseconds(resolutionDeadline, created)
  const elapsedMs = differenceInMilliseconds(new Date(), created)
  return Math.min(100, Math.round((elapsedMs / totalMs) * 100))
}

// Auto-assign SLA policy: most specific match first
async function assignSLAPolicy(SLAPolicy, category, priority, clientId, transaction) {
  const policies = await SLAPolicy.findAll({
    where: { client_id: clientId, is_active: true },
    order: [['created_at', 'ASC']],
    transaction,
  })

  // Specificity order: both match > category only > priority only > catch-all
  const exact = policies.find(p => p.category === category && p.priority === priority)
  if (exact) return exact

  const catOnly = policies.find(p => p.category === category && !p.priority)
  if (catOnly) return catOnly

  const priOnly = policies.find(p => !p.category && p.priority === priority)
  if (priOnly) return priOnly

  return policies.find(p => !p.category && !p.priority) || null
}

module.exports = { getSLADeadline, getSLAStatus, checkSLABreach, getSLAConsumedPercent, assignSLAPolicy }
