const express = require('express');
const authController = require('../controllers/authController');

module.exports = (loginLimiter) => {
  const router = express.Router();
  router.get('/login', authController.getLogin);
  router.post('/login', loginLimiter, authController.postLogin);
  router.get('/super-login', authController.getSuperLogin);
  router.post('/super-login', loginLimiter, authController.postSuperLogin);
  router.post('/logout', authController.logout);
  return router;
};