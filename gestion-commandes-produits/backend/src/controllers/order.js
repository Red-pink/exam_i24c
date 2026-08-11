/**
 * Gestion des commandes : consultation, création transactionnelle
 * (délégation à services/orderService), statuts et suppression.
 */
const orderModel = require('../models/orderModel');
const orderService = require('../services/orderService');
const customerModel = require('../models/customerModel');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { parsePagination, parseSort, parseId } = require('../utils/pagination');

const SORTABLE = ['date_commande', 'montant_total', 'numero'];

/** GET /api/orders */
const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { sort, order } = parseSort(req.query, SORTABLE, 'date_commande');
  const { rows, total } = await orderModel.findAll({
    search: req.query.search,
    statut: req.query.statut,
    customer_id: req.query.customer_id,
    date_from: req.query.date_from,
    date_to: req.query.date_to,
    sort, order, limit, offset,
  });
  res.json({ success: true, data: { items: rows, total, page, limit, totalPages: Math.ceil(total / limit) } });
});

/** GET /api/orders/:id — staff, ou CLIENT consultant SA propre commande. */
const getOne = asyncHandler(async (req, res) => {
  const order = await orderModel.findById(parseId(req.params.id));
  if (!order) throw ApiError.notFound('Commande introuvable');

  if (req.user.role === 'CLIENT') {
    const customer = await customerModel.findByUserId(req.user.id);
    if (!customer || customer.id !== order.customer_id) {
      throw ApiError.forbidden('Vous ne pouvez consulter que vos propres commandes');
    }
  }
  res.json({ success: true, data: order });
});

/** POST /api/orders — vérification stock + totaux + transaction (voir service). */
const create = asyncHandler(async (req, res) => {
  const { customer_id, adresse_livraison, details, paiement } = req.body;
  const result = await orderService.create({ customer_id, adresse_livraison, details, paiement });
  const order = await orderModel.findById(result.orderId);
  res.status(201).json({
    success: true,
    message: `Commande ${result.numero} créée (${result.montantTotal.toFixed(2)} MAD)`,
    data: order,
  });
});

/** PUT /api/orders/:id — adresse de livraison (commande modifiable uniquement). */
const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const order = await orderModel.findById(id);
  if (!order) throw ApiError.notFound('Commande introuvable');
  if (['LIVREE', 'ANNULEE'].includes(order.statut)) {
    throw ApiError.badRequest(`Impossible de modifier une commande ${order.statut}`);
  }
  const updated = await orderModel.updateAdresse(id, req.body.adresse_livraison || null);
  res.json({ success: true, message: 'Commande mise à jour', data: updated });
});

/** PATCH /api/orders/:id/status */
const changeStatus = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await orderService.changeStatus(id, req.body.statut);
  const order = await orderModel.findById(id);
  res.json({ success: true, message: `Statut mis à jour : ${order.statut}`, data: order });
});

/** DELETE /api/orders/:id — Admin, commandes EN_ATTENTE / ANNULEE seulement. */
const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await orderService.removeOrder(id);
  res.json({ success: true, message: 'Commande supprimée' });
});

module.exports = { list, getOne, create, update, changeStatus, remove };
