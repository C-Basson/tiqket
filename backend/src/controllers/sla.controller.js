const { SLAPolicy, Request, AuditLog } = require('../models')
const { checkSLABreach } = require('../services/slaService')
const { withAuditContext, withTenantContext } = require('../utils/sqlSessionContext')
const { sendSuccess, sendError } = require('../utils/response')

async function _withCompliance(policy, transaction) {
  const active = await Request.findAll({
    where: { sla_policy_id: policy.id },
    include: [{ model: SLAPolicy, as: 'slaPolicy' }],
    transaction,
  })
  const nonClosed = active.filter(r => !['RESOLVED','CLOSED'].includes(r.status))
  const breached = nonClosed.filter(r => checkSLABreach(r)).length
  const compliancePct = nonClosed.length
    ? Math.round(((nonClosed.length - breached) / nonClosed.length) * 100)
    : 100
  return { ...policy.toJSON(), active_requests: nonClosed.length, breached_requests: breached, compliance_pct: compliancePct }
}

async function list(req, res, next) {
  try {
    const withStats = await withTenantContext(req.clientId, async (t) => {
      const policies = await SLAPolicy.findAll({
        where: { client_id: req.clientId },
        order: [['created_at', 'ASC']],
        transaction: t,
      })
      return Promise.all(policies.map(p => _withCompliance(p, t)))
    })
    sendSuccess(res, withStats)
  } catch (err) { next(err) }
}

async function getOne(req, res, next) {
  try {
    const result = await withTenantContext(req.clientId, async (t) => {
      const policy = await SLAPolicy.findOne({ where: { id: req.params.id, client_id: req.clientId }, transaction: t })
      if (!policy) return null
      return _withCompliance(policy, t)
    })
    if (!result) return sendError(res, 'Policy not found', 404)
    sendSuccess(res, result)
  } catch (err) { next(err) }
}

async function create(req, res, next) {
  try {
    const { name, description, category, priority, response_time_min, resolution_time_min } = req.body
    if (!name || !response_time_min || !resolution_time_min) {
      return sendError(res, 'name, response_time_min, and resolution_time_min are required')
    }
    if (Number(response_time_min) >= Number(resolution_time_min)) {
      return sendError(res, 'resolution_time_min must be greater than response_time_min')
    }

    const policy = await withAuditContext(req.user.id, req.clientId, async (t) => {
      const p = await SLAPolicy.create({
        name, description, category: category || null, priority: priority || null,
        response_time_min: Number(response_time_min),
        resolution_time_min: Number(resolution_time_min),
        client_id: req.clientId,
      }, { transaction: t })

      await AuditLog.create({
        client_id:   req.clientId,
        action:      'SLA_POLICY_CREATED',
        entity_type: 'SLAPolicy',
        entity_id:   p.id,
        user_id:     req.user.id,
        new_value:   p.toJSON(),
        ip_address:  req.ip,
      }, { transaction: t })

      return p
    })

    sendSuccess(res, policy, 201)
  } catch (err) { next(err) }
}

async function update(req, res, next) {
  try {
    const policy = await withAuditContext(req.user.id, req.clientId, async (t) => {
      const p = await SLAPolicy.findOne({ where: { id: req.params.id, client_id: req.clientId }, transaction: t })
      if (!p) return null

      const oldValue = p.toJSON()
      const allowed = ['name', 'description', 'category', 'priority', 'response_time_min', 'resolution_time_min', 'is_active']
      const updates = {}
      for (const k of allowed) if (req.body[k] !== undefined) updates[k] = req.body[k]

      await p.update(updates, { transaction: t })
      await AuditLog.create({
        client_id:   req.clientId,
        action:      'SLA_POLICY_UPDATED',
        entity_type: 'SLAPolicy',
        entity_id:   p.id,
        user_id:     req.user.id,
        old_value:   oldValue,
        new_value:   updates,
        ip_address:  req.ip,
      }, { transaction: t })

      return p
    })

    if (!policy) return sendError(res, 'Policy not found', 404)
    sendSuccess(res, policy)
  } catch (err) { next(err) }
}

async function remove(req, res, next) {
  try {
    const policyId = await withAuditContext(req.user.id, req.clientId, async (t) => {
      const policy = await SLAPolicy.findOne({ where: { id: req.params.id, client_id: req.clientId }, transaction: t })
      if (!policy) return null

      await policy.update({ is_active: false }, { transaction: t })
      await AuditLog.create({
        client_id:   req.clientId,
        action:      'SLA_POLICY_DEACTIVATED',
        entity_type: 'SLAPolicy',
        entity_id:   policy.id,
        user_id:     req.user.id,
        old_value:   { is_active: true },
        new_value:   { is_active: false },
        ip_address:  req.ip,
      }, { transaction: t })

      return policy.id
    })

    if (!policyId) return sendError(res, 'Policy not found', 404)
    sendSuccess(res, { id: policyId, is_active: false })
  } catch (err) { next(err) }
}

module.exports = { list, getOne, create, update, remove }
