/**
 * Helpers de pagination / tri / validation des identifiants.
 */
const ApiError = require('./apierror');

/** Lit ?page & ?limit avec garde-fous. */
function parsePagination(query, defaultLimit = 10) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
}

/** Sécurise le tri : seuls les champs explicitement autorisés sont acceptés. */
function parseSort(query, allowed, fallback) {
  const sort = allowed.includes(query.sort) ? query.sort : fallback;
  const order = String(query.order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';
  return { sort, order };
}

/** Valide un paramètre :id numérique. */
function parseId(value, label = 'identifiant') {
  const id = parseInt(value, 10);
  if (Number.isNaN(id) || id <= 0) throw ApiError.badRequest(`${label} invalide`);
  return id;
}

module.exports = { parsePagination, parseSort, parseId };
