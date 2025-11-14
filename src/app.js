require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const exphbs = require('express-handlebars');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-secret';
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: false, maxAge: 1000 * 60 * 60 * 8 }
}));

// Expor flags de papel do usuario nas views
app.use((req, res, next) => {
  const u = req.session && req.session.user ? req.session.user : null;
  res.locals.isProfessor = !!u && u.role === 'professor';
  res.locals.isAdmin = !!u && u.role === 'admin';
  res.locals.isSuper = !!u && u.role === 'super_admin';
  next();
});

const hbs = exphbs.create({
  extname: '.handlebars',
  defaultLayout: 'main',
  layoutsDir: path.join(__dirname, 'views', 'layouts'),
  partialsDir: path.join(__dirname, 'views', 'partials'),
  helpers: {
    json: (context) => {
      try { return JSON.stringify(context || null); } catch (_) { return 'null'; }
    }
  }
});
app.engine('handlebars', hbs.engine);
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

app.use('/public', express.static(path.join(__dirname, 'public')));

const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: 'Muitas tentativas de login, tente novamente mais tarde.'
});

const authRoutes = require('./routes/auth')(loginLimiter);
const labsRoutes = require('./routes/labs');
const bookingsRoutes = require('./routes/bookings');
const adminRoutes = require('./routes/admin');
const superRoutes = require('./routes/super');
const settingsRoutes = require('./routes/settings');

app.use('/', authRoutes);
app.use('/', labsRoutes);
app.use('/', bookingsRoutes);
app.use('/admin', adminRoutes);
app.use('/super', superRoutes);
app.use('/admin', settingsRoutes);

app.get('/', (req, res) => {
  res.redirect('/login');
});

app.use((err, req, res, next) => {
  console.error(err);
  if (req.accepts('html')) {
    res.status(500).send('Erro interno.');
  } else {
    res.status(500).json({ error: 'Erro interno' });
  }
});

module.exports = app;