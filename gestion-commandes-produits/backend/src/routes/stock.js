/**
 * Routes du stock. /api/stock — personnel (ADMIN, GESTIONNAIRE).
 */
const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/stockController');
const auth = require('../middlewares/authMiddleware');
const requireRole = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const v = require('../utils/validators');

const router = express.Router();

router.use(auth, requireRole('ADMIN', 'GESTIONNAIRE'));

router.get('/', ctrl.overview);
router.get('/alerts', ctrl.alerts);
router.get('/movements', ctrl.movements);
router.post('/movements', [
  body('product_id').notEmpty().withMessage('Le produit est obligatoire').isInt({ min: 1 }).withMessage('Produit invalide'),
  v.movementType(),
  v.quantite(),
  body('motif').optional({ nullable: true }).trim().isLength({ max: 255 }),
  validate,
], ctrl.adjust);

module.exports = router;
