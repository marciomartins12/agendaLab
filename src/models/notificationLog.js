const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const NotificationLog = sequelize.define('NotificationLog', {
  userId: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.STRING, allowNull: false },
  message: { type: DataTypes.TEXT },
  sentAt: { type: DataTypes.DATE }
}, { tableName: 'notification_logs', timestamps: false });

module.exports = NotificationLog;