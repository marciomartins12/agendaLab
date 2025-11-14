const cron = require('node-cron');
const dayjs = require('dayjs');
const { Op } = require('sequelize');
const { Booking, User, NotificationLog, Lab } = require('../models');
const emailService = require('../services/emailService');

const job = cron.schedule('*/30 * * * *', async () => {
  const now = dayjs();
  const targetStart = now.add(24, 'hour').toDate();
  const targetEnd = now.add(24, 'hour').add(30, 'minute').toDate();
  try {
    const bookings = await Booking.findAll({
      where: {
        status: 'confirmado',
        dataInicio: { [Op.between]: [targetStart, targetEnd] }
      },
      include: [User, Lab]
    });
    for (const b of bookings) {
      const exists = await NotificationLog.findOne({ where: { userId: b.userId, type: 'reminder', message: `booking:${b.id}` } });
      if (!exists) {
        await emailService.sendReminder(b);
        await NotificationLog.create({ userId: b.userId, type: 'reminder', message: `booking:${b.id}`, sentAt: new Date() });
      }
    }
  } catch (e) {
    console.error('Falha no job de lembretes', e);
  }
}, { scheduled: false });

module.exports = { start: () => job.start() };