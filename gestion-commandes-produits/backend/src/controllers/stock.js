/**
 * Gestion du stock : vue d'ensemble, alertes, journal des mouvements, ajustements.
 */
const movementModel = require('../models/movementModel');
const dashboardModel = require('../models/dashboardModel');
const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, parseId } = require('../utils/pagination');

/** GET /api/stock — produits avec état calculé (OK / FAIBLE / RUPTURE). */
const overview = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, 15);
  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM products');
  const [rows] = await pool.query(
    `SELECT p.id, p.nom, p.reference, p.stock, p.seuil_stock, p.actif, c.nom AS categorie,
            CASE WHEN p.stock = 0 THEN 'RUPTURE'
                 WHEN p.stock <= p.seuil_stock THEN 'FAIBLE'
                 ELSE 'OK' END AS etat
     FROM products p JOIN categories c ON c.id = p.category_id
     ORDER BY CASE WHEN p.stock = 0 THEN 0 WHEN p.stock <= p.seuil_stock THEN 1 ELSE 2 END, p.stock ASC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  const alertes = await dashboardModel.getStockOverview();
  res.json({
    success: true,
    data: {
      items: rows, total, page, limit,
      totalPages: Math.ceil(total / limit),
      compteurs: { ruptures: alertes.ruptures.length, faibles: alertes.faibles.length },
    },
  });
});

/** GET /api/stock/alerts */
const alerts = asyncHandler(async (req, res) => {
  const data = await dashboardModel.getStockOverview();
  res.json({ success: true, data });
});

/** GET /api/stock/movements */
const movements = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, 15);
  const { rows, total } = await movementModel.findAll({
    product_id: req.query.product_id ? parseId(req.query.product_id, 'produit') : undefined,
    type: req.query.type,
    search: req.query.search,
    limit, offset,
  });
  res.json({ success: true, data: { items: rows, total, page, limit, totalPages: Math.ceil(total / limit) } });
});

/** POST /api/stock/movements — ajustement transactionnel ENTREE / SORTIE. */
const adjust = asyncHandler(async (req, res) => {
  const { product_id, type, quantite, motif } = req.body;
  const movement = await movementModel.adjust({ product_id, type, quantite, motif });
  res.status(201).json({ success: true, message: `Mouvement ${type} de ${quantite} enregistré`, data: movement });
});

module.exports = { overview, alerts, movements, adjust };
