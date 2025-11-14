require('dotenv').config();
const { sequelize, Setting, Faculty, User } = require('../src/models');

(async () => {
  try {
    await sequelize.authenticate();
    console.log('[OK] Conectado ao banco');

    const faculties = await Faculty.findAll();
    console.log('Faculdades:', faculties.map(f => f.get({ plain: true })));

    const admins = await User.findAll({ where: { role: 'admin' } });
    console.log('Admins:', admins.map(u => u.get({ plain: true })));

    const settings = await Setting.findAll({ order: [['facultyId','ASC'], ['key','ASC']] });
    const plain = settings.map(s => s.get({ plain: true }));
    console.log('Settings:', plain);

    const slots = plain.filter(s => s.key === 'class_time_slots');
    console.log('class_time_slots encontrados:', slots);
  } catch (e) {
    console.error('[ERRO] Falha ao consultar banco:', e);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
})();