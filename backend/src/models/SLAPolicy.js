const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  return sequelize.define('SLAPolicy', {
    id:                  { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    client_id:           { type: DataTypes.UUID, allowNull: false },
    name:                { type: DataTypes.STRING, allowNull: false },
    description:         { type: DataTypes.TEXT },
    category:            { type: DataTypes.STRING },
    priority:            { type: DataTypes.STRING },
    response_time_min:   { type: DataTypes.INTEGER, allowNull: false },
    resolution_time_min: { type: DataTypes.INTEGER, allowNull: false },
    is_active:           { type: DataTypes.BOOLEAN, defaultValue: true },
  }, { tableName: 'tiqket_sla_policies', underscored: true })
}
