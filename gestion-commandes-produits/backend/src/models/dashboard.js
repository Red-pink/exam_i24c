/**
 * Requêtes d'agrégation pour le tableau de bord.
 */
const { pool } = require('../config/db');

async function getStats() {
  const [[ca]] = await pool.query(
    "SELECT COALESCE(SUM(montant_total), 0) AS ca_total FROM orders WHERE statut <> 'ANNULEE'"
  );
  const [[orders]] = await pool.query('SELECT COUNT(*) AS total FROM orders');
  const [[pending]] = await pool.query("SELECT COUNT(*) AS total FROM orders WHERE statut = 'EN_ATTENTE'");
  const [[customers]] = await pool.query('SELECT COUNT(*) AS total FROM customers');
  const [[products]] = await pool.query('SELECT COUNT(*) AS total FROM products WHERE actif = 1');
  const [[ruptures]] = await pool.query('SELECT COUNT(*) AS total FROM products WHERE stock = 0 AND actif = 1');
  const [[faibles]] = await pool.query(
    'SELECT COUNT(*) AS total FROM products WHERE stock > 0 AND stock <= seuil_stock AND actif = 1'
  );
  const [[encaisse]] = await pool.query(
    "SELECT COALESCE(SUM(montant), 0) AS total FROM payments WHERE statut = 'PAYE'"
  );

  // CA du mois courant vs mois précédent (variation %)
  const [[mois]] = await pool.query(
    `SELECT COALESCE(SUM(CASE WHEN DATE_FORMAT(date_commande, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')
              THEN montant_total END), 0) AS courant,
            COALESCE(SUM(CASE WHEN DATE_FORMAT(date_commande, '%Y-%m') =
                  DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), '%Y-%m')
              THEN montant_total END), 0) AS precedent
     FROM orders WHERE statut <> 'ANNULEE'`
  );
  const variation = mois.precedent > 0
    ? Math.round(((mois.courant - mois.precedent) / mois.precedent) * 100)
    : null;

  return {
    ca_total: Number(ca.ca_total),
    commandes: orders.total,
    commandes_en_attente: pending.total,
    clients: customers.total,
    produits: products.total,
    ruptures: ruptures.total,
    stocks_faibles: faibles.total,
    paiements_encaisses: Number(encaisse.total),
    ca_mois_courant: Number(mois.courant),
    ca_variation: variation,
  };
}

async function getSales(months = 6) {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(date_commande, '%Y-%m') AS mois,
            COUNT(*) AS commandes,
            COALESCE(SUM(montant_total), 0) AS chiffre_affaires
     FROM orders
     WHERE statut <> 'ANNULEE' AND date_commande >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)
     GROUP BY mois ORDER BY mois`,
    [months]
  );
  return rows;
}

async function getTopProducts(limit = 5) {
  const [rows] = await pool.query(
    `SELECT p.id, p.nom, p.reference, c.nom AS categorie,
            SUM(d.quantite) AS quantite_vendue,
            SUM(d.sous_total) AS chiffre_affaires
     FROM order_details d
     JOIN products p ON p.id = d.product_id
     JOIN categories c ON c.id = p.category_id
     JOIN orders o ON o.id = d.order_id AND o.statut <> 'ANNULEE'
     GROUP BY p.id, p.nom, p.reference, c.nom
     ORDER BY quantite_vendue DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

async function getOrdersOverview() {
  const [parStatut] = await pool.query(
    'SELECT statut, COUNT(*) AS total FROM orders GROUP BY statut'
  );
  const [recentes] = await pool.query(
    `SELECT o.id, o.numero_commande, o.date_commande, o.montant_total, o.statut,
            CONCAT(COALESCE(u.prenom,''),' ',COALESCE(u.nom,'')) AS client
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     LEFT JOIN users u ON u.id = c.user_id
     ORDER BY o.date_commande DESC, o.id DESC LIMIT 5`
  );
  return { parStatut, recentes };
}

async function getStockOverview() {
  const [ruptures] = await pool.query(
    `SELECT p.id, p.nom, p.reference, p.stock, p.seuil_stock, c.nom AS categorie
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.stock = 0 AND p.actif = 1 ORDER BY p.nom LIMIT 10`
  );
  const [faibles] = await pool.query(
    `SELECT p.id, p.nom, p.reference, p.stock, p.seuil_stock, c.nom AS categorie
     FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.stock > 0 AND p.stock <= p.seuil_stock AND p.actif = 1
     ORDER BY p.stock ASC LIMIT 10`
  );
  return { ruptures, faibles };
}

module.exports = { getStats, getSales, getTopProducts, getOrdersOverview, getStockOverview };
