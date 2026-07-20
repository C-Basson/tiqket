const sequelize = require('../config/database')

const User       = require('./User')(sequelize)
const SLAPolicy  = require('./SLAPolicy')(sequelize)
const Request    = require('./Request')(sequelize)
const Comment    = require('./Comment')(sequelize)
const AuditLog   = require('./AuditLog')(sequelize)
const Attachment = require('./Attachment')(sequelize)

// Associations
User.hasMany(Request,    { foreignKey: 'created_by_id',  as: 'createdRequests' })
User.hasMany(Request,    { foreignKey: 'assigned_to_id', as: 'assignedRequests' })
Request.belongsTo(User,  { foreignKey: 'created_by_id',  as: 'createdBy' })
Request.belongsTo(User,  { foreignKey: 'assigned_to_id', as: 'assignedTo' })

SLAPolicy.hasMany(Request, { foreignKey: 'sla_policy_id', as: 'requests' })
Request.belongsTo(SLAPolicy, { foreignKey: 'sla_policy_id', as: 'slaPolicy' })

Request.hasMany(Comment,   { foreignKey: 'request_id', as: 'comments', onDelete: 'CASCADE' })
Comment.belongsTo(Request, { foreignKey: 'request_id', as: 'request' })
Comment.belongsTo(User,    { foreignKey: 'author_id',  as: 'author' })

AuditLog.belongsTo(User,    { foreignKey: 'user_id',    as: 'user' })
AuditLog.belongsTo(Request, { foreignKey: 'request_id', as: 'request' })
Request.hasMany(AuditLog,   { foreignKey: 'request_id', as: 'auditLogs' })

Request.hasMany(Attachment,   { foreignKey: 'request_id', as: 'attachments', onDelete: 'CASCADE' })
Attachment.belongsTo(Request, { foreignKey: 'request_id', as: 'request' })
Attachment.belongsTo(User,    { foreignKey: 'uploaded_by_id', as: 'uploadedBy' })

module.exports = { sequelize, User, SLAPolicy, Request, Comment, AuditLog, Attachment }
