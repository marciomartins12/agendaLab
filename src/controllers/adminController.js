const { Lab, Booking, User, LabEquipment, LabSoftware, Setting } = require('../models');
const bcrypt = require('bcrypt');
const bookingService = require('../services/bookingService');
const dayjs = require('dayjs');
const { Op } = require('sequelize');

exports.listLabs = async (req, res) => {
  const facultyId = req.session.user.facultyId;
  const labs = await Lab.findAll({ where: { facultyId } });
  res.json({ labs });
};

exports.createLab = async (req, res) => {
  try {
    const facultyId = req.session.user.facultyId;
    const { name, type, location, capacity, description, metadata } = req.body;
    const lab = await Lab.create({ facultyId, name, type, location, capacity, description, metadata });
    res.status(201).json({ lab });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};

exports.updateLab = async (req, res) => {
  try {
    const { id } = req.params;
    const lab = await Lab.findByPk(id);
    if (!lab) return res.status(404).json({ error: 'Lab não encontrado' });
    const fields = ['name','type','location','capacity','description','metadata'];
    fields.forEach(f => { if (req.body[f] !== undefined) lab[f] = req.body[f]; });
    await lab.save();
    res.json({ lab });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};

exports.updateLabState = async (req, res) => {
  try {
    const { id } = req.params;
    const { state, disabledReason } = req.body;
    const lab = await Lab.findByPk(id);
    if (!lab) return res.status(404).json({ error: 'Lab não encontrado' });
    lab.state = state;
    if (state === 'inativo') {
      const reason = (disabledReason || '').trim();
      if (!reason) return res.status(400).json({ error: 'Motivo é obrigatório para desativar' });
      lab.disabledReason = reason;
    } else if (state === 'ativo') {
      lab.disabledReason = null;
    }
    await lab.save();
    let cancelled = 0;
    if (state === 'manutencao' || state === 'inativo') {
      cancelled = await bookingService.cancelFutureBookingsForLab(lab.id);
    }
    res.json({ lab, cancelled });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};

// Página HTML de gerenciamento de Laboratórios do Admin
exports.manageLabsPage = async (req, res) => {
  try {
    const facultyId = req.session.user.facultyId;
    if (!facultyId) return res.status(400).send('Faculdade não definida para o admin');
    const labsRows = await Lab.findAll({ where: { facultyId }, order: [['name', 'ASC']] });
    const labs = await Promise.all(labsRows.map(async (l) => {
      const plain = l.get({ plain: true });
      // Buscar itens nas tabelas
      const [eqRows, softRows] = await Promise.all([
        LabEquipment.findAll({ where: { labId: l.id }, attributes: ['name'] }),
        LabSoftware.findAll({ where: { labId: l.id }, attributes: ['name'] })
      ]);
      const eq = eqRows.map(r => r.name);
      const soft = softRows.map(r => r.name);
      // Fallback para metadata antigo se não houver linhas
      let md = plain.metadata || {};
      if (typeof md === 'string') { try { md = JSON.parse(md); } catch (_) { md = {}; } }
      const fallbackEq = Array.isArray(md.equipamento) ? md.equipamento
        : Array.isArray(md.equipamentos) ? md.equipamentos : [];
      const fallbackSoft = Array.isArray(md.software) ? md.software
        : Array.isArray(md.softwares) ? md.softwares : [];
      const finalEq = eq.length ? eq : fallbackEq;
      const finalSoft = soft.length ? soft : fallbackSoft;
      const normalized = { equipamento: finalEq, software: finalSoft };
      const metadataJsonStr = JSON.stringify(normalized);
      return { ...plain, metadata: normalized, metadataJsonStr };
    }));
    const { success, error } = req.query;
    res.render('admin-labs', { title: 'Gerenciar Labs', labs, success, error });
  } catch (e) {
    console.error(e);
    res.status(500).send('Erro ao carregar gerenciamento de labs');
  }
};

// Criação via formulário HTML
exports.createLabHtml = async (req, res) => {
  try {
    const referer = req.body.returnTo || req.get('referer') || '/admin/labs/manage';
    const facultyId = req.session.user.facultyId;
    const { name, type, location, capacity, description, metadata_json } = req.body;
    console.log('createLabHtml metadata_json raw:', metadata_json);
    const trimmedName = (name || '').trim();
    if (!facultyId || !trimmedName || !type) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Dados obrigatórios ausentes'));
    }
    let parsed = {};
    if (metadata_json && typeof metadata_json === 'string') {
      try {
        parsed = JSON.parse(metadata_json);
        console.log('createLabHtml metadata parsed:', parsed);
      } catch (err) {
        console.error('createLabHtml failed to parse metadata_json:', err);
        return res.redirect('/admin/labs/manage?error=JSON de atributos inválido');
      }
    }
    const lab = await Lab.create({
      facultyId,
      name: trimmedName,
      type,
      location: (location || '').trim() || null,
      capacity: capacity ? parseInt(capacity, 10) : 0,
      description: (description || '').trim() || null,
      metadata: {
        equipamento: Array.isArray(parsed.equipamento) ? parsed.equipamento
          : Array.isArray(parsed.equipamentos) ? parsed.equipamentos : [],
        software: Array.isArray(parsed.software) ? parsed.software
          : Array.isArray(parsed.softwares) ? parsed.softwares : []
      }
    });
    // Persistir itens nas tabelas dedicadas
    const eq = Array.isArray(parsed.equipamento) ? parsed.equipamento
      : Array.isArray(parsed.equipamentos) ? parsed.equipamentos : [];
    const soft = Array.isArray(parsed.software) ? parsed.software
      : Array.isArray(parsed.softwares) ? parsed.softwares : [];
    const uniqueEq = [...new Set(eq.map(s => (s || '').trim()).filter(Boolean))];
    const uniqueSoft = [...new Set(soft.map(s => (s || '').trim()).filter(Boolean))];
    await Promise.all([
      ...uniqueEq.map(name => LabEquipment.create({ labId: lab.id, name })),
      ...uniqueSoft.map(name => LabSoftware.create({ labId: lab.id, name }))
    ]);
    {
      const sep = referer.includes('?') ? '&' : '?';
      res.redirect(referer + sep + 'success=' + encodeURIComponent('Laboratório criado'));
    }
  } catch (e) {
    const referer = req.body.returnTo || req.get('referer') || '/admin/labs/manage';
    const sep = referer.includes('?') ? '&' : '?';
    res.redirect(referer + sep + 'error=' + encodeURIComponent(e.message));
  }
};

// Edição via formulário HTML
exports.updateLabHtml = async (req, res) => {
  try {
    const referer = req.body.returnTo || req.get('referer') || '/admin/labs/manage';
    const facultyId = req.session.user.facultyId;
    const { id } = req.params;
    const lab = await Lab.findByPk(id);
    if (!lab) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Lab não encontrado'));
    }
    if (lab.facultyId !== facultyId) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Acesso negado'));
    }

    const { name, type, location, capacity, description, metadata_json } = req.body;
    console.log('updateLabHtml id', id, 'metadata_json raw:', metadata_json);
    if (name !== undefined) lab.name = (name || '').trim();
    if (type !== undefined) lab.type = type;
    if (location !== undefined) lab.location = (location || '').trim() || null;
    if (capacity !== undefined) lab.capacity = capacity ? parseInt(capacity, 10) : 0;
    if (description !== undefined) lab.description = (description || '').trim() || null;
    if (metadata_json !== undefined) {
      const raw = (metadata_json || '').trim();
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          console.log('updateLabHtml parsed:', parsed);
          if (parsed && typeof parsed === 'object') {
            // Normalizar arrays
            const newEquip = Array.isArray(parsed.equipamento) ? parsed.equipamento
              : Array.isArray(parsed.equipamentos) ? parsed.equipamentos : [];
            const newSoft = Array.isArray(parsed.software) ? parsed.software
              : Array.isArray(parsed.softwares) ? parsed.softwares : [];
            const uniqueEq = [...new Set(newEquip.map(s => (s || '').trim()).filter(Boolean))];
            const uniqueSoft = [...new Set(newSoft.map(s => (s || '').trim()).filter(Boolean))];
            const newHas = (uniqueEq.length + uniqueSoft.length) > 0;
            // Evitar sobrescrever com vazio se já existirem
            let prev = lab.metadata || {};
            if (typeof prev === 'string') { try { prev = JSON.parse(prev); } catch (_) { prev = {}; } }
            const prevEquip = Array.isArray(prev.equipamento) ? prev.equipamento
              : Array.isArray(prev.equipamentos) ? prev.equipamentos : [];
            const prevSoft = Array.isArray(prev.software) ? prev.software
              : Array.isArray(prev.softwares) ? prev.softwares : [];
            const prevHas = (prevEquip.length + prevSoft.length) > 0;
            if (!newHas && prevHas) {
              console.warn('updateLabHtml: Ignorando update vazio para preservar atributos existentes');
            } else {
              // Atualizar metadata e tabelas
              lab.metadata = { equipamento: uniqueEq, software: uniqueSoft };
              console.log('updateLabHtml lab.metadata set to:', lab.metadata);
              // Substituir itens nas tabelas
              await Promise.all([
                LabEquipment.destroy({ where: { labId: lab.id } }),
                LabSoftware.destroy({ where: { labId: lab.id } })
              ]);
              await Promise.all([
                ...uniqueEq.map(name => LabEquipment.create({ labId: lab.id, name })),
                ...uniqueSoft.map(name => LabSoftware.create({ labId: lab.id, name }))
              ]);
            }
          } else {
            {
              const sep = referer.includes('?') ? '&' : '?';
              return res.redirect(referer + sep + 'error=' + encodeURIComponent('JSON de atributos inválido'));
            }
          }
        } catch (err) {
          console.error('updateLabHtml failed to parse metadata_json:', err);
          {
            const sep = referer.includes('?') ? '&' : '?';
            return res.redirect(referer + sep + 'error=' + encodeURIComponent('JSON de atributos inválido'));
          }
        }
      }
      // Se vazio, não altera metadata para evitar apagar atributos existentes
    }
    await lab.save();
    {
      const sep = referer.includes('?') ? '&' : '?';
      res.redirect(referer + sep + 'success=' + encodeURIComponent('Laboratório atualizado'));
    }
  } catch (e) {
    const referer = req.body.returnTo || req.get('referer') || '/admin/labs/manage';
    const sep = referer.includes('?') ? '&' : '?';
    res.redirect(referer + sep + 'error=' + encodeURIComponent(e.message));
  }
};

// Exclusão via formulário HTML
exports.deleteLabHtml = async (req, res) => {
  try {
    const referer = req.body.returnTo || req.get('referer') || '/admin/labs/manage';
    const facultyId = req.session.user.facultyId;
    const { id } = req.params;
    const lab = await Lab.findByPk(id);
    if (!lab) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Lab não encontrado'));
    }
    if (lab.facultyId !== facultyId) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Acesso negado'));
    }
    const { Booking } = require('../models');
    const count = await Booking.count({ where: { labId: lab.id } });
    if (count > 0) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Não é possível apagar: existem agendamentos vinculados'));
    }
    await lab.destroy();
    {
      const sep = referer.includes('?') ? '&' : '?';
      res.redirect(referer + sep + 'success=' + encodeURIComponent('Laboratório apagado'));
    }
  } catch (e) {
    const referer = req.body.returnTo || req.get('referer') || '/admin/labs/manage';
    const sep = referer.includes('?') ? '&' : '?';
    res.redirect(referer + sep + 'error=' + encodeURIComponent(e.message));
  }
};

// Desabilitar via formulário HTML com motivo obrigatório
exports.disableLabHtml = async (req, res) => {
  try {
    const referer = req.body.returnTo || req.get('referer') || '/admin/labs/manage';
    const facultyId = req.session.user.facultyId;
    const { id } = req.params;
    const { reason } = req.body;
    const lab = await Lab.findByPk(id);
    if (!lab) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Lab não encontrado'));
    }
    if (lab.facultyId !== facultyId) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Acesso negado'));
    }
    const trimmed = (reason || '').trim();
    if (!trimmed) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Motivo é obrigatório para desativar'));
    }
    lab.state = 'inativo';
    lab.disabledReason = trimmed;
    await lab.save();
    await bookingService.cancelFutureBookingsForLab(lab.id);
    {
      const sep = referer.includes('?') ? '&' : '?';
      res.redirect(referer + sep + 'success=' + encodeURIComponent('Laboratório desativado'));
    }
  } catch (e) {
    const referer = req.body.returnTo || req.get('referer') || '/admin/labs/manage';
    const sep = referer.includes('?') ? '&' : '?';
    res.redirect(referer + sep + 'error=' + encodeURIComponent(e.message));
  }
};

// Reativar via formulário HTML (limpa motivo)
exports.enableLabHtml = async (req, res) => {
  try {
    const referer = req.body.returnTo || req.get('referer') || '/admin/labs/manage';
    const facultyId = req.session.user.facultyId;
    const { id } = req.params;
    const lab = await Lab.findByPk(id);
    if (!lab) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Lab não encontrado'));
    }
    if (lab.facultyId !== facultyId) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Acesso negado'));
    }
    lab.state = 'ativo';
    lab.disabledReason = null;
    await lab.save();
    {
      const sep = referer.includes('?') ? '&' : '?';
      res.redirect(referer + sep + 'success=' + encodeURIComponent('Laboratório reativado'));
    }
  } catch (e) {
    const referer = req.body.returnTo || req.get('referer') || '/admin/labs/manage';
    const sep = referer.includes('?') ? '&' : '?';
    res.redirect(referer + sep + 'error=' + encodeURIComponent(e.message));
  }
};

// Dashboard do Admin: funcionalidades, agendamentos da semana e instalações necessárias
exports.dashboard = async (req, res) => {
  try {
    const facultyId = req.session.user.facultyId;
    if (!facultyId) return res.status(400).send('Faculdade não definida para o admin');

    const start = dayjs().startOf('week').toDate();
    const end = dayjs().endOf('week').toDate();

    const weekBookings = await Booking.findAll({
      where: {
        status: { [Op.ne]: 'cancelado' },
        dataInicio: { [Op.gte]: start, [Op.lte]: end }
      },
      include: [
        { model: Lab, where: { facultyId }, attributes: ['id', 'name'], include: [{ model: LabSoftware, as: 'Softwares', attributes: ['name'] }] },
        { model: User, attributes: ['id', 'name'] }
      ],
      order: [['dataInicio', 'ASC']]
    });

    const bookingsSemana = weekBookings.map(b => ({
      id: b.id,
      labName: b.Lab ? b.Lab.name : '—',
      start: dayjs(b.dataInicio).format('DD/MM/YYYY HH:mm'),
      end: dayjs(b.dataFim).format('DD/MM/YYYY HH:mm'),
      userName: b.User ? b.User.name : '—',
      requestedSoftwares: Array.isArray(b.requestedSoftwares)
        ? b.requestedSoftwares
        : (typeof b.requestedSoftwares === 'string' && b.requestedSoftwares.trim()
            ? (function(){ try { return JSON.parse(b.requestedSoftwares); } catch(_) { return []; } })()
            : [])
      ,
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

    const installsNecessarias = weekBookings.filter(b => {
      const reqSoft = Array.isArray(b.requestedSoftwares)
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
      return reqSoft.some(s => !installed.includes(s));
    }).map(b => ({
      id: b.id,
      labName: b.Lab ? b.Lab.name : '—',
      start: dayjs(b.dataInicio).format('DD/MM/YYYY HH:mm'),
      end: dayjs(b.dataFim).format('DD/MM/YYYY HH:mm'),
      userName: b.User ? b.User.name : '—',
      requestedSoftwares: Array.isArray(b.requestedSoftwares)
        ? b.requestedSoftwares
        : (typeof b.requestedSoftwares === 'string' && b.requestedSoftwares.trim()
            ? (function(){ try { return JSON.parse(b.requestedSoftwares); } catch(_) { return []; } })()
            : [])
    }));

    const { success, error } = req.query;
    // Buscar todos os agendamentos válidos para listar softwares solicitados (independente da data)
    const allBookings = await Booking.findAll({
      where: {
        status: { [Op.ne]: 'cancelado' }
      },
      include: [
        { model: Lab, where: { facultyId }, attributes: ['id', 'name'], include: [{ model: LabSoftware, as: 'Softwares', attributes: ['name'] }] },
        { model: User, attributes: ['id'] }
      ],
      order: [['dataInicio', 'ASC']]
    });
    // Montar pares únicos (labId, software) que estão faltando
    const pendInstalacaoSet = new Set();
    const instalacoesSolicitadas = [];
    for (const b of allBookings) {
      const reqSoft = Array.isArray(b.requestedSoftwares)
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
      for (const s of reqSoft) {
        const name = (s || '').trim();
        if (!name) continue;
        if (!installed.includes(name)) {
          const key = `${b.Lab ? b.Lab.id : '0'}::${name}`;
          if (!pendInstalacaoSet.has(key) && b.Lab) {
            pendInstalacaoSet.add(key);
            instalacoesSolicitadas.push({ labId: b.Lab.id, labName: b.Lab.name, software: name });
          }
        }
      }
    }

    res.render('admin-dashboard', {
      title: 'Admin',
      bookingsSemana,
      installsNecessarias,
      instalacoesSolicitadas,
      success,
      error,
      isAdmin: true
    });
  } catch (e) {
    console.error(e);
    res.status(500).send('Erro ao carregar dashboard do admin');
  }
};

// Marcar software como instalado (HTML) e adicionar à lista do laboratório
exports.installSoftwareHtml = async (req, res) => {
  try {
    const referer = req.body.returnTo || req.get('referer') || '/admin/dashboard';
    const facultyId = req.session.user.facultyId;
    const { id } = req.params; // labId
    const rawName = req.body.name || '';
    const name = rawName.trim();
    if (!name) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Nome do software é obrigatório'));
    }
    const lab = await Lab.findByPk(id, { include: [{ model: LabSoftware, as: 'Softwares' }] });
    if (!lab) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Lab não encontrado'));
    }
    if (lab.facultyId !== facultyId) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Acesso negado'));
    }
    const already = (lab.Softwares || []).some(s => (s.name || '').toLowerCase() === name.toLowerCase());
    if (!already) {
      await LabSoftware.create({ labId: lab.id, name });
    }
    // Atualizar metadata.softwares (mantendo compatibilidade com visualizações)
    let md = lab.metadata || {};
    if (typeof md === 'string') { try { md = JSON.parse(md); } catch (_) { md = {}; } }
    const curSoft = Array.isArray(md.software) ? md.software
      : Array.isArray(md.softwares) ? md.softwares : [];
    const hasInMd = curSoft.some(s => (s || '').toLowerCase() === name.toLowerCase());
    if (!hasInMd) {
      const updated = [...curSoft, name];
      lab.metadata = { ...(md || {}), software: updated };
      await lab.save();
    }
    const sep = referer.includes('?') ? '&' : '?';
    res.redirect(referer + sep + 'success=' + encodeURIComponent('Software marcado como instalado'));
  } catch (e) {
    const referer = req.body.returnTo || req.get('referer') || '/admin/dashboard';
    const sep = referer.includes('?') ? '&' : '?';
    res.redirect(referer + sep + 'error=' + encodeURIComponent(e.message));
  }
};

// Página de Configurações do Admin (HTML)
exports.settingsPage = async (req, res) => {
  try {
    const facultyId = req.session.user.facultyId;
    if (!facultyId) return res.status(400).send('Faculdade não definida para o admin');
    const rows = await Setting.findAll({ where: { facultyId }, order: [['key', 'ASC']] });
    const settings = rows.map(s => s.get({ plain: true }));
    const getVal = (k) => {
      const it = settings.find(s => s.key === k);
      return it ? it.value : '';
    };
    let classTimeSlots = [];
    try {
      const raw = getVal('class_time_slots');
      if (raw) {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(parsed)) {
          classTimeSlots = parsed.filter(x => x && typeof x.start === 'string' && typeof x.end === 'string');
        }
      }
    } catch (_) { classTimeSlots = []; }
    res.render('admin-settings', {
      title: 'Configurações',
      settings,
      leadTimeDays: getVal('lead_time_days'),
      extraWaitInstallDays: getVal('extra_wait_install_days'),
      monthlyBookingLimit: getVal('monthly_booking_limit_per_professor'),
      classTimeSlots
    });
  } catch (e) {
    console.error(e);
    res.status(500).send('Erro ao carregar configurações');
  }
};

// Criação de Professor via formulário HTML
exports.createProfessor = async (req, res) => {
  try {
    const referer = req.body.returnTo || req.get('referer') || '/admin/dashboard';
    const sep = referer.includes('?') ? '&' : '?';
    const facultyId = req.session.user && req.session.user.facultyId;
    const { name, email, password, phone, whatsapp } = req.body;
    const trimmedName = (name || '').trim();
    const normalizedEmail = (email || '').trim().toLowerCase();
    const pwd = (password || '').trim();
    if (!facultyId || !trimmedName || !normalizedEmail || !pwd) {
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Dados obrigatórios ausentes'));
    }
    const dup = await User.findOne({ where: { email: normalizedEmail } });
    if (dup) {
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('E-mail já em uso'));
    }
    const hash = await bcrypt.hash(pwd, 10);
    await User.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash: hash,
      role: 'professor',
      facultyId,
      phone: (phone || '').trim() || null,
      whatsapp: (whatsapp || '').trim() || null
    });
    return res.redirect(referer + sep + 'success=' + encodeURIComponent('Professor criado'));
  } catch (e) {
    const referer = req.body.returnTo || req.get('referer') || '/admin/dashboard';
    const sep = referer.includes('?') ? '&' : '?';
    return res.redirect(referer + sep + 'error=' + encodeURIComponent(e.message));
  }
};

// Página de gerenciamento de Professores (HTML)
exports.manageProfessorsPage = async (req, res) => {
  try {
    const facultyId = req.session.user.facultyId;
    if (!facultyId) return res.status(400).send('Faculdade não definida para o admin');
    const rows = await User.findAll({ where: { facultyId, role: 'professor' }, order: [['name', 'ASC']] });
    const professors = rows.map(u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone || '', whatsapp: u.whatsapp || '' }));
    const { success, error } = req.query;
    res.render('admin-professors', { title: 'Gerenciar Professores', professors, success, error, isAdmin: true });
  } catch (e) {
    console.error(e);
    res.status(500).send('Erro ao carregar gerenciamento de professores');
  }
};

// Edição de Professor via formulário HTML
exports.updateProfessorHtml = async (req, res) => {
  try {
    const referer = req.body.returnTo || req.get('referer') || '/admin/professors/manage';
    const sep = referer.includes('?') ? '&' : '?';
    const facultyId = req.session.user.facultyId;
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user || user.role !== 'professor') {
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Professor não encontrado'));
    }
    if (user.facultyId !== facultyId) {
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Acesso negado'));
    }
    const { name, email, password, phone, whatsapp } = req.body;
    const trimmedName = (name || '').trim();
    const normalizedEmail = (email || '').trim().toLowerCase();
    if (!trimmedName || !normalizedEmail) {
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Nome e e-mail obrigatórios'));
    }
    const dup = await User.findOne({ where: { email: normalizedEmail } });
    if (dup && dup.id !== user.id) {
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('E-mail já em uso'));
    }
    user.name = trimmedName;
    user.email = normalizedEmail;
    if ((password || '').trim()) {
      user.passwordHash = await bcrypt.hash((password || '').trim(), 10);
    }
    user.phone = (phone || '').trim() || null;
    user.whatsapp = (whatsapp || '').trim() || null;
    await user.save();
    return res.redirect(referer + sep + 'success=' + encodeURIComponent('Professor atualizado'));
  } catch (e) {
    const referer = req.body.returnTo || req.get('referer') || '/admin/professors/manage';
    const sep = referer.includes('?') ? '&' : '?';
    return res.redirect(referer + sep + 'error=' + encodeURIComponent(e.message));
  }
};

// Exclusão de Professor via formulário HTML
exports.deleteProfessorHtml = async (req, res) => {
  try {
    const referer = req.body.returnTo || req.get('referer') || '/admin/professors/manage';
    const sep = referer.includes('?') ? '&' : '?';
    const facultyId = req.session.user.facultyId;
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user || user.role !== 'professor') {
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Professor não encontrado'));
    }
    if (user.facultyId !== facultyId) {
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Acesso negado'));
    }
    await user.destroy();
    return res.redirect(referer + sep + 'success=' + encodeURIComponent('Professor removido'));
  } catch (e) {
    const referer = req.body.returnTo || req.get('referer') || '/admin/professors/manage';
    const sep = referer.includes('?') ? '&' : '?';
    return res.redirect(referer + sep + 'error=' + encodeURIComponent(e.message));
  }
};

// Atualização via formulário HTML
exports.updateSettingHtml = async (req, res) => {
  try {
    const referer = req.body.returnTo || req.get('referer') || '/admin/settings';
    const facultyId = req.session.user.facultyId;
    const { key, value } = req.body;
    const trimmedKey = (key || '').trim();
    if (!trimmedKey) {
      const sep = referer.includes('?') ? '&' : '?';
      return res.redirect(referer + sep + 'error=' + encodeURIComponent('Chave é obrigatória'));
    }
    let s = await Setting.findOne({ where: { facultyId, key: trimmedKey } });
    if (!s) s = await Setting.create({ facultyId, key: trimmedKey, value: (value || '').trim() });
    else { s.value = (value || '').trim(); await s.save(); }
    const sep = referer.includes('?') ? '&' : '?';
    res.redirect(referer + sep + 'success=' + encodeURIComponent('Configuração salva'));
  } catch (e) {
    const referer = req.body.returnTo || req.get('referer') || '/admin/settings';
    const sep = referer.includes('?') ? '&' : '?';
    res.redirect(referer + sep + 'error=' + encodeURIComponent(e.message));
  }
};