/**
 * Routes des produits. /api/products
 */
const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/productController');
const auth = require('../middlewares/authMiddleware');
const requireRole = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const v = require('../utils/validators');

const router = express.Router();

const rules = [
  body('category_id').notEmpty().withMessage('La catégorie est obligatoire')
    .isInt({ min: 1 }).withMessage('Catégorie invalide'),
  body('nom').trim().notEmpty().withMessage('Le nom est obligatoire').isLength({ max: 180 }),
  body('reference').trim().notEmpty().withMessage('La référence est obligatoire')
    .isLength({ max: 50 }).matches(/^[A-Za-z0-9-_]+$/).withMessage('Référence : lettres, chiffres, tirets uniquement'),
  v.prix(),
  v.stock(),
  body('seuil_stock').optional().isInt({ min: 0 }).withMessage('Le seuil doit être un entier positif ou nul'),
  body('description').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('image').optional({ nullable: true }).trim().isLength({ max: 500 }),
  body('actif').optional().isBoolean().withMessage('actif doit être un booléen'),
  validate,
];

const staff = requireRole('ADMIN', 'GESTIONNAIRE');

router.get('/', auth, ctrl.list);
router.get('/:id', auth, ctrl.getOne);
router.post('/', auth, staff, rules, ctrl.create);
router.put('/:id', auth, staff, rules, ctrl.update);
router.patch('/:id/toggle', auth, staff, ctrl.toggle);
router.delete('/:id', auth, requireRole('ADMIN'), ctrl.remove);

module.exports = router;
