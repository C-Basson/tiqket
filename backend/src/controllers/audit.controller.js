const { Op } = require('sequelize')
const { AuditLog, User } = require('../models')
const { withTenantContext } = require('../utils/sqlSessionContext')
const { sendSuccess } = require('../utils/response')

async function list(req, res, next) {
  try {
    const { entity_type, action, user_id, request_id, date_from, date_to, page = 1, limit = 50 } = req.query
    const where = { client_id: req.clientId }
    if (entity_type) where.entity_type = entity_type
    if (action)      where.action      = { [Op.iLike]: `%${action}%` }
    if (user_id)     where.user_id     = user_id
    if (request_id)  where.request_id  = request_id
    if (date_from || date_to) {
      where.created_at = {}
      if (date_from) where.created_at[Op.gte] = new Date(date_from)
      if (date_to)   where.created_at[Op.lte] = new Date(date_to)
    }

    const offset = (Number(page) - 1) * Number(limit)
    const { count, rows } = await withTenantContext(req.clientId, (t) => AuditLog.findAndCountAll({
      where,
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email', 'role_level'] }],
      order: [['created_at', 'DESC']],
      limit: Number(limit),
      offset,
      transaction: t,
    }))

    sendSuccess(res, { items: rows, total: count, page: Number(page), totalPages: Math.ceil(count / Number(limit)) })
  } catch (err) { next(err) }
}

module.exports = { list }
