/**
 * CRUD des clients + historique de commandes.
 */
const customerModel = require('../models/customerModel');
const orderModel = require('../models/orderModel');
const userModel = require('../models/userModel');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { parsePagination, parseId } = require('../utils/pagination');

/** GET /api/customers */
const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { rows, total } = await customerModel.findAll({ search: req.query.search, limit, offset });
  res.json({ success: true, data: { items: rows, total, page, limit, totalPages: Math.ceil(total / limit) } });
});

/** GET /api/customers/:id */
const getOne = asyncHandler(async (req, res) => {
  const customer = await customerModel.findById(parseId(req.params.id));
  if (!customer) throw ApiError.notFound('Client introuvable');
  res.json({ success: true, data: customer });
});

/** GET /api/customers/:id/orders */
const orders = asyncHandler(async (req, res) => {
  const customerId = parseId(req.params.id);
  const customer = await customerModel.findById(customerId);
  if (!customer) throw ApiError.notFound('Client introuvable');
  const { page, limit, offset } = parsePagination(req.query);
  const { rows, total } = await orderModel.findAll({ customer_id: customerId, limit, offset, sort: 'date_commande', order: 'DESC' });
  res.json({ success: true, data: { items: rows, total, page, limit, totalPages: Math.ceil(total / limit) } });
});

/** POST /api/customers */
const create = asyncHandler(async (req, res) => {
  const { user_id, telephone, adresse, ville } = req.body;

  if (user_id) {
    const user = await userModel.findById(user_id);
    if (!user) throw ApiError.badRequest('Compte utilisateur introuvable');
    const existing = await customerModel.findByUserId(user_id);
    if (existing) throw ApiError.conflict('Ce compte utilisateur est déjà lié à un client');
  }

  const customer = await customerModel.create({ user_id, telephone, adresse, ville });
  res.status(201).json({ success: true, message: 'Client créé', data: customer });
});

/** PUT /api/customers/:id */
const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await customerModel.findById(id);
  if (!existing) throw ApiError.notFound('Client introuvable');

  const { user_id, telephone, adresse, ville } = req.body;
  if (user_id && user_id !== existing.user_id) {
    const linked = await customerModel.findByUserId(user_id);
    if (linked) throw ApiError.conflict('Ce compte utilisateur est déjà lié à un autre client');
  }

  const customer = await customerModel.update(id, {
    user_id: user_id ?? existing.user_id,
    telephone: telephone ?? existing.telephone,
    adresse: adresse ?? existing.adresse,
    ville: ville ?? existing.ville,
  });
  res.json({ success: true, message: 'Client mis à jour', data: customer });
});

/** DELETE /api/customers/:id — impossible si commandes existantes. */
const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await customerModel.findById(id);
  if (!existing) throw ApiError.notFound('Client introuvable');
  if (existing.stats.commandes > 0) {
    throw ApiError.conflict(`Impossible : ce client possède ${existing.stats.commandes} commande(s)`);
  }
  await customerModel.remove(id);
  res.json({ success: true, message: 'Client supprimé' });
});

module.exports = { list, getOne, orders, create, update, remove };
