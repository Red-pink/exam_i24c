/**
 * Requêtes SQL liées aux paiements.
 */
const { pool } = require('../config/db');

async function findAll({ search, statut, methode, limit, offset }) {
  const where = [];
  const params = [];
  if (search) { where.push('o.numero_commande LIKE ?'); params.push(`%${search}%`); }
  if (statut) { where.push('p.statut = ?'); params.push(statut); }
  if (methode) { where.push('p.methode = ?'); params.push(methode); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM payments p JOIN orders o ON o.id = p.order_id ${clause}`,
    params
  );
  const [rows] = await pool.query(
    `SELECT p.*, o.numero_commande, o.montant_total
     FROM payments p JOIN orders o ON o.id = p.order_id
     ${clause}
     ORDER BY p.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return { rows, total };
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT p.*, o.numero_commande, o.montant_total
     FROM payments p JOIN orders o ON o.id = p.order_id WHERE p.id = ?`,
    [id]
  );
  return rows[0] || null;
}

/** Total déjà payé (statut PAYE) pour une commande. Connexion optionnelle (transactions). */
async function sumPaidByOrder(orderId, conn = pool) {
  const [[{ total }]] = await conn.query(
    "SELECT COALESCE(SUM(montant), 0) AS total FROM payments WHERE order_id = ? AND statut = 'PAYE'",
    [orderId]
  );
  return Number(total);
}

async function create({ order_id, montant, methode, statut }, conn = pool) {
  const [result] = await conn.query(
    `INSERT INTO payments (order_id, montant, methode, statut, date_paiement)
     VALUES (?, ?, ?, ?, IF(? = 'PAYE', NOW(), NULL))`,
    [order_id, montant, methode, statut || 'EN_ATTENTE', statut || 'EN_ATTENTE']
  );
  return result.insertId;
}

async function updateStatut(id, statut) {
  await pool.query(
    'UPDATE payments SET statut = ?, date_paiement = IF(? = \'PAYE\', NOW(), date_paiement) WHERE id = ?',
    [statut, statut, id]
  );
  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM payments WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, sumPaidByOrder, create, updateStatut, remove };
