const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id:          { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    client_id:   { type: DataTypes.UUID, allowNull: false },
    name:        { type: DataTypes.STRING, allowNull: false },
    email:       { type: DataTypes.STRING, allowNull: false },
    password:    { type: DataTypes.STRING, allowNull: false },
    role_level:  { type: DataTypes.INTEGER, defaultValue: 500 },
    avatar_url:  { type: DataTypes.STRING },
  }, {
    tableName: 'tiqket_users',
    underscored: true,
    indexes: [{ unique: true, fields: ['email'] }],
  })
  return User
}
