/**
 * Routes des commandes. /api/orders
 */
const express = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/orderController');
const auth = require('../middlewares/authMiddleware');
const requireRole = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const v = require('../utils/validators');

const router = express.Router();

const staff = requireRole('ADMIN', 'GESTIONNAIRE');

const createRules = [
  body('customer_id').notEmpty().withMessage('Le client est obligatoire').isInt({ min: 1 }).withMessage('Client invalide'),
  body('adresse_livraison').optional({ nullable: true }).trim().isLength({ max: 255 }),
  body('details').isArray({ min: 1 }).withMessage('La commande doit contenir au moins un produit'),
  body('details.*.product_id').isInt({ min: 1 }).withMessage('Produit invalide'),
  body('details.*.quantite').isInt({ min: 1 }).withMessage('Quantité invalide (entier positif requis)'),
  body('paiement').optional({ nullable: true }).isObject(),
  body('paiement.methode').optional().isIn(v.PAYMENT_METHODS).withMessage('Méthode de paiement invalide'),
  body('paiement.montant').optional().isFloat({ gt: 0 }).withMessage('Montant de paiement invalide'),
  validate,
];

router.get('/', auth, staff, ctrl.list);
router.post('/', auth, staff, createRules, ctrl.create);
router.get('/:id', auth, ctrl.getOne);
router.put('/:id', auth, staff, [
  body('adresse_livraison').optional({ nullable: true }).trim().isLength({ max: 255 }),
  validate,
], ctrl.update);
router.patch('/:id/status', auth, staff, [v.orderStatus(), validate], ctrl.changeStatus);
router.delete('/:id', auth, requireRole('ADMIN'), ctrl.remove);

module.exports = router;
