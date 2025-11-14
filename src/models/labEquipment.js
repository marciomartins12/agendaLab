const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const LabEquipment = sequelize.define(
  'LabEquipment',
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    labId: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING, allowNull: false },
  },
  {
    tableName: 'lab_equipments',
    timestamps: false,
    indexes: [
      { fields: ['labId'] },
    ],
  }
);

module.exports = LabEquipment;