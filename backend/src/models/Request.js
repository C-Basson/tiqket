const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  return sequelize.define('Request', {
    id:             { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    client_id:      { type: DataTypes.UUID, allowNull: false },
    title:          { type: DataTypes.STRING, allowNull: false },
    description:    { type: DataTypes.TEXT, allowNull: false },
    category:       { type: DataTypes.STRING, allowNull: false },
    priority:       { type: DataTypes.STRING, defaultValue: 'MEDIUM' },
    status:         { type: DataTypes.STRING, defaultValue: 'OPEN' },
    created_by_id:  { type: DataTypes.UUID, allowNull: false },
    assigned_to_id: { type: DataTypes.UUID },
    sla_policy_id:  { type: DataTypes.UUID },
    resolved_at:    { type: DataTypes.DATE },
    closed_at:      { type: DataTypes.DATE },
  }, {
    tableName: 'tiqket_requests',
    underscored: true,
    indexes: [
      { fields: ['client_id', 'status'] },
      { fields: ['assigned_to_id'] },
    ],
  })
}
