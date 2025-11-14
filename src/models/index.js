const sequelize = require('../config/database');
const Faculty = require('./faculty');
const User = require('./user');
const Lab = require('./lab');
const Booking = require('./booking');
const Setting = require('./setting');
const Waitlist = require('./waitlist');
const NotificationLog = require('./notificationLog');
const LabEquipment = require('./labEquipment');
const LabSoftware = require('./labSoftware');

Faculty.hasMany(User, { foreignKey: 'facultyId' });
User.belongsTo(Faculty, { foreignKey: 'facultyId' });

Faculty.hasMany(Lab, { foreignKey: 'facultyId' });
Lab.belongsTo(Faculty, { foreignKey: 'facultyId' });

Lab.hasMany(Booking, { foreignKey: 'labId' });
Booking.belongsTo(Lab, { foreignKey: 'labId' });

User.hasMany(Booking, { foreignKey: 'userId' });
Booking.belongsTo(User, { foreignKey: 'userId' });

Faculty.hasMany(Setting, { foreignKey: 'facultyId' });
Setting.belongsTo(Faculty, { foreignKey: 'facultyId' });

Lab.hasMany(Waitlist, { foreignKey: 'labId' });
Waitlist.belongsTo(Lab, { foreignKey: 'labId' });

User.hasMany(Waitlist, { foreignKey: 'userId' });
Waitlist.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(NotificationLog, { foreignKey: 'userId' });
NotificationLog.belongsTo(User, { foreignKey: 'userId' });

// Equipment/Software associations per lab
Lab.hasMany(LabEquipment, { foreignKey: 'labId', as: 'Equipments' });
LabEquipment.belongsTo(Lab, { foreignKey: 'labId' });

Lab.hasMany(LabSoftware, { foreignKey: 'labId', as: 'Softwares' });
LabSoftware.belongsTo(Lab, { foreignKey: 'labId' });

module.exports = {
  sequelize,
  Faculty,
  User,
  Lab,
  Booking,
  Setting,
  Waitlist,
  NotificationLog,
  LabEquipment,
  LabSoftware
};