const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Faculty = sequelize.define('Faculty', {
  name: { type: DataTypes.STRING, allowNull: false }
}, { tableName: 'faculties', timestamps: true });

module.exports = Faculty;