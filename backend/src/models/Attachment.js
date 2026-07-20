const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  return sequelize.define('Attachment', {
    id:             { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    client_id:      { type: DataTypes.UUID, allowNull: false },
    request_id:     { type: DataTypes.UUID, allowNull: false },
    uploaded_by_id: { type: DataTypes.UUID, allowNull: false },
    file_name:      { type: DataTypes.STRING, allowNull: false },
    original_name:  { type: DataTypes.STRING, allowNull: false },
    mime_type:      { type: DataTypes.STRING, allowNull: false },
    size_bytes:     { type: DataTypes.INTEGER, allowNull: false },
  }, { tableName: 'tiqket_attachments', underscored: true, updatedAt: false })
}
