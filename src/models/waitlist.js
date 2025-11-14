const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Waitlist = sequelize.define('Waitlist', {
  labId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  desiredStart: { type: DataTypes.DATE, allowNull: false },
  desiredEnd: { type: DataTypes.DATE, allowNull: false }
}, { tableName: 'waitlists', timestamps: true });

module.exports = Waitlist;