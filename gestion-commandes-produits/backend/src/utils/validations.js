/**
 * Chaînes de validation réutilisables (express-validator).
 * Chaque règle possède un libellé de champ ("champ") lisible côté client.
 */
const { body } = require('express-validator');

const ROLES = ['ADMIN', 'GESTIONNAIRE', 'CLIENT'];
const ORDER_STATUSES = ['EN_ATTENTE', 'CONFIRMEE', 'EN_PREPARATION', 'EXPEDIEE', 'LIVREE', 'ANNULEE'];
const PAYMENT_METHODS = ['ESPECES', 'CARTE', 'MOBILE_MONEY', 'VIREMENT'];
const PAYMENT_STATUSES = ['EN_ATTENTE', 'PAYE', 'ECHOUE', 'REMBOURSE'];
const MOVEMENT_TYPES = ['ENTREE', 'SORTIE'];

const email = () =>
  body('email').trim().notEmpty().withMessage("L'email est obligatoire")
    .isEmail().withMessage("Format d'email invalide").normalizeEmail();

const password = (field = 'password') =>
  body(field).notEmpty().withMessage('Le mot de passe est obligatoire')
    .isLength({ min: 8 }).withMessage('8 caractères minimum')
    .matches(/[A-Z]/).withMessage('Au moins une majuscule')
    .matches(/[0-9]/).withMessage('Au moins un chiffre');

const nom = () => body('nom').trim().notEmpty().withMessage('Le nom est obligatoire').isLength({ max: 100 });
const prenom = () => body('prenom').trim().notEmpty().withMessage('Le prénom est obligatoire').isLength({ max: 100 });

const prix = () =>
  body('prix').notEmpty().withMessage('Le prix est obligatoire')
    .isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif');

const quantite = (field = 'quantite') =>
  body(field).notEmpty().withMessage('La quantité est obligatoire')
    .isInt({ min: 1 }).withMessage('La quantité doit être un entier positif');

const stock = () => body('stock').isInt({ min: 0 }).withMessage('Le stock doit être un entier positif ou nul');

const role = () => body('role').isIn(ROLES).withMessage(`Rôle invalide (${ROLES.join(', ')})`);
const orderStatus = () => body('statut').isIn(ORDER_STATUSES).withMessage('Statut de commande invalide');
const paymentMethod = () => body('methode').isIn(PAYMENT_METHODS).withMessage('Méthode de paiement invalide');
const paymentStatus = () => body('statut').isIn(PAYMENT_STATUSES).withMessage('Statut de paiement invalide');
const movementType = () => body('type').isIn(MOVEMENT_TYPES).withMessage('Type de mouvement invalide (ENTREE/SORTIE)');

module.exports = {
  ROLES, ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES, MOVEMENT_TYPES,
  email, password, nom, prenom, prix, quantite, stock, role,
  orderStatus, paymentMethod, paymentStatus, movementType,
};
