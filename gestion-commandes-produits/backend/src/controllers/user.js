/**
 * Administration des utilisateurs (réservé ADMIN).
 */
const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { parsePagination, parseId } = require('../utils/pagination');

/** GET /api/users */
const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { rows, total } = await userModel.findAll({
    search: req.query.search, role: req.query.role, actif: req.query.actif, limit, offset,
  });
  res.json({ success: true, data: { items: rows, total, page, limit, totalPages: Math.ceil(total / limit) } });
});

/** GET /api/users/clients — comptes CLIENT prêts à lier à une fiche client. */
const listClients = asyncHandler(async (req, res) => {
  const rows = await userModel.findClients();
  res.json({ success: true, data: rows });
});

/** GET /api/users/:id */
const getOne = asyncHandler(async (req, res) => {
  const user = await userModel.findById(parseId(req.params.id));
  if (!user) throw ApiError.notFound('Utilisateur introuvable');
  res.json({ success: true, data: user });
});

/** POST /api/users */
const create = asyncHandler(async (req, res) => {
  const { nom, prenom, email, password, role } = req.body;
  const existing = await userModel.findByEmail(email);
  if (existing) throw ApiError.conflict('Un compte existe déjà avec cet email');
  const hash = await bcrypt.hash(password, 10);
  const user = await userModel.create({ nom, prenom, email, password: hash, role });
  res.status(201).json({ success: true, message: 'Utilisateur créé', data: user });
});

/** PUT /api/users/:id — modification + réinitialisation optionnelle du mot de passe. */
const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const user = await userModel.findById(id);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');

  const { nom, prenom, email, role, password } = req.body;
  if (email && email !== user.email) {
    const existing = await userModel.findByEmail(email);
    if (existing) throw ApiError.conflict('Un compte existe déjà avec cet email');
  }
  const payload = { nom, prenom, email, role };
  if (password) payload.password = await bcrypt.hash(password, 10);

  const updated = await userModel.update(id, payload);
  res.json({ success: true, message: 'Utilisateur mis à jour', data: updated });
});

/** PATCH /api/users/:id/toggle — activation / désactivation (pas sur soi-même). */
const toggle = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === req.user.id) throw ApiError.badRequest('Vous ne pouvez pas désactiver votre propre compte');
  const user = await userModel.findById(id);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');
  const updated = await userModel.setActif(id, !user.actif);
  res.json({ success: true, message: updated.actif ? 'Compte activé' : 'Compte désactivé', data: updated });
});

/** DELETE /api/users/:id */
const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === req.user.id) throw ApiError.badRequest('Vous ne pouvez pas supprimer votre propre compte');
  const user = await userModel.findById(id);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');

  try {
    await userModel.remove(id);
    res.json({ success: true, message: 'Utilisateur supprimé' });
  } catch (err) {
    if (err.code && err.code.startsWith('ER_ROW_IS_REFERENCED')) {
      throw ApiError.conflict('Cet utilisateur possède des données liées (commandes/clients). Désactivez-le plutôt.');
    }
    throw err;
  }
});

module.exports = { list, listClients, getOne, create, update, toggle, remove };
