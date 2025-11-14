const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const LabSoftware = sequelize.define(
  'LabSoftware',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    labId: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
  },
  {
    tableName: 'lab_softwares',
    timestamps: false,
    indexes: [
      { fields: ['labId'] },
    ],
  }
);

module.exports = LabSoftware;