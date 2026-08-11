/**
 * Gestion des paiements : encaissement, suivi, statuts.
 */
const paymentModel = require('../models/paymentModel');
const orderModel = require('../models/orderModel');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { parsePagination, parseId } = require('../utils/pagination');

/** GET /api/payments */
const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { rows, total } = await paymentModel.findAll({
    search: req.query.search, statut: req.query.statut, methode: req.query.methode, limit, offset,
  });
  res.json({ success: true, data: { items: rows, total, page, limit, totalPages: Math.ceil(total / limit) } });
});

/** GET /api/payments/:id */
const getOne = asyncHandler(async (req, res) => {
  const payment = await paymentModel.findById(parseId(req.params.id));
  if (!payment) throw ApiError.notFound('Paiement introuvable');
  res.json({ success: true, data: payment });
});

/** POST /api/payments — enregistre un paiement (contrôle du reste à payer). */
const create = asyncHandler(async (req, res) => {
  const { order_id, montant, methode, statut } = req.body;

  const order = await orderModel.findById(order_id);
  if (!order) throw ApiError.badRequest('Commande introuvable');
  if (order.statut === 'ANNULEE') throw ApiError.badRequest('Impossible de payer une commande annulée');

  const dejaPaye = await paymentModel.sumPaidByOrder(order_id);
  const reste = Number((order.montant_total - dejaPaye).toFixed(2));
  if (montant > reste) {
    throw ApiError.badRequest(`Montant supérieur au reste à payer (${reste.toFixed(2)} MAD)`);
  }

  const id = await paymentModel.create({ order_id, montant, methode, statut });
  const payment = await paymentModel.findById(id);
  res.status(201).json({ success: true, message: 'Paiement enregistré', data: payment });
});

/** PATCH /api/payments/:id/status */
const changeStatus = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await paymentModel.findById(id);
  if (!existing) throw ApiError.notFound('Paiement introuvable');
  const payment = await paymentModel.updateStatut(id, req.body.statut);
  res.json({ success: true, message: `Paiement passé au statut ${payment.statut}`, data: payment });
});

/** DELETE /api/payments/:id — Admin, paiements non encaissés seulement. */
const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await paymentModel.findById(id);
  if (!existing) throw ApiError.notFound('Paiement introuvable');
  if (existing.statut === 'PAYE') {
    throw ApiError.badRequest('Un paiement encaissé ne peut pas être supprimé (passez-le en REMBOURSE)');
  }
  await paymentModel.remove(id);
  res.json({ success: true, message: 'Paiement supprimé' });
});

module.exports = { list, getOne, create, changeStatus, remove };
