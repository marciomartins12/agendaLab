const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Booking = sequelize.define('Booking', {
  labId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  dataInicio: { type: DataTypes.DATE, allowNull: false },
  dataFim: { type: DataTypes.DATE, allowNull: false },
  status: { type: DataTypes.ENUM('pendente', 'confirmado', 'cancelado'), defaultValue: 'pendente' },
  purpose: { type: DataTypes.STRING },
  requestedSoftwares: { type: DataTypes.JSON }
}, {
  tableName: 'bookings',
  timestamps: true,
  indexes: [
    { fields: ['labId', 'dataInicio', 'dataFim'] }
  ]
});

module.exports = Booking;