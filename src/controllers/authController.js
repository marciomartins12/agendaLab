const { Faculty, User } = require('../models');
const bcrypt = require('bcrypt');

exports.getLogin = async (req, res) => {
  try {
    const rows = await Faculty.findAll();
    const faculties = rows.map(f => f.get({ plain: true }));
    res.render('login', { faculties, title: 'Login' });
  } catch (e) {
    console.error('Erro ao carregar faculdades:', e);
    res.render('login', { faculties: [], title: 'Login', error: 'Não foi possível carregar faculdades' });
  }
};

exports.postLogin = async (req, res) => {
  const { facultyId, email, password } = req.body;
  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const facultyIdInt = facultyId ? parseInt(facultyId, 10) : null;
    const user = await User.findOne({ where: { email: normalizedEmail, facultyId: facultyIdInt } });
    const facultyRows = await Faculty.findAll();
    const faculties = facultyRows.map(f => f.get({ plain: true }));
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
      return res.status(401).render('login', { error: 'Credenciais inválidas', faculties, title: 'Login' });
    }
    req.session.user = { id: user.id, name: user.name, role: user.role, facultyId: user.facultyId };
    if (user.role === 'admin') {
      return res.redirect('/admin/dashboard');
    }
    if (user.role === 'professor') {
      return res.redirect('/professor/dashboard');
    }
    res.redirect('/labs');
  } catch (e) {
    console.error(e);
    const facultyRows = await Faculty.findAll();
    const faculties = facultyRows.map(f => f.get({ plain: true }));
    res.status(500).render('login', { error: 'Erro ao autenticar', faculties, title: 'Login' });
  }
};

exports.getSuperLogin = async (req, res) => {
  res.render('super-login', { title: 'Super Admin' });
};

exports.postSuperLogin = async (req, res) => {
  const { email, password } = req.body;
  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const user = await User.findOne({ where: { email: normalizedEmail, role: 'super_admin' } });
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
      return res.status(401).render('super-login', { error: 'Credenciais inválidas', title: 'Super Admin' });
    }
    req.session.user = { id: user.id, name: user.name, role: user.role };
    res.redirect('/super/dashboard');
  } catch (e) {
    console.error(e);
    res.status(500).render('super-login', { error: 'Erro ao autenticar', title: 'Super Admin' });
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
};