const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const controller = require('../controllers/bookingsController');

const router = express.Router();
router.get('/professor/bookings', requireAuth, requireRole('professor', 'admin'), controller.myBookings);
// Dashboard do professor
router.get('/professor/dashboard', requireAuth, requireRole('professor'), controller.professorDashboard);
router.post('/bookings', requireAuth, controller.create);
router.post('/bookings/check', requireAuth, controller.check);

module.exports = router;