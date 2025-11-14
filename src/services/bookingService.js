const { sequelize, Booking, Lab, User } = require('../models');
const { Op } = require('sequelize');
const dayjs = require('dayjs');
const settingsService = require('./settingsService');
const emailService = require('./emailService');

async function createBooking({ labId, userId, dataInicio, dataFim, requestedSoftwares = [] }) {
  return await sequelize.transaction(async (t) => {
    const lab = await Lab.findByPk(labId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!lab) throw new Error('Lab inexistente');
    if (lab.state !== 'ativo') throw new Error('Lab indisponível');

    const user = await User.findByPk(userId, { transaction: t });

    const leadDays = await settingsService.getLeadDays(user.facultyId);
    let extraDays = 0;
    const installed = (lab.metadata && Array.isArray(lab.metadata.softwares)) ? lab.metadata.softwares : [];
    const missing = (requestedSoftwares || []).filter(s => !installed.includes(s));
    if (missing.length > 0) {
      extraDays = await settingsService.getInstallExtraDays(user.facultyId);
    }
    const earliest = dayjs().add(leadDays + extraDays, 'day');
    if (dayjs(dataInicio).isBefore(earliest)) {
      throw new Error(`Data de início deve ser >= hoje + ${leadDays + extraDays} dias`);
    }

    // Política: limite mensal de agendamentos por professor
    const monthlyLimit = await settingsService.getMonthlyBookingLimit(user.facultyId);
    if (Number.isFinite(monthlyLimit)) {
      const startOfMonth = dayjs(dataInicio).startOf('month').toDate();
      const endOfMonth = dayjs(dataInicio).endOf('month').toDate();
      const monthCount = await Booking.count({
        where: {
          userId,
          status: { [Op.ne]: 'cancelado' },
          dataInicio: { [Op.gte]: startOfMonth, [Op.lte]: endOfMonth }
        },
        transaction: t,
        lock: t.LOCK.UPDATE
      });
      if (monthCount >= monthlyLimit) {
        throw new Error(`Limite mensal de ${monthlyLimit} agendamentos por professor atingido`);
      }
    }

    // Checagem de conflito: intervalo existente inicia antes do novo fim e termina após o novo início
    const conflicts = await Booking.count({
      where: {
        labId,
        status: { [Op.ne]: 'cancelado' },
        [Op.and]: [
          { dataInicio: { [Op.lt]: dataFim } },
          { dataFim: { [Op.gt]: dataInicio } }
        ]
      },
      transaction: t,
      lock: t.LOCK.UPDATE
    });
    if (conflicts > 0) {
      throw new Error('Horário já ocupado para este laboratório. Escolha outro horário ou dia.');
    }

    const booking = await Booking.create({
      labId, userId, dataInicio, dataFim, status: 'pendente', purpose: null, requestedSoftwares
    }, { transaction: t });

    const fullBooking = await Booking.findByPk(booking.id, { include: [User, Lab], transaction: t });

    try { await emailService.sendBookingCreated(fullBooking); } catch (e) { console.error('Falha ao enviar email de agendamento', e); }
    return fullBooking;
  });
}

// Check availability and policy constraints without creating a booking
async function checkAvailability({ labId, userId, dataInicio, dataFim, requestedSoftwares = [] }) {
  const t = await sequelize.transaction();
  try {
    const lab = await Lab.findByPk(labId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!lab) throw new Error('Lab inexistente');
    if (lab.state !== 'ativo') throw new Error(lab.disabledReason ? `Indisponível: ${lab.disabledReason}` : 'Lab indisponível');

    const user = await User.findByPk(userId, { transaction: t });

    const leadDays = await settingsService.getLeadDays(user.facultyId);
    let extraDays = 0;
    const installed = (lab.metadata && Array.isArray(lab.metadata.softwares)) ? lab.metadata.softwares : [];
    const missing = (requestedSoftwares || []).filter(s => !installed.includes(s));
    if (missing.length > 0) {
      extraDays = await settingsService.getInstallExtraDays(user.facultyId);
    }
    const earliest = dayjs().add(leadDays + extraDays, 'day');
    if (dayjs(dataInicio).isBefore(earliest)) {
      throw new Error(`Data de início deve ser >= hoje + ${leadDays + extraDays} dias`);
    }

    // Política: limite mensal de agendamentos por professor
    const monthlyLimit = await settingsService.getMonthlyBookingLimit(user.facultyId);
    if (Number.isFinite(monthlyLimit)) {
      const startOfMonth = dayjs(dataInicio).startOf('month').toDate();
      const endOfMonth = dayjs(dataInicio).endOf('month').toDate();
      const monthCount = await Booking.count({
        where: {
          userId,
          status: { [Op.ne]: 'cancelado' },
          dataInicio: { [Op.gte]: startOfMonth, [Op.lte]: endOfMonth }
        },
        transaction: t,
        lock: t.LOCK.UPDATE
      });
      if (monthCount >= monthlyLimit) {
        throw new Error(`Limite mensal de ${monthlyLimit} agendamentos por professor atingido`);
      }
    }

    const conflicts = await Booking.count({
      where: {
        labId,
        status: { [Op.ne]: 'cancelado' },
        [Op.and]: [
          { dataInicio: { [Op.lt]: dataFim } },
          { dataFim: { [Op.gt]: dataInicio } }
        ]
      },
      transaction: t,
      lock: t.LOCK.UPDATE
    });
    if (conflicts > 0) {
      throw new Error('Horário já ocupado para este laboratório. Escolha outro horário ou dia.');
    }
    await t.commit();
    return { ok: true };
  } catch (e) {
    await t.rollback();
    return { ok: false, error: e.message };
  }
}

async function cancelFutureBookingsForLab(labId) {
  return await sequelize.transaction(async (t) => {
    const now = new Date();
    const bookings = await Booking.findAll({
      where: { labId, status: { [Op.ne]: 'cancelado' }, dataInicio: { [Op.gt]: now } },
      include: [User, Lab],
      transaction: t,
      lock: t.LOCK.UPDATE
    });
    for (const b of bookings) {
      b.status = 'cancelado';
      await b.save({ transaction: t });
      try { await emailService.sendBookingCancelled(b); } catch (e) { console.error('Email cancelamento falhou', e); }
    }
    return bookings.length;
  });
}

module.exports = { createBooking, cancelFutureBookingsForLab, checkAvailability };