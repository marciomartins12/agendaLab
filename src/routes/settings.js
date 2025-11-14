const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const controller = require('../controllers/settingsController');

const router = express.Router();

router.get('/settings', requireAuth, requireRole('admin'), controller.getSettings);
router.put('/settings', requireAuth, requireRole('admin'), controller.putSettings);

module.exports = router;