/**
 * Routes des catégories. /api/categories
 */
const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/categoryController');
const auth = require('../middlewares/authMiddleware');
const requireRole = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');

const router = express.Router();

const rules = [
  body('nom').trim().notEmpty().withMessage('Le nom est obligatoire').isLength({ max: 120 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 1000 }),
  body('actif').optional().isBoolean().withMessage('actif doit être un booléen'),
  validate,
];

router.get('/', auth, ctrl.list);
router.get('/:id', auth, ctrl.getOne);
router.post('/', auth, requireRole('ADMIN', 'GESTIONNAIRE'), rules, ctrl.create);
router.put('/:id', auth, requireRole('ADMIN', 'GESTIONNAIRE'), rules, ctrl.update);
router.delete('/:id', auth, requireRole('ADMIN'), ctrl.remove);

module.exports = router;
