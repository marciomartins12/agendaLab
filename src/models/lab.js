const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Lab = sequelize.define('Lab', {
  facultyId: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING, allowNull: false },
  type: { type: DataTypes.ENUM('informatica', 'geral'), allowNull: false },
  location: { type: DataTypes.STRING },
  capacity: { type: DataTypes.INTEGER, defaultValue: 0 },
  state: { type: DataTypes.ENUM('ativo', 'manutencao', 'inativo'), defaultValue: 'ativo' },
  description: { type: DataTypes.TEXT },
  disabledReason: { type: DataTypes.TEXT },
  metadata: { type: DataTypes.JSON }
}, { tableName: 'labs', timestamps: true });

module.exports = Lab;