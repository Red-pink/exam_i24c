/**
 * Routes des paiements. /api/payments
 */
const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/paymentController');
const auth = require('../middlewares/authMiddleware');
const requireRole = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const v = require('../utils/validators');

const router = express.Router();

const staff = requireRole('ADMIN', 'GESTIONNAIRE');

router.get('/', auth, staff, ctrl.list);
router.get('/:id', auth, staff, ctrl.getOne);
router.post('/', auth, staff, [
  body('order_id').notEmpty().withMessage('La commande est obligatoire').isInt({ min: 1 }).withMessage('Commande invalide'),
  body('montant').notEmpty().withMessage('Le montant est obligatoire').isFloat({ gt: 0 }).withMessage('Montant invalide'),
  v.paymentMethod(),
  body('statut').optional().isIn(v.PAYMENT_STATUSES).withMessage('Statut invalide'),
  validate,
], ctrl.create);
router.patch('/:id/status', auth, staff, [v.paymentStatus(), validate], ctrl.changeStatus);
router.delete('/:id', auth, requireRole('ADMIN'), ctrl.remove);

module.exports = router;
