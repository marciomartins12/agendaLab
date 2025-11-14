const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const controller = require('../controllers/adminController');

const router = express.Router();

router.get('/dashboard', requireAuth, requireRole('admin'), controller.dashboard);
// Página HTML de configurações do Admin
router.get('/settings', requireAuth, requireRole('admin'), controller.settingsPage);
router.post('/settings/update', requireAuth, requireRole('admin'), controller.updateSettingHtml);
router.get('/labs', requireAuth, requireRole('admin'), controller.listLabs);
router.post('/labs', requireAuth, requireRole('admin'), controller.createLab);
router.put('/labs/:id', requireAuth, requireRole('admin'), controller.updateLab);
router.put('/labs/:id/state', requireAuth, requireRole('admin'), controller.updateLabState);

// Rotas HTML para página de gerenciamento de laboratórios do admin
router.get('/labs/manage', requireAuth, requireRole('admin'), controller.manageLabsPage);
router.post('/labs/manage/create', requireAuth, requireRole('admin'), controller.createLabHtml);
router.post('/labs/manage/:id/edit', requireAuth, requireRole('admin'), controller.updateLabHtml);
router.post('/labs/manage/:id/delete', requireAuth, requireRole('admin'), controller.deleteLabHtml);
router.post('/labs/manage/:id/disable', requireAuth, requireRole('admin'), controller.disableLabHtml);
router.post('/labs/manage/:id/enable', requireAuth, requireRole('admin'), controller.enableLabHtml);
// Instalar software solicitado
router.post('/labs/:id/software/install', requireAuth, requireRole('admin'), controller.installSoftwareHtml);

// Criação de professor pelo admin
router.post('/professors/create', requireAuth, requireRole('admin'), controller.createProfessor);

// Gerenciamento de professores
router.get('/professors/manage', requireAuth, requireRole('admin'), controller.manageProfessorsPage);
router.post('/professors/manage/:id/edit', requireAuth, requireRole('admin'), controller.updateProfessorHtml);
router.post('/professors/manage/:id/delete', requireAuth, requireRole('admin'), controller.deleteProfessorHtml);

module.exports = router;