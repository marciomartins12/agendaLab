require('dotenv').config();
const app = require('./app');
const { sequelize, User, Faculty, Lab } = require('./models');
const bcrypt = require('bcrypt');
const reminderJob = require('./jobs/reminderJob');
const ensureDatabase = require('./config/ensureDatabase');

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await ensureDatabase();
    await sequelize.authenticate();
    await sequelize.sync();

    // Seed default faculty and super admin
    let faculty = await Faculty.findOne();
    if (!faculty) {
      faculty = await Faculty.create({ name: 'Faculdade Demo' });
      console.log('Faculdade Demo criada');
    }

    const superAdminEmail = process.env.SUPER_ADMIN_EMAIL || 'super@agendalab.local';
    let superAdmin = await User.findOne({ where: { email: superAdminEmail } });
    if (!superAdmin) {
      const hash = await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD || 'super123', 10);
      superAdmin = await User.create({
        name: process.env.SUPER_ADMIN_NAME || 'Super Admin',
        email: superAdminEmail,
        passwordHash: hash,
        role: 'super_admin'
      });
      console.log('Super admin criado:', superAdminEmail);
    }

    // Seed de labs de exemplo
    const labsCount = await Lab.count();
    if (labsCount === 0) {
      await Lab.bulkCreate([
        {
          facultyId: faculty.id,
          name: 'Lab de Informática 1',
          type: 'informatica',
          location: 'Bloco A - Sala 101',
          capacity: 30,
          state: 'ativo',
          description: 'Laboratório com 30 PCs e projetor',
          metadata: { softwares: ['Office', 'VS Code', 'Python'] }
        },
        {
          facultyId: faculty.id,
          name: 'Lab Geral 1',
          type: 'geral',
          location: 'Bloco B - Sala 202',
          capacity: 25,
          state: 'ativo',
          description: 'Espaço multiuso para atividades gerais',
          metadata: { equipamentos: ['Projetor', 'Quadro branco'] }
        }
      ]);
      console.log('Labs de exemplo criados');
    }

    reminderJob.start();

    app.listen(PORT, () => {
      console.log(`AgendaLab rodando em http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Erro ao iniciar:', err);
    process.exit(1);
  }
})();