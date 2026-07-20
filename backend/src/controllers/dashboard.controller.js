const { Op } = require('sequelize')
const { Request, AuditLog, User, SLAPolicy, Comment } = require('../models')
const { checkSLABreach } = require('../services/slaService')
const { withTenantContext } = require('../utils/sqlSessionContext')
const { sendSuccess } = require('../utils/response')
const { subDays, startOfDay, format } = require('date-fns')

async function stats(req, res, next) {
  try {
    const clientId = req.clientId

    const data = await withTenantContext(clientId, async (t) => {
      // Open + in progress counts
      const [openCount, inProgressCount] = await Promise.all([
        Request.count({ where: { client_id: clientId, status: 'OPEN' }, transaction: t }),
        Request.count({ where: { client_id: clientId, status: 'IN_PROGRESS' }, transaction: t }),
      ])

      // Active requests for SLA health
      const activeRequests = await Request.findAll({
        where: { client_id: clientId, status: { [Op.notIn]: ['RESOLVED', 'CLOSED'] } },
        include: [{ model: SLAPolicy, as: 'slaPolicy' }],
        transaction: t,
      })
      const withSLA = activeRequests.filter(r => r.slaPolicy)
      const breachedRequests = withSLA.filter(r => checkSLABreach(r))
      const slaHealthPct = withSLA.length
        ? Math.round(((withSLA.length - breachedRequests.length) / withSLA.length) * 100)
        : 100

      // Avg first response this month — time from request creation to the first reply
      // from a team-leader-or-above user (role_level <= 300, same threshold the app treats as "agent")
      const thisMonth = new Date(); thisMonth.setDate(1); thisMonth.setHours(0,0,0,0)
      const requestsThisMonth = await Request.findAll({
        where: { client_id: clientId, created_at: { [Op.gte]: thisMonth } },
        include: [{ model: SLAPolicy, as: 'slaPolicy', attributes: ['response_time_min'] }],
        attributes: ['id', 'createdAt'],
        transaction: t,
      })
      const requestIds = requestsThisMonth.map(r => r.id)
      const comments = requestIds.length
        ? await Comment.findAll({
            where: { client_id: clientId, request_id: { [Op.in]: requestIds } },
            include: [{ model: User, as: 'author', attributes: ['role_level'] }],
            order: [['created_at', 'ASC']],
            transaction: t,
          })
        : []
      const firstAgentReplyAt = new Map()
      for (const c of comments) {
        if (!c.author || c.author.role_level > 300) continue
        if (!firstAgentReplyAt.has(c.request_id)) firstAgentReplyAt.set(c.request_id, c.createdAt)
      }
      const responseTimes = []
      const responseTargets = []
      for (const r of requestsThisMonth) {
        const replyAt = firstAgentReplyAt.get(r.id)
        if (!replyAt) continue
        responseTimes.push((new Date(replyAt) - new Date(r.createdAt)) / 60000)
        if (r.slaPolicy) responseTargets.push(r.slaPolicy.response_time_min)
      }
      const avgFirstResponseMin = responseTimes.length
        ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
        : 0
      const avgResponseTargetMin = responseTargets.length
        ? Math.round(responseTargets.reduce((a, b) => a + b, 0) / responseTargets.length)
        : null

      // Last 7 days chart data
      const days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), 6 - i))
      const chartData = await Promise.all(days.map(async (day) => {
        const start = startOfDay(day)
        const end   = new Date(start); end.setDate(end.getDate() + 1)
        const [created, resolvedDay] = await Promise.all([
          Request.count({ where: { client_id: clientId, created_at: { [Op.gte]: start, [Op.lt]: end } }, transaction: t }),
          Request.count({ where: { client_id: clientId, resolved_at: { [Op.gte]: start, [Op.lt]: end } }, transaction: t }),
        ])
        return { date: format(day, 'EEE'), created, resolved: resolvedDay }
      }))

      // Recent activity
      const recentActivity = await AuditLog.findAll({
        where: { client_id: clientId },
        include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }],
        order: [['created_at', 'DESC']],
        limit: 25,
        transaction: t,
      })

      // Breached request details
      const breachedDetails = breachedRequests.slice(0, 10).map(r => ({
        id: r.id, title: r.title, priority: r.priority, status: r.status,
        created_at: r.createdAt, slaPolicy: r.slaPolicy,
      }))

      return {
        open_count:        openCount,
        in_progress_count: inProgressCount,
        active_breaches:   breachedRequests.length,
        active_with_sla:   withSLA.length,
        sla_health_pct:    slaHealthPct,
        avg_first_response_min: avgFirstResponseMin,
        avg_response_target_min: avgResponseTargetMin,
        chart_data:        chartData,
        breached_requests: breachedDetails,
        recent_activity:   recentActivity,
      }
    })

    sendSuccess(res, data)
  } catch (err) { next(err) }
}

module.exports = { stats }
