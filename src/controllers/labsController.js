const { Lab, LabEquipment, LabSoftware, Setting } = require('../models');
const settingsService = require('../services/settingsService');

exports.listLabs = async (req, res) => {
  const type = req.query.tipo;
  const where = {};
  if (type) where.type = type;
  if (req.session.user && req.session.user.facultyId) where.facultyId = req.session.user.facultyId;
  const labsRows = await Lab.findAll({ where, include: [
    { model: LabEquipment, as: 'Equipments', attributes: ['name'] },
    { model: LabSoftware, as: 'Softwares', attributes: ['name'] }
  ]});
  const labs = labsRows.map(l => {
    const plain = l.get({ plain: true });
    const eq = Array.isArray(plain.Equipments) ? plain.Equipments.map(e => e.name) : [];
    const soft = Array.isArray(plain.Softwares) ? plain.Softwares.map(s => s.name) : [];
    let md = plain.metadata || {};
    if (typeof md === 'string') { try { md = JSON.parse(md); } catch (_) { md = {}; } }
    const fallbackEq = Array.isArray(md.equipamento) ? md.equipamento
      : Array.isArray(md.equipamentos) ? md.equipamentos : [];
    const fallbackSoft = Array.isArray(md.software) ? md.software
      : Array.isArray(md.softwares) ? md.softwares : [];
    const normalized = { equipamento: eq.length ? eq : fallbackEq, software: soft.length ? soft : fallbackSoft };
    return { ...plain, metadata: normalized };
  });
  // Construir listas únicas para filtros
  const eqSet = new Set();
  const softSet = new Set();
  labs.forEach(l => {
    (Array.isArray(l.metadata.equipamento) ? l.metadata.equipamento : []).forEach(e => { if (e) eqSet.add(String(e)); });
    (Array.isArray(l.metadata.software) ? l.metadata.software : []).forEach(s => { if (s) softSet.add(String(s)); });
  });
  const allEquipments = Array.from(eqSet).sort((a,b) => a.localeCompare(b));
  const allSoftwares = Array.from(softSet).sort((a,b) => a.localeCompare(b));
  // Carregar horários de aulas configurados para a faculdade
  let classTimeSlots = [];
  try {
    const facultyId = req.session.user && req.session.user.facultyId;
    if (facultyId) {
      const settings = await Setting.findAll({ where: { facultyId } });
      const cls = settings.find(s => s.key === 'class_time_slots');
      if (cls && cls.value) {
        const parsed = typeof cls.value === 'string' ? JSON.parse(cls.value) : cls.value;
        if (Array.isArray(parsed)) classTimeSlots = parsed;
      }
    }
  } catch (e) {
    console.warn('Falha ao carregar horários de aulas', e);
  }
  // Lead/extra days for UI hints
  let leadDays = 3;
  let installExtraDays = 0;
  try {
    const facultyId = req.session.user && req.session.user.facultyId;
    if (facultyId) {
      leadDays = await settingsService.getLeadDays(facultyId);
      installExtraDays = await settingsService.getInstallExtraDays(facultyId);
    }
  } catch (_) {}
  res.render('labs', { labs, title: 'Labs', classTimeSlots, leadDays, installExtraDays });
};

exports.getLab = async (req, res) => {
  const labRow = await Lab.findByPk(req.params.id, { include: [
    { model: LabEquipment, as: 'Equipments', attributes: ['name'] },
    { model: LabSoftware, as: 'Softwares', attributes: ['name'] }
  ]});
  if (!labRow) return res.status(404).send('Lab não encontrado');
  const plain = labRow.get({ plain: true });
  const eq = Array.isArray(plain.Equipments) ? plain.Equipments.map(e => e.name) : [];
  const soft = Array.isArray(plain.Softwares) ? plain.Softwares.map(s => s.name) : [];
  let md = plain.metadata || {};
  if (typeof md === 'string') { try { md = JSON.parse(md); } catch (_) { md = {}; } }
  const fallbackEq = Array.isArray(md.equipamento) ? md.equipamento
    : Array.isArray(md.equipamentos) ? md.equipamentos : [];
  const fallbackSoft = Array.isArray(md.software) ? md.software
    : Array.isArray(md.softwares) ? md.softwares : [];
  const normalized = { equipamento: eq.length ? eq : fallbackEq, software: soft.length ? soft : fallbackSoft };
  // Lead/extra days for UI hints
  let leadDays = 3;
  let installExtraDays = 0;
  try {
    const facultyId = req.session.user && req.session.user.facultyId;
    if (facultyId) {
      leadDays = await settingsService.getLeadDays(facultyId);
      installExtraDays = await settingsService.getInstallExtraDays(facultyId);
    }
  } catch (_) {}
  res.render('labs', { labs: [{ ...plain, metadata: normalized }], title: 'Lab', leadDays, installExtraDays });
};

// Página dedicada de agendamento de labs para o professor
exports.professorLabsPage = async (req, res) => {
  const rawType = (req.query.tipo || '').toLowerCase();
  // Mapear "outros" para o tipo persistido "geral" no banco
  const type = rawType === 'outros' ? 'geral' : rawType;
  const where = {};
  if (type) where.type = type;
  if (req.session.user && req.session.user.facultyId) where.facultyId = req.session.user.facultyId;
  const labsRows = await Lab.findAll({ where, include: [
    { model: LabEquipment, as: 'Equipments', attributes: ['name'] },
    { model: LabSoftware, as: 'Softwares', attributes: ['name'] }
  ]});
  const labs = labsRows.map(l => {
    const plain = l.get({ plain: true });
    const eq = Array.isArray(plain.Equipments) ? plain.Equipments.map(e => e.name) : [];
    const soft = Array.isArray(plain.Softwares) ? plain.Softwares.map(s => s.name) : [];
    let md = plain.metadata || {};
    if (typeof md === 'string') { try { md = JSON.parse(md); } catch (_) { md = {}; } }
    const fallbackEq = Array.isArray(md.equipamento) ? md.equipamento
      : Array.isArray(md.equipamentos) ? md.equipamentos : [];
    const fallbackSoft = Array.isArray(md.software) ? md.software
      : Array.isArray(md.softwares) ? md.softwares : [];
    const normalized = { equipamento: eq.length ? eq : fallbackEq, software: soft.length ? soft : fallbackSoft };
    return { ...plain, metadata: normalized };
  });
  // Construir listas únicas para selects de filtro
  const eqSet = new Set();
  const softSet = new Set();
  labs.forEach(l => {
    (Array.isArray(l.metadata.equipamento) ? l.metadata.equipamento : []).forEach(e => { if (e) eqSet.add(String(e)); });
    (Array.isArray(l.metadata.software) ? l.metadata.software : []).forEach(s => { if (s) softSet.add(String(s)); });
  });
  const allEquipments = Array.from(eqSet).sort((a,b) => a.localeCompare(b));
  const allSoftwares = Array.from(softSet).sort((a,b) => a.localeCompare(b));
  let classTimeSlots = [];
  try {
    const facultyId = req.session.user && req.session.user.facultyId;
    if (facultyId) {
      const settings = await Setting.findAll({ where: { facultyId } });
      const cls = settings.find(s => s.key === 'class_time_slots');
      if (cls && cls.value) {
        const parsed = typeof cls.value === 'string' ? JSON.parse(cls.value) : cls.value;
        if (Array.isArray(parsed)) classTimeSlots = parsed;
      }
    }
  } catch (e) {
    console.warn('Falha ao carregar horários de aulas', e);
  }
  let leadDays = 3;
  let installExtraDays = 0;
  try {
    const facultyId = req.session.user && req.session.user.facultyId;
    if (facultyId) {
      leadDays = await settingsService.getLeadDays(facultyId);
      installExtraDays = await settingsService.getInstallExtraDays(facultyId);
    }
  } catch (_) {}
  res.render('professor-labs', { labs, title: 'Agendar Labs', classTimeSlots, leadDays, installExtraDays, tipo: type, isProfessor: true, isInformatica: type === 'informatica', allEquipments, allSoftwares, hideBottomNav: true });
};