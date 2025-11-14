const { Faculty, User } = require('../models');
const bcrypt = require('bcrypt');

exports.createFaculty = async (req, res) => {
  try {
    const { name } = req.body;
    const trimmed = (name || '').trim();
    if (!trimmed) {
      return res.redirect('/super/dashboard?error=Nome da faculdade obrigatorio');
    }
    const existing = await Faculty.findOne({ where: { name: trimmed } });
    if (existing) {
      return res.redirect('/super/dashboard?error=Faculdade ja existe');
    }
    const f = await Faculty.create({ name: trimmed });
    res.redirect('/super/dashboard?success=Faculdade criada&facultyId=' + f.id);
  } catch (e) {
    res.redirect('/super/dashboard?error=' + encodeURIComponent(e.message));
  }
};

exports.createAdminUser = async (req, res) => {
  try {
    const { name, email, password, facultyId } = req.body;
    const trimmedName = (name || '').trim();
    const normalizedEmail = (email || '').trim().toLowerCase();
    const pwd = (password || '').trim();
    const fid = facultyId ? parseInt(facultyId, 10) : null;
    if (!trimmedName || !normalizedEmail || !pwd || !fid) {
      return res.redirect('/super/dashboard?error=Dados obrigatorios ausentes&facultyId=' + (fid || ''));
    }
    const fac = await Faculty.findByPk(fid);
    if (!fac) {
      return res.redirect('/super/dashboard?error=Faculdade nao encontrada&facultyId=' + fid);
    }
    const existing = await User.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      return res.redirect('/super/dashboard?error=E-mail ja em uso&facultyId=' + fid);
    }
    const hash = await bcrypt.hash(pwd, 10);
    await User.create({ name: trimmedName, email: normalizedEmail, passwordHash: hash, role: 'admin', facultyId: fid });
    res.redirect('/super/dashboard?success=Admin criado&facultyId=' + fid);
  } catch (e) {
    const fid = req.body && req.body.facultyId ? parseInt(req.body.facultyId, 10) : '';
    res.redirect('/super/dashboard?error=' + encodeURIComponent(e.message) + '&facultyId=' + fid);
  }
};

exports.dashboard = async (req, res) => {
  try {
    const facultyRows = await Faculty.findAll({
      include: [{ model: User, where: { role: 'admin' }, required: false, attributes: ['id', 'name', 'email', 'facultyId'] }]
    });
    const faculties = facultyRows.map(f => {
      const plain = f.get({ plain: true });
      const admins = (plain.Users || []).map(u => ({ id: u.id, name: u.name, email: u.email }));
      return { id: plain.id, name: plain.name, admins };
    });
    const { success, error, facultyId } = req.query;
    res.render('super-dashboard', { title: 'Super Admin', faculties, success, error, facultyId, isSuper: true });
  } catch (e) {
    console.error(e);
    res.status(500).send('Erro ao carregar dashboard do super admin');
  }
};

exports.updateFaculty = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const trimmed = (name || '').trim();
    if (!trimmed) return res.redirect('/super/dashboard?error=Nome obrigatorio');
    const fac = await Faculty.findByPk(id);
    if (!fac) return res.redirect('/super/dashboard?error=Faculdade nao encontrada');
    const dup = await Faculty.findOne({ where: { name: trimmed } });
    if (dup && dup.id !== fac.id) return res.redirect('/super/dashboard?error=Ja existe faculdade com esse nome');
    fac.name = trimmed;
    await fac.save();
    res.redirect('/super/dashboard?success=Faculdade atualizada');
  } catch (e) {
    res.redirect('/super/dashboard?error=' + encodeURIComponent(e.message));
  }
};

exports.deleteFaculty = async (req, res) => {
  try {
    const { id } = req.params;
    const fac = await Faculty.findByPk(id);
    if (!fac) return res.redirect('/super/dashboard?error=Faculdade nao encontrada');
    // Bloqueia exclusao se houver usuarios ou labs vinculados
    const usersCount = await User.count({ where: { facultyId: id } });
    const { Lab } = require('../models');
    const labsCount = await Lab.count({ where: { facultyId: id } });
    if (usersCount > 0 || labsCount > 0) {
      return res.redirect('/super/dashboard?error=Faculdade possui dependencias (usuarios/labs). Remova antes.');
    }
    await fac.destroy();
    res.redirect('/super/dashboard?success=Faculdade removida');
  } catch (e) {
    res.redirect('/super/dashboard?error=' + encodeURIComponent(e.message));
  }
};

exports.updateAdminUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password } = req.body;
    const trimmedName = (name || '').trim();
    const normalizedEmail = (email || '').trim().toLowerCase();
    const user = await User.findByPk(id);
    if (!user || user.role !== 'admin') return res.redirect('/super/dashboard?error=Admin nao encontrado');
    if (!trimmedName || !normalizedEmail) return res.redirect('/super/dashboard?error=Nome e e-mail obrigatorios');
    const dup = await User.findOne({ where: { email: normalizedEmail } });
    if (dup && dup.id !== user.id) return res.redirect('/super/dashboard?error=E-mail ja em uso');
    user.name = trimmedName;
    user.email = normalizedEmail;
    if ((password || '').trim()) {
      user.passwordHash = await bcrypt.hash((password || '').trim(), 10);
    }
    await user.save();
    res.redirect('/super/dashboard?success=Admin atualizado');
  } catch (e) {
    res.redirect('/super/dashboard?error=' + encodeURIComponent(e.message));
  }
};

exports.deleteAdminUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user || user.role !== 'admin') return res.redirect('/super/dashboard?error=Admin nao encontrado');
    await user.destroy();
    res.redirect('/super/dashboard?success=Admin removido');
  } catch (e) {
    res.redirect('/super/dashboard?error=' + encodeURIComponent(e.message));
  }
};