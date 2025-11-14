const { Setting } = require('../models');

async function getSetting(facultyId, key, defaultValue) {
  const s = await Setting.findOne({ where: { facultyId, key } });
  return s ? s.value : defaultValue;
}

async function getLeadDays(facultyId) {
  // Prefer new admin UI key, fallback to legacy
  const v1 = await getSetting(facultyId, 'lead_time_days', null);
  const v = v1 != null ? v1 : await getSetting(facultyId, 'default_booking_lead_days', '3');
  return parseInt(v, 10);
}

async function getInstallExtraDays(facultyId) {
  // Prefer new admin UI key, fallback to legacy
  const v1 = await getSetting(facultyId, 'extra_wait_install_days', null);
  const v = v1 != null ? v1 : await getSetting(facultyId, 'install_software_extra_days', '0');
  return parseInt(v, 10);
}

module.exports = { getSetting, getLeadDays, getInstallExtraDays };
// Add monthly booking limit getter
async function getMonthlyBookingLimit(facultyId) {
  const v = await getSetting(facultyId, 'monthly_booking_limit_per_professor', null);
  const n = parseInt(v, 10);
  // If not set or invalid/<=0, treat as unlimited
  return isNaN(n) || n <= 0 ? Number.MAX_SAFE_INTEGER : n;
}

module.exports.getMonthlyBookingLimit = getMonthlyBookingLimit;