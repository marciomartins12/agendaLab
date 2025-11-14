exports.requireAuth = (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  next();
};

exports.requireRole = (...roles) => (req, res, next) => {
  const user = req.session.user;
  if (!user) return res.redirect('/login');
  if (!roles.includes(user.role)) return res.status(403).send('Acesso negado');
  next();
};