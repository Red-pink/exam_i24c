/**
 * Routes des clients. /api/customers — personnel (ADMIN, GESTIONNAIRE).
 */
const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/customerController');
const auth = require('../middlewares/authMiddleware');
const requireRole = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');

const router = express.Router();

const staff = requireRole('ADMIN', 'GESTIONNAIRE');

const rules = [
  body('user_id').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Utilisateur invalide'),
  body('telephone').optional({ nullable: true }).trim()
    .matches(/^[0-9+\s().-]{6,30}$/).withMessage('Numéro de téléphone invalide'),
  body('adresse').optional({ nullable: true }).trim().isLength({ max: 255 }),
  body('ville').optional({ nullable: true }).trim().isLength({ max: 120 }),
  validate,
];

router.get('/', auth, staff, ctrl.list);
router.post('/', auth, staff, rules, ctrl.create);
router.get('/:id', auth, staff, ctrl.getOne);
router.get('/:id/orders', auth, staff, ctrl.orders);
router.put('/:id', auth, staff, rules, ctrl.update);
router.delete('/:id', auth, requireRole('ADMIN'), ctrl.remove);

module.exports = router;
