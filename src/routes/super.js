const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const controller = require('../controllers/superController');

const router = express.Router();

router.get('/dashboard', requireAuth, requireRole('super_admin'), controller.dashboard);
router.post('/faculties', requireAuth, requireRole('super_admin'), controller.createFaculty);
router.post('/faculties/:id/edit', requireAuth, requireRole('super_admin'), controller.updateFaculty);
router.post('/faculties/:id/delete', requireAuth, requireRole('super_admin'), controller.deleteFaculty);
router.post('/users', requireAuth, requireRole('super_admin'), controller.createAdminUser);
router.post('/users/:id/edit', requireAuth, requireRole('super_admin'), controller.updateAdminUser);
router.post('/users/:id/delete', requireAuth, requireRole('super_admin'), controller.deleteAdminUser);

module.exports = router;