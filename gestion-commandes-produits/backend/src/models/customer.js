/**
 * Requêtes SQL liées aux clients (jointure avec le compte utilisateur).
 */
const { pool } = require('../config/db');

const SELECT = `
  SELECT c.*, u.nom, u.prenom, u.email, u.actif AS utilisateur_actif
  FROM customers c
  LEFT JOIN users u ON u.id = c.user_id`;

async function findAll({ search, limit, offset }) {
  const where = [];
  const params = [];
  if (search) {
    where.push('(u.nom LIKE ? OR u.prenom LIKE ? OR u.email LIKE ? OR c.telephone LIKE ? OR c.ville LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like, like);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM customers c LEFT JOIN users u ON u.id = c.user_id ${clause}`,
    params
  );
  const [rows] = await pool.query(
    `${SELECT} ${clause} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return { rows, total };
}

async function findById(id) {
  const [rows] = await pool.query(`${SELECT} WHERE c.id = ?`, [id]);
  if (!rows[0]) return null;

  const [[stats]] = await pool.query(
    `SELECT COUNT(*) AS commandes,
            COALESCE(SUM(CASE WHEN statut <> 'ANNULEE' THEN montant_total END), 0) AS total_depense
     FROM orders WHERE customer_id = ?`,
    [id]
  );
  return { ...rows[0], stats };
}

async function findByUserId(userId) {
  const [rows] = await pool.query(`${SELECT} WHERE c.user_id = ?`, [userId]);
  return rows[0] || null;
}

async function create({ user_id, telephone, adresse, ville }) {
  const [result] = await pool.query(
    'INSERT INTO customers (user_id, telephone, adresse, ville) VALUES (?, ?, ?, ?)',
    [user_id || null, telephone || null, adresse || null, ville || null]
  );
  return findById(result.insertId);
}

async function update(id, { user_id, telephone, adresse, ville }) {
  await pool.query(
    'UPDATE customers SET user_id = ?, telephone = ?, adresse = ?, ville = ? WHERE id = ?',
    [user_id || null, telephone || null, adresse || null, ville || null, id]
  );
  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM customers WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, findByUserId, create, update, remove };
