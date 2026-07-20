const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  return sequelize.define('Comment', {
    id:          { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    client_id:   { type: DataTypes.UUID, allowNull: false },
    content:     { type: DataTypes.TEXT, allowNull: false },
    is_internal: { type: DataTypes.BOOLEAN, defaultValue: false },
    request_id:  { type: DataTypes.UUID, allowNull: false },
    author_id:   { type: DataTypes.UUID, allowNull: false },
  }, { tableName: 'tiqket_comments', underscored: true })
}
