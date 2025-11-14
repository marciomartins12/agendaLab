const nodemailer = require('nodemailer');
const path = require('path');
const exphbs = require('express-handlebars');

const hbs = exphbs.create({
  extname: '.hbs',
  layoutsDir: path.join(__dirname, '..', 'email_templates')
});

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: process.env.SMTP_SECURE === 'true',
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});

async function render(template, context) {
  const filePath = path.join(__dirname, '..', 'email_templates', `${template}.hbs`);
  return hbs.renderView(filePath, context);
}

async function send(to, subject, html) {
  const from = process.env.SMTP_FROM || 'noreply@agendalab.local';
  return transporter.sendMail({ from, to, subject, html });
}

exports.sendBookingCreated = async (booking) => {
  const html = await render('booking', { booking });
  await send(booking.User.email, 'Agendamento criado', html);
};

exports.sendBookingCancelled = async (booking) => {
  const html = await render('cancellation', { booking });
  await send(booking.User.email, 'Agendamento cancelado', html);
};

exports.sendReminder = async (booking) => {
  const html = await render('reminder', { booking });
  await send(booking.User.email, 'Lembrete de agendamento', html);
};