/**
 * Vérifie le JWT (en-tête Authorization: Bearer ...) et charge
 * l'utilisateur courant depuis la base (compte actif requis).
 */
const { verifyToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pool } = require('../config/db');

const authMiddleware = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) throw ApiError.unauthorized('Token d\'authentification manquant');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw ApiError.unauthorized('Token invalide ou expiré');
  }

  const [rows] = await pool.query(
    'SELECT id, nom, prenom, email, role, actif FROM users WHERE id = ?',
    [payload.id]
  );

  if (!rows.length) throw ApiError.unauthorized('Utilisateur introuvable');
  if (!rows[0].actif) throw ApiError.forbidden('Compte désactivé. Contactez un administrateur.');

  req.user = rows[0];
  next();
});

module.exports = authMiddleware;
