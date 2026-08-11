/**
 * Requêtes SQL liées aux commandes.
 * La création / changement de statut transactionnels se trouvent
 * dans services/orderService.js.
 */
const { pool } = require('../config/db');

async function findAll({ search, statut, customer_id, date_from, date_to, sort, order, limit, offset }) {
  const where = [];
  const params = [];

  if (search) { where.push('o.numero_commande LIKE ?'); params.push(`%${search}%`); }
  if (statut) { where.push('o.statut = ?'); params.push(statut); }
  if (customer_id) { where.push('o.customer_id = ?'); params.push(customer_id); }
  if (date_from) { where.push('o.date_commande >= ?'); params.push(date_from); }
  if (date_to) { where.push('o.date_commande <= ?'); params.push(`${date_to} 23:59:59`); }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sortable = { date_commande: 'o.date_commande', montant_total: 'o.montant_total', numero: 'o.numero_commande' };
  const orderBy = sortable[sort] || 'o.date_commande';

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM orders o ${clause}`, params);
  const [rows] = await pool.query(
    `SELECT o.*, u.nom, u.prenom, u.email,
            c.telephone, c.ville,
            (SELECT COALESCE(SUM(p2.montant), 0) FROM payments p2
              WHERE p2.order_id = o.id AND p2.statut = 'PAYE') AS total_paye
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     LEFT JOIN users u ON u.id = c.user_id
     ${clause}
     ORDER BY ${orderBy} ${order}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return { rows, total };
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT o.*, u.nom, u.prenom, u.email, c.telephone, c.adresse, c.ville
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     LEFT JOIN users u ON u.id = c.user_id
     WHERE o.id = ?`,
    [id]
  );
  if (!rows[0]) return null;

  const [details] = await pool.query(
    `SELECT d.*, p.nom AS produit, p.reference, p.image
     FROM order_details d JOIN products p ON p.id = d.product_id
     WHERE d.order_id = ?`,
    [id]
  );
  const [payments] = await pool.query(
    'SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC', [id]
  );
  return { ...rows[0], details, payments };
}

async function updateAdresse(id, adresse) {
  await pool.query('UPDATE orders SET adresse_livraison = ? WHERE id = ?', [adresse, id]);
  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM orders WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, updateAdresse, remove };
