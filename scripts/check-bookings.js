require('dotenv').config();
const ensureDatabase = require('../src/config/ensureDatabase');
const { sequelize, Booking, Lab, User } = require('../src/models');

async function main() {
  await ensureDatabase();
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });

  const rows = await Booking.findAll({
    include: [
      { model: Lab, attributes: ['id', 'name', 'type', 'state'] },
      { model: User, attributes: ['id', 'email'] }
    ],
    order: [['createdAt', 'DESC']]
  });

  console.log('Total de agendamentos:', rows.length);
  for (const b of rows) {
    const payload = {
      id: b.id,
      lab: b.Lab ? { id: b.Lab.id, name: b.Lab.name, type: b.Lab.type, state: b.Lab.state } : null,
      user: b.User ? { id: b.User.id, email: b.User.email } : null,
      status: b.status,
      dataInicio: b.dataInicio,
      dataFim: b.dataFim,
      requestedSoftwares: b.requestedSoftwares
    };
    console.log(JSON.stringify(payload));
  }

  await sequelize.close();
}

main().catch((err) => {
  console.error('Erro ao checar bookings:', err);
  process.exit(1);
});