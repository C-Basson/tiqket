const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  return sequelize.define('AuditLog', {
    id:          { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    client_id:   { type: DataTypes.UUID, allowNull: false },
    action:      { type: DataTypes.STRING, allowNull: false },
    entity_type: { type: DataTypes.STRING, allowNull: false },
    entity_id:   { type: DataTypes.UUID, allowNull: false },
    old_value:   { type: DataTypes.JSONB },
    new_value:   { type: DataTypes.JSONB },
    ip_address:  { type: DataTypes.STRING },
    user_id:     { type: DataTypes.UUID },
    request_id:  { type: DataTypes.UUID },
  }, {
    tableName: 'tiqket_audit_logs',
    underscored: true,
    updatedAt: false,
    indexes: [
      { fields: ['client_id', 'created_at'] },
      { fields: ['entity_id', 'entity_type'] },
    ],
  })
}
