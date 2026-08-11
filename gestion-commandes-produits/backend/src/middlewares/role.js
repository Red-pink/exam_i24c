/**
 * Restreint l'accès d'une route à un ou plusieurs rôles.
 * Usage : router.post('/', auth, requireRole('ADMIN','GESTIONNAIRE'), ...)
 */
const ApiError = require('../utils/ApiError');

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) {
    return next(ApiError.forbidden('Vous n\'avez pas les droits nécessaires pour cette action'));
  }
  next();
};

module.exports = requireRole;
