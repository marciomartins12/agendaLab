const bookingService = require('../services/bookingService');
const dayjs = require('dayjs');
const { Booking, Lab, LabSoftware } = require('../models');

exports.create = async (req, res) => {
  try {
    const { labId, dataInicio, dataFim, requestedSoftwares } = req.body;
    const userId = req.session.user.id;
    const booking = await bookingService.createBooking({
      labId: parseInt(labId, 10),
      userId,
      dataInicio: new Date(dataInicio),
      dataFim: new Date(dataFim),
      requestedSoftwares: requestedSoftwares || []
    });
    res.status(201).json({ booking, message: 'Agendamento criado' });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};

exports.check = async (req, res) => {
  try {
    const { labId, dataInicio, dataFim, requestedSoftwares } = req.body;
    const userId = req.session.user.id;
    const result = await bookingService.checkAvailability({
      labId: parseInt(labId, 10),
      userId,
      dataInicio: new Date(dataInicio),
      dataFim: new Date(dataFim),
      requestedSoftwares: requestedSoftwares || []
    });
    if (!result.ok) return res.status(400).json(result);
    return res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
};

exports.myBookings = async (req, res) => {
  const userId = req.session.user.id;
  const items = await Booking.findAll({ where: { userId }, order: [['dataInicio', 'ASC']] });
  res.json({ bookings: items });
};

// Dashboard do Professor: seleção de tipo de laboratório e lista de agendamentos
exports.professorDashboard = async (req, res) => {
  try {
  const userId = req.session.user.id;
  const rows = await Booking.findAll({
    where: { userId },
    include: [{ model: Lab, attributes: ['id', 'name', 'type', 'metadata'], include: [{ model: LabSoftware, as: 'Softwares', attributes: ['name'] }] }],
    order: [['dataInicio', 'ASC']]
  });
  const bookings = rows.map(b => ({
    id: b.id,
    labName: b.Lab ? b.Lab.name : '—',
    labType: b.Lab ? (b.Lab.type || '') : '',
    start: dayjs(b.dataInicio).format('DD/MM/YYYY HH:mm'),
    end: dayjs(b.dataFim).format('DD/MM/YYYY HH:mm'),
    status: b.status || '—',
    requestedSoftwares: Array.isArray(b.requestedSoftwares)
      ? b.requestedSoftwares
      : (typeof b.requestedSoftwares === 'string' && b.requestedSoftwares.trim()
          ? (function(){ try { return JSON.parse(b.requestedSoftwares); } catch(_) { return []; } })()
          : []),
    requestedSoftwaresDetailed: (function(){
      const req = Array.isArray(b.requestedSoftwares)
        ? b.requestedSoftwares
        : (typeof b.requestedSoftwares === 'string' && b.requestedSoftwares.trim()
            ? (function(){ try { return JSON.parse(b.requestedSoftwares); } catch(_) { return []; } })()
            : []);
      const installed = (b.Lab && Array.isArray(b.Lab.Softwares))
        ? b.Lab.Softwares.map(s => s.name)
        : (b.Lab && b.Lab.metadata)
          ? (Array.isArray(b.Lab.metadata.software) ? b.Lab.metadata.software
            : Array.isArray(b.Lab.metadata.softwares) ? b.Lab.metadata.softwares
            : [])
          : [];
      const installedLower = installed.map(s => String(s).toLowerCase());
      return req.map(name => ({ name, installed: installedLower.includes(String(name).toLowerCase()) }));
    })()
  }));
    const { success, error } = req.query;
    res.render('professor-dashboard', {
      title: 'Professor',
      bookings,
      success,
      error,
      isProfessor: true
    });
  } catch (e) {
    console.error(e);
    res.status(500).send('Erro ao carregar dashboard do professor');
  }
};