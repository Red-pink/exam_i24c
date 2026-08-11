/**
 * 404 + gestion centralisée des erreurs.
 * Traduit aussi les erreurs MySQL courantes (doublons, contraintes FK).
 */
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(ApiError.notFound(`Route introuvable : ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Erreur interne du serveur';
  let errors = err.errors || null;

  // --- Traduction des erreurs MySQL fréquentes ---
  if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message = 'Une ressource avec ces informations existe déjà (valeur unique dupliquée)';
  } else if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
    statusCode = 409;
    message = 'Suppression impossible : des données liées existent encore';
  } else if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    statusCode = 400;
    message = 'Référence invalide : la ressource liée n\'existe pas';
  } else if (err.code === 'ER_BAD_FIELD_ERROR' || err.code === 'ER_PARSE_ERROR') {
    message = 'Erreur de requête base de données';
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[ERREUR]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    ...(env.nodeEnv === 'development' && statusCode >= 500 && { stack: err.stack }),
  });
}

module.exports = { notFound, errorHandler };
