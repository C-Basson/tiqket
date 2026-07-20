const fs = require('fs')
const path = require('path')
const { Op } = require('sequelize')
const { Request, User, SLAPolicy, Comment, AuditLog, Attachment } = require('../models')
const { withAuditContext, withTenantContext } = require('../utils/sqlSessionContext')
const { assignSLAPolicy, getSLAStatus } = require('../services/slaService')
const { emit, notifyUser } = require('../services/realtimeService')
const { sendTicketCreatedEmail, sendStatusChangedEmail, sendCommentEmail } = require('../services/emailService')
const { sendSuccess, sendError } = require('../utils/response')
const { UPLOAD_DIR } = require('../middleware/upload')

const ATTACHMENT_ATTRS = ['id', 'file_name', 'original_name', 'mime_type', 'size_bytes', 'uploaded_by_id', 'request_id', 'createdAt']

const STATUS_TRANSITIONS = {
  OPEN:        ['IN_PROGRESS', 'PENDING', 'CLOSED'],
  IN_PROGRESS: ['PENDING', 'RESOLVED', 'CLOSED'],
  PENDING:     ['IN_PROGRESS', 'CLOSED'],
  RESOLVED:    ['CLOSED'],
  CLOSED:      [],
}

const USER_ATTRS = ['id', 'name', 'email', 'role_level', 'avatar_url']

async function list(req, res, next) {
  try {
    const { status, priority, category, search, page = 1, limit = 20 } = req.query
    const where = { client_id: req.clientId }
    if (status)   where.status   = status
    if (priority) where.priority = priority
    if (category) where.category = category
    if (search)   where.title    = { [Op.iLike]: `%${search}%` }

    const offset = (Number(page) - 1) * Number(limit)
    const { count, rows } = await withTenantContext(req.clientId, (t) => Request.findAndCountAll({
      where,
      include: [
        { model: User, as: 'createdBy',  attributes: USER_ATTRS },
        { model: User, as: 'assignedTo', attributes: USER_ATTRS },
        { model: SLAPolicy, as: 'slaPolicy', attributes: ['id','name','response_time_min','resolution_time_min'] },
      ],
      order: [['created_at', 'DESC']],
      limit: Number(limit),
      offset,
      transaction: t,
    }))

    sendSuccess(res, { items: rows, total: count, page: Number(page), totalPages: Math.ceil(count / Number(limit)) })
  } catch (err) { next(err) }
}

async function getOne(req, res, next) {
  try {
    const request = await withTenantContext(req.clientId, (t) => Request.findOne({
      where: { id: req.params.id, client_id: req.clientId },
      include: [
        { model: User, as: 'createdBy',  attributes: USER_ATTRS },
        { model: User, as: 'assignedTo', attributes: USER_ATTRS },
        { model: SLAPolicy, as: 'slaPolicy' },
        {
          model: Comment, as: 'comments',
          where: req.user.role_level > 300 ? { is_internal: false } : undefined,
          required: false,
          include: [{ model: User, as: 'author', attributes: USER_ATTRS }],
          order: [['created_at', 'ASC']],
        },
        {
          model: AuditLog, as: 'auditLogs',
          include: [{ model: User, as: 'user', attributes: USER_ATTRS }],
          order: [['created_at', 'DESC']],
          limit: 50,
        },
        {
          model: Attachment, as: 'attachments',
          attributes: ATTACHMENT_ATTRS,
          include: [{ model: User, as: 'uploadedBy', attributes: USER_ATTRS }],
          order: [['created_at', 'DESC']],
        },
      ],
      transaction: t,
    }))
    if (!request) return sendError(res, 'Request not found', 404)
    sendSuccess(res, request)
  } catch (err) { next(err) }
}

async function create(req, res, next) {
  try {
    const { title, description, category, priority = 'MEDIUM' } = req.body
    if (!title || !description || !category) return sendError(res, 'title, description, and category are required')

    const full = await withAuditContext(req.user.id, req.clientId, async (t) => {
      const slaPolicy = await assignSLAPolicy(SLAPolicy, category, priority, req.clientId, t)

      const r = await Request.create({
        title, description, category, priority,
        created_by_id: req.user.id,
        client_id: req.clientId,
        sla_policy_id: slaPolicy?.id || null,
      }, { transaction: t })

      await AuditLog.create({
        client_id:   req.clientId,
        action:      'REQUEST_CREATED',
        entity_type: 'Request',
        entity_id:   r.id,
        user_id:     req.user.id,
        request_id:  r.id,
        new_value:   { title, category, priority, status: 'OPEN', sla_policy_id: slaPolicy?.id },
        ip_address:  req.ip,
      }, { transaction: t })

      return Request.findByPk(r.id, {
        include: [
          { model: User, as: 'createdBy', attributes: USER_ATTRS },
          { model: SLAPolicy, as: 'slaPolicy' },
        ],
        transaction: t,
      })
    })

    emit('ticket:created', { ...full.toJSON(), client_id: req.clientId })
    sendTicketCreatedEmail(full, req.user)

    sendSuccess(res, full, 201)
  } catch (err) { next(err) }
}

async function update(req, res, next) {
  try {
    const result = await withAuditContext(req.user.id, req.clientId, async (t) => {
      const request = await Request.findOne({ where: { id: req.params.id, client_id: req.clientId }, transaction: t })
      if (!request) return null

      const allowed = ['title', 'description', 'priority', 'category', 'assigned_to_id']
      const updates = {}
      for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key]

      const oldValue = request.toJSON()
      await request.update(updates, { transaction: t })
      await AuditLog.create({
        client_id:   req.clientId,
        action:      updates.assigned_to_id ? 'REQUEST_ASSIGNED' : 'REQUEST_UPDATED',
        entity_type: 'Request',
        entity_id:   request.id,
        user_id:     req.user.id,
        request_id:  request.id,
        old_value:   oldValue,
        new_value:   updates,
        ip_address:  req.ip,
      }, { transaction: t })

      const full = await Request.findByPk(request.id, {
        include: [
          { model: User, as: 'createdBy',  attributes: USER_ATTRS },
          { model: User, as: 'assignedTo', attributes: USER_ATTRS },
          { model: SLAPolicy, as: 'slaPolicy' },
        ],
        transaction: t,
      })

      return { id: request.id, updates, full }
    })

    if (!result) return sendError(res, 'Request not found', 404)

    emit('ticket:updated', { id: result.id, request_id: result.id, client_id: req.clientId, ...result.updates })
    sendSuccess(res, result.full)
  } catch (err) { next(err) }
}

async function changeStatus(req, res, next) {
  try {
    const { status } = req.body

    const result = await withAuditContext(req.user.id, req.clientId, async (t) => {
      const request = await Request.findOne({
        where: { id: req.params.id, client_id: req.clientId },
        include: [{ model: User, as: 'createdBy', attributes: USER_ATTRS }],
        transaction: t,
      })
      if (!request) return { notFound: true }

      const allowed = STATUS_TRANSITIONS[request.status] || []
      if (!allowed.includes(status)) {
        return { error: `Cannot transition from ${request.status} to ${status}` }
      }

      const oldStatus = request.status
      const patch = { status }
      if (status === 'RESOLVED') patch.resolved_at = new Date()
      if (status === 'CLOSED')   patch.closed_at   = new Date()

      await request.update(patch, { transaction: t })
      await AuditLog.create({
        client_id:   req.clientId,
        action:      'STATUS_CHANGED',
        entity_type: 'Request',
        entity_id:   request.id,
        user_id:     req.user.id,
        request_id:  request.id,
        old_value:   { status: oldStatus },
        new_value:   { status },
        ip_address:  req.ip,
      }, { transaction: t })

      return { request, oldStatus }
    })

    if (result.notFound) return sendError(res, 'Request not found', 404)
    if (result.error) return sendError(res, result.error)

    const { request, oldStatus } = result
    emit('ticket:status_changed', { id: request.id, request_id: request.id, client_id: req.clientId, oldStatus, newStatus: status })
    sendStatusChangedEmail(request, request.createdBy, oldStatus, status)
    sendSuccess(res, { id: request.id, status })
  } catch (err) { next(err) }
}

async function close(req, res, next) {
  try {
    const requestId = await withAuditContext(req.user.id, req.clientId, async (t) => {
      const request = await Request.findOne({ where: { id: req.params.id, client_id: req.clientId }, transaction: t })
      if (!request) return null

      await request.update({ status: 'CLOSED', closed_at: new Date() }, { transaction: t })
      await AuditLog.create({
        client_id:   req.clientId,
        action:      'REQUEST_CLOSED',
        entity_type: 'Request',
        entity_id:   request.id,
        user_id:     req.user.id,
        request_id:  request.id,
        old_value:   { status: request.status },
        new_value:   { status: 'CLOSED' },
        ip_address:  req.ip,
      }, { transaction: t })

      return request.id
    })

    if (!requestId) return sendError(res, 'Request not found', 404)
    sendSuccess(res, { id: requestId, status: 'CLOSED' })
  } catch (err) { next(err) }
}

async function listComments(req, res, next) {
  try {
    const isAgent = req.user.role_level <= 300
    const where = { request_id: req.params.id, client_id: req.clientId }
    if (!isAgent) where.is_internal = false

    const comments = await withTenantContext(req.clientId, (t) => Comment.findAll({
      where,
      include: [{ model: User, as: 'author', attributes: USER_ATTRS }],
      order: [['created_at', 'ASC']],
      transaction: t,
    }))
    sendSuccess(res, comments)
  } catch (err) { next(err) }
}

async function addComment(req, res, next) {
  try {
    const { content, is_internal = false } = req.body
    if (!content) return sendError(res, 'Content is required')

    const isAgent = req.user.role_level <= 300
    const internal = isAgent ? Boolean(is_internal) : false

    const result = await withAuditContext(req.user.id, req.clientId, async (t) => {
      const request = await Request.findOne({
        where: { id: req.params.id, client_id: req.clientId },
        include: [{ model: User, as: 'createdBy', attributes: USER_ATTRS }],
        transaction: t,
      })
      if (!request) return null

      const c = await Comment.create({
        content, is_internal: internal,
        request_id: request.id,
        author_id:  req.user.id,
        client_id:  req.clientId,
      }, { transaction: t })

      await AuditLog.create({
        client_id:   req.clientId,
        action:      'COMMENT_ADDED',
        entity_type: 'Comment',
        entity_id:   c.id,
        user_id:     req.user.id,
        request_id:  request.id,
        new_value:   { content: content.substring(0, 100), is_internal: internal },
        ip_address:  req.ip,
      }, { transaction: t })

      const full = await Comment.findByPk(c.id, {
        include: [{ model: User, as: 'author', attributes: USER_ATTRS }],
        transaction: t,
      })

      return { request, full }
    })

    if (!result) return sendError(res, 'Request not found', 404)
    const { request, full } = result

    emit('ticket:comment_added', { request_id: request.id, comment: full.toJSON(), client_id: req.clientId })
    if (!internal && request.createdBy) sendCommentEmail(request, full, request.createdBy)

    // Targeted "someone replied" push — the requester (unless it's an internal note, which
    // they can't see) and whoever's assigned, minus whoever just posted the reply.
    const recipients = new Set()
    if (!internal && request.created_by_id !== req.user.id) recipients.add(request.created_by_id)
    if (request.assigned_to_id && request.assigned_to_id !== req.user.id) recipients.add(request.assigned_to_id)
    for (const userId of recipients) {
      notifyUser(userId, {
        type: 'comment',
        request_id: request.id,
        request_title: request.title,
        author_name: req.user.name,
        is_internal: internal,
        preview: content.length > 80 ? content.slice(0, 80) + '…' : content,
      })
    }

    sendSuccess(res, full, 201)
  } catch (err) { next(err) }
}

async function listAttachments(req, res, next) {
  try {
    const result = await withTenantContext(req.clientId, async (t) => {
      const request = await Request.findOne({ where: { id: req.params.id, client_id: req.clientId }, transaction: t })
      if (!request) return null

      return Attachment.findAll({
        where: { request_id: request.id, client_id: req.clientId },
        attributes: ATTACHMENT_ATTRS,
        include: [{ model: User, as: 'uploadedBy', attributes: USER_ATTRS }],
        order: [['created_at', 'DESC']],
        transaction: t,
      })
    })
    if (!result) return sendError(res, 'Request not found', 404)
    sendSuccess(res, result)
  } catch (err) { next(err) }
}

async function addAttachment(req, res, next) {
  try {
    if (!req.file) return sendError(res, 'No file uploaded')

    const full = await withAuditContext(req.user.id, req.clientId, async (t) => {
      const request = await Request.findOne({ where: { id: req.params.id, client_id: req.clientId }, transaction: t })
      if (!request) return null

      const a = await Attachment.create({
        client_id:      req.clientId,
        request_id:     request.id,
        uploaded_by_id: req.user.id,
        file_name:      req.file.filename,
        original_name:  req.file.originalname,
        mime_type:      req.file.mimetype,
        size_bytes:     req.file.size,
      }, { transaction: t })

      await AuditLog.create({
        client_id:   req.clientId,
        action:      'ATTACHMENT_ADDED',
        entity_type: 'Attachment',
        entity_id:   a.id,
        user_id:     req.user.id,
        request_id:  request.id,
        new_value:   { original_name: req.file.originalname, size_bytes: req.file.size },
        ip_address:  req.ip,
      }, { transaction: t })

      return Attachment.findByPk(a.id, {
        attributes: ATTACHMENT_ATTRS,
        include: [{ model: User, as: 'uploadedBy', attributes: USER_ATTRS }],
        transaction: t,
      })
    })

    if (!full) {
      fs.unlink(req.file.path, () => {})
      return sendError(res, 'Request not found', 404)
    }

    emit('ticket:attachment_added', { request_id: req.params.id, attachment: full.toJSON(), client_id: req.clientId })
    sendSuccess(res, full, 201)
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => {})
    next(err)
  }
}

async function downloadAttachment(req, res, next) {
  try {
    const attachment = await withTenantContext(req.clientId, (t) => Attachment.findOne({
      where: { id: req.params.attachmentId, request_id: req.params.id, client_id: req.clientId },
      transaction: t,
    }))
    if (!attachment) return sendError(res, 'Attachment not found', 404)

    const filePath = path.join(UPLOAD_DIR, attachment.file_name)
    if (!fs.existsSync(filePath)) return sendError(res, 'File not found on disk', 404)

    res.download(filePath, attachment.original_name)
  } catch (err) { next(err) }
}

async function removeAttachment(req, res, next) {
  try {
    const result = await withAuditContext(req.user.id, req.clientId, async (t) => {
      const attachment = await Attachment.findOne({
        where: { id: req.params.attachmentId, request_id: req.params.id, client_id: req.clientId },
        transaction: t,
      })
      if (!attachment) return null

      const isAgent = req.user.role_level <= 300
      if (attachment.uploaded_by_id !== req.user.id && !isAgent) {
        return { forbidden: true }
      }

      await AuditLog.create({
        client_id:   req.clientId,
        action:      'ATTACHMENT_DELETED',
        entity_type: 'Attachment',
        entity_id:   attachment.id,
        user_id:     req.user.id,
        request_id:  attachment.request_id,
        old_value:   { original_name: attachment.original_name },
        ip_address:  req.ip,
      }, { transaction: t })
      await attachment.destroy({ transaction: t })

      return { id: attachment.id, request_id: attachment.request_id, file_name: attachment.file_name }
    })

    if (!result) return sendError(res, 'Attachment not found', 404)
    if (result.forbidden) return sendError(res, 'Insufficient permissions', 403)

    fs.unlink(path.join(UPLOAD_DIR, result.file_name), () => {})

    emit('ticket:attachment_deleted', { request_id: result.request_id, attachment_id: result.id, client_id: req.clientId })
    sendSuccess(res, { id: result.id })
  } catch (err) { next(err) }
}

module.exports = {
  list, getOne, create, update, changeStatus, close, listComments, addComment,
  listAttachments, addAttachment, downloadAttachment, removeAttachment,
}
