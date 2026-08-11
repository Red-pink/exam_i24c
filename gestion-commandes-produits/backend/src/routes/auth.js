/**
 * Routes d'authentification. /api/auth
 */
const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/authController');
const auth = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const v = require('../utils/validators');

const router = express.Router();

router.post('/register', [
  v.nom(), v.prenom(), v.email(), v.password(),
  body('telephone').optional({ nullable: true }).trim().isLength({ max: 30 }).withMessage('Téléphone trop long'),
  body('adresse').optional({ nullable: true }).trim().isLength({ max: 255 }),
  body('ville').optional({ nullable: true }).trim().isLength({ max: 120 }),
  validate,
], ctrl.register);

router.post('/login', [
  body('email').trim().notEmpty().withMessage("L'email est obligatoire").isEmail().withMessage("Format d'email invalide"),
  body('password').notEmpty().withMessage('Le mot de passe est obligatoire'),
  validate,
], ctrl.login);

router.get('/me', auth, ctrl.me);

router.put('/me', auth, [v.nom(), v.prenom(), validate], ctrl.updateMe);

router.put('/password', auth, [
  body('currentPassword').notEmpty().withMessage('Le mot de passe actuel est obligatoire'),
  v.password('newPassword'),
  validate,
], ctrl.changePassword);

router.post('/logout', auth, ctrl.logout);

module.exports = router;
