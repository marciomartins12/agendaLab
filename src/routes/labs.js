const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const labsController = require('../controllers/labsController');

const router = express.Router();
router.get('/labs', requireAuth, labsController.listLabs);
router.get('/labs/:id', requireAuth, labsController.getLab);
// Página dedicada para professor
router.get('/professor/labs', requireAuth, requireRole('professor'), labsController.professorLabsPage);

module.exports = router;