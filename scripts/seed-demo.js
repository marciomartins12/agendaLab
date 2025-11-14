require('dotenv').config();
const bcrypt = require('bcrypt');
const dayjs = require('dayjs');
const ensureDatabase = require('../src/config/ensureDatabase');
const { sequelize, Faculty, User, Lab, LabEquipment, LabSoftware, Setting } = require('../src/models');
const bookingService = require('../src/services/bookingService');

async function upsertSetting(facultyId, key, value) {
  const existing = await Setting.findOne({ where: { facultyId, key } });
  if (existing) {
    existing.value = typeof value === 'string' ? value : JSON.stringify(value);
    await existing.save();
    return existing;
  }
  return await Setting.create({ facultyId, key, value: typeof value === 'string' ? value : JSON.stringify(value) });
}

async function findOrCreateUser({ name, email, role = 'professor', facultyId, password = 'demo123' }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  let user = await User.findOne({ where: { email: normalizedEmail, facultyId } });
  if (!user) {
    const hash = await bcrypt.hash(password, 10);
    user = await User.create({ name, email: normalizedEmail, passwordHash: hash, role, facultyId });
    console.log(`Usuário criado: ${normalizedEmail} (${role})`);
  } else {
    console.log(`Usuário já existe: ${normalizedEmail}`);
  }
  return user;
}

async function findOrCreateLab({ facultyId, name, type, location, capacity, state, description, softwares = [], equipamentos = [], disabledReason }) {
  let lab = await Lab.findOne({ where: { facultyId, name } });
  if (!lab) {
    lab = await Lab.create({ facultyId, name, type, location, capacity, state, description, disabledReason, metadata: { softwares, equipamentos } });
    console.log(`Lab criado: ${name}`);
  } else {
    // Atualiza metadados e estado para teste
    lab.type = type;
    lab.location = location;
    lab.capacity = capacity;
    lab.state = state;
    lab.description = description;
    lab.disabledReason = disabledReason;
    lab.metadata = { softwares, equipamentos };
    await lab.save();
    console.log(`Lab atualizado: ${name}`);
  }
  // Upsert equipamentos/softwares associados
  await LabEquipment.destroy({ where: { labId: lab.id } });
  await LabSoftware.destroy({ where: { labId: lab.id } });
  for (const eq of equipamentos) { await LabEquipment.create({ labId: lab.id, name: eq }); }
  for (const sw of softwares) { await LabSoftware.create({ labId: lab.id, name: sw }); }
  return lab;
}

async function main() {
  await ensureDatabase();
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });

  // Faculdade Demo
  let faculty = await Faculty.findOne({ where: { name: 'Faculdade Demo' } });
  if (!faculty) {
    faculty = await Faculty.create({ name: 'Faculdade Demo' });
    console.log('Faculdade Demo criada');
  } else {
    console.log('Faculdade Demo já existente');
  }

  // Configurações: horários, prazos
  const classSlots = [
    { start: '08:00', end: '10:00' },
    { start: '10:00', end: '12:00' },
    { start: '14:00', end: '16:00' },
    { start: '16:00', end: '18:00' }
  ];
  await upsertSetting(faculty.id, 'class_time_slots', classSlots);
  await upsertSetting(faculty.id, 'lead_time_days', '2');
  await upsertSetting(faculty.id, 'extra_wait_install_days', '3');
  console.log('Configurações de classe e prazos aplicadas');

  // Usuários demo
  const prof = await findOrCreateUser({ name: 'Professor Demo', email: 'prof.demo@demo.edu', role: 'professor', facultyId: faculty.id });
  const admin = await findOrCreateUser({ name: 'Admin Demo', email: 'admin.demo@demo.edu', role: 'admin', facultyId: faculty.id });

  // Labs demo (informatica e geral)
  const labs = [];
  labs.push(await findOrCreateLab({
    facultyId: faculty.id,
    name: 'Lab de Informática 1',
    type: 'informatica',
    location: 'Bloco A - Sala 101',
    capacity: 30,
    state: 'ativo',
    description: '30 PCs, projetor, softwares básicos',
    softwares: ['Office', 'VS Code', 'Python'],
    equipamentos: ['Projetor', 'Rede Gigabit']
  }));
  labs.push(await findOrCreateLab({
    facultyId: faculty.id,
    name: 'Lab de Informática 2',
    type: 'informatica',
    location: 'Bloco A - Sala 102',
    capacity: 25,
    state: 'manutencao',
    description: 'Atualização de hardware em andamento',
    softwares: ['Office'],
    equipamentos: ['Projetor', 'Quadro branco'],
    disabledReason: 'Em manutenção até próximo mês'
  }));
  labs.push(await findOrCreateLab({
    facultyId: faculty.id,
    name: 'Lab de Informática 3',
    type: 'informatica',
    location: 'Bloco A - Sala 103',
    capacity: 20,
    state: 'ativo',
    description: 'Foco em programação e redes',
    softwares: ['Python', 'Node.js', 'Wireshark'],
    equipamentos: ['Switch gerenciável', 'Projetor']
  }));
  labs.push(await findOrCreateLab({
    facultyId: faculty.id,
    name: 'Lab Geral 1',
    type: 'geral',
    location: 'Bloco B - Sala 202',
    capacity: 25,
    state: 'ativo',
    description: 'Espaço multiuso para atividades gerais',
    softwares: [],
    equipamentos: ['Projetor', 'Quadro branco']
  }));
  labs.push(await findOrCreateLab({
    facultyId: faculty.id,
    name: 'Lab Geral 2',
    type: 'geral',
    location: 'Bloco B - Sala 203',
    capacity: 40,
    state: 'ativo',
    description: 'Capacidade ampliada para turmas grandes',
    softwares: [],
    equipamentos: ['Som', 'Projetor']
  }));
  labs.push(await findOrCreateLab({
    facultyId: faculty.id,
    name: 'Lab Geral 3',
    type: 'geral',
    location: 'Bloco C - Sala 301',
    capacity: 15,
    state: 'inativo',
    description: 'Espaço em readequação',
    softwares: [],
    equipamentos: [],
    disabledReason: 'Interditado temporariamente'
  }));

  // Agendamentos demo usando bookingService para respeitar regras
  const leadDays = 2; // em sincronia com configuração
  const baseDate = dayjs().add(leadDays + 1, 'day');
  const slots = classSlots;

  async function schedule(labName, dayOffset, slotIndex, requestedSoftwares = []) {
    const lab = labs.find(l => l.name === labName);
    if (!lab || lab.state !== 'ativo') return null;
    const date = baseDate.add(dayOffset, 'day');
    const { start, end } = slots[slotIndex % slots.length];
    const dataInicio = new Date(date.format('YYYY-MM-DD') + 'T' + start + ':00');
    const dataFim = new Date(date.format('YYYY-MM-DD') + 'T' + end + ':00');
    try {
      const booking = await bookingService.createBooking({ labId: lab.id, userId: prof.id, dataInicio, dataFim, requestedSoftwares });
      console.log(`Agendamento criado: ${labName} ${date.format('YYYY-MM-DD')} ${start}-${end}`);
      return booking;
    } catch (e) {
      console.warn(`Falha ao agendar ${labName}:`, e.message);
      return null;
    }
  }

  // Criar diversos agendamentos
  await schedule('Lab de Informática 1', 0, 1); // amanhã 10-12
  await schedule('Lab de Informática 1', 2, 0, ['NetBeans']); // +2 dias 08-10 com software não instalado (extra dias)
  await schedule('Lab de Informática 3', 3, 2); // +3 dias 14-16
  await schedule('Lab Geral 1', 4, 3); // +4 dias 16-18
  await schedule('Lab Geral 2', 5, 0); // +5 dias 08-10

  // Criar um conflito proposital: reservar mesmo lab/horário já usado
  // Este deve falhar e demonstrar a checagem de conflito
  await schedule('Lab de Informática 1', 0, 1);

  console.log('Seed demo finalizado');
  await sequelize.close();
}

main().catch(err => {
  console.error('Seed demo falhou:', err);
  process.exit(1);
});