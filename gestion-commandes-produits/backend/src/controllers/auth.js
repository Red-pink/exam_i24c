/**
 * Authentification : inscription, connexion, profil courant, mot de passe.
 */
const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');
const customerModel = require('../models/customerModel');
const { signToken } = require('../utils/jwt');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

function sanitize(user) {
  const { password, ...rest } = user;
  return rest;
}

/** POST /api/auth/register — crée un compte CLIENT (+ profil client optionnel). */
const register = asyncHandler(async (req, res) => {
  const { nom, prenom, email, password, telephone, adresse, ville } = req.body;

  const existing = await userModel.findByEmail(email);
  if (existing) throw ApiError.conflict('Un compte existe déjà avec cet email');

  const hash = await bcrypt.hash(password, 10);
  const user = await userModel.create({ nom, prenom, email, password: hash, role: 'CLIENT' });

  if (telephone || adresse || ville) {
    await customerModel.create({ user_id: user.id, telephone, adresse, ville });
  }

  res.status(201).json({ success: true, message: 'Compte créé avec succès', data: { token: signToken(user), user } });
});

/** POST /api/auth/login */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await userModel.findByEmail(email, true);
  if (!user) throw ApiError.unauthorized('Email ou mot de passe incorrect');
  if (!user.actif) throw ApiError.forbidden('Compte désactivé. Contactez un administrateur.');

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) throw ApiError.unauthorized('Email ou mot de passe incorrect');

  res.json({ success: true, message: 'Connexion réussie', data: { token: signToken(user), user: sanitize(user) } });
});

/** GET /api/auth/me — utilisateur courant + profil client éventuel. */
const me = asyncHandler(async (req, res) => {
  const customer = await customerModel.findByUserId(req.user.id);
  res.json({ success: true, data: { user: req.user, customer } });
});

/** PUT /api/auth/me — mise à jour du nom / prénom. */
const updateMe = asyncHandler(async (req, res) => {
  const { nom, prenom } = req.body;
  const user = await userModel.update(req.user.id, { nom, prenom });
  res.json({ success: true, message: 'Profil mis à jour', data: user });
});

/** PUT /api/auth/password — changement de mot de passe. */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await userModel.findByEmail(req.user.email, true);
  const ok = await bcrypt.compare(currentPassword, user.password);
  if (!ok) throw ApiError.badRequest('Le mot de passe actuel est incorrect');

  const hash = await bcrypt.hash(newPassword, 10);
  await userModel.update(req.user.id, { password: hash });
  res.json({ success: true, message: 'Mot de passe modifié avec succès' });
});

/** POST /api/auth/logout — stateless : le client supprime son token. */
const logout = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Déconnexion réussie' });
});

module.exports = { register, login, me, updateMe, changePassword, logout };
