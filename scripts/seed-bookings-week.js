const dayjs = require('dayjs');
const sequelize = require('../src/config/database');
const Booking = require('../src/models/booking');
const Lab = require('../src/models/lab');
const User = require('../src/models/user');
const Faculty = require('../src/models/faculty');

async function main() {
  try {
    await sequelize.authenticate();
    console.log('[seed-bookings-week] DB conectado.');

    // Escolhe uma faculdade e professores
    const faculty = await Faculty.findOne();
    if (!faculty) {
      console.log('Nenhuma faculdade encontrada.');
      return;
    }

    const professors = await User.findAll({ where: { role: 'professor', facultyId: faculty.id } });
    if (!professors.length) {
      console.log('Nenhum professor encontrado na faculdade', faculty.name);
      return;
    }

    const labs = await Lab.findAll({ where: { facultyId: faculty.id, state: 'ativo' } });
    if (!labs.length) {
      console.log('Nenhum laboratório ativo encontrado na faculdade', faculty.name);
      return;
    }

    const weekStart = dayjs().startOf('week');
    const slots = [
      { dayOffset: 1, startHour: 8, durationHours: 2 },
      { dayOffset: 2, startHour: 10, durationHours: 2 },
      { dayOffset: 3, startHour: 14, durationHours: 2 },
      { dayOffset: 4, startHour: 16, durationHours: 1 },
      { dayOffset: 5, startHour: 9, durationHours: 3 },
    ];

    // Softwares para solicitar de propósito (alguns inexistentes para forçar instalação)
    const requestedSets = [
      ['MATLAB'],
      ['AutoCAD'],
      ['Python'],
      ['RStudio'],
      ['SolidWorks'],
      ['ArcGIS'],
      [],
    ];

    const bookingsCreated = [];

    // Criar até 10 agendamentos distribuídos em labs e professores
    for (let i = 0; i < 10; i++) {
      const lab = labs[i % labs.length];
      const prof = professors[i % professors.length];
      const slot = slots[i % slots.length];

      const start = weekStart.add(slot.dayOffset, 'day').hour(slot.startHour).minute(0).second(0);
      const end = start.add(slot.durationHours, 'hour');

      const reqSoft = requestedSets[i % requestedSets.length];

      // purpose alternando
      const purpose = i % 2 === 0 ? 'Aula prática' : 'Reunião de pesquisa';

      const payload = {
        labId: lab.id,
        userId: prof.id,
        dataInicio: start.toDate(),
        dataFim: end.toDate(),
        status: 'pendente',
        purpose,
        requestedSoftwares: reqSoft.length ? reqSoft : [],
      };

      const created = await Booking.create(payload);
      bookingsCreated.push({ id: created.id, lab: lab.name, start: start.format('YYYY-MM-DD HH:mm'), reqSoft });
    }

    console.log(`Criados ${bookingsCreated.length} agendamentos:`);
    bookingsCreated.forEach(b => {
      console.log(`- #${b.id} | Lab: ${b.lab} | Início: ${b.start} | Softwares: ${JSON.stringify(b.reqSoft)}`);
    });

    console.log('Concluído.');
  } catch (err) {
    console.error('Falha ao criar agendamentos:', err);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();