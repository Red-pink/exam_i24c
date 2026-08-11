/**
 * Collecte les erreurs express-validator et répond 422
 * avec une liste d'erreurs par champ (affichées sous les champs côté client).
 */
const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ champ: e.path, message: e.msg }));
  return res.status(422).json({ success: false, message: 'Erreurs de validation', errors });
};

module.exports = validate;
