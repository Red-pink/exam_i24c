/**
 * Endpoints du tableau de bord (réservés au personnel).
 */
const dashboardModel = require('../models/dashboardModel');
const statsService = require('../services/statsService');
const movementModel = require('../models/movementModel');
const asyncHandler = require('../utils/asyncHandler');

/** GET /api/dashboard/stats — cartes principales. */
const stats = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await dashboardModel.getStats() });
});

/** GET /api/dashboard/sales?months=6 — série continue pour le graphique. */
const sales = asyncHandler(async (req, res) => {
  const months = Math.min(24, Math.max(1, parseInt(req.query.months, 10) || 6));
  res.json({ success: true, data: await statsService.salesSeries(months) });
});

/** GET /api/dashboard/top-products?limit=5 */
const topProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 5));
  res.json({ success: true, data: await dashboardModel.getTopProducts(limit) });
});

/** GET /api/dashboard/orders — répartition par statut + dernières commandes. */
const orders = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await dashboardModel.getOrdersOverview() });
});

/** GET /api/dashboard/stock — ruptures, faibles, activité récente. */
const stock = asyncHandler(async (req, res) => {
  const alertes = await dashboardModel.getStockOverview();
  const mouvements = await movementModel.recent(8);
  res.json({ success: true, data: { ...alertes, mouvements } });
});

module.exports = { stats, sales, topProducts, orders, stock };
