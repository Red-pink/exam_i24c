/**
 * Requêtes SQL liées aux catégories.
 */
const { pool } = require('../config/db');

async function findAll({ actif } = {}) {
  const where = [];
  const params = [];
  if (actif !== undefined && actif !== '') { where.push('c.actif = ?'); params.push(Number(actif)); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT c.*, COUNT(p.id) AS products_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     ${clause}
     GROUP BY c.id
     ORDER BY c.nom ASC`,
    params
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT c.*, COUNT(p.id) AS products_count
     FROM categories c LEFT JOIN products p ON p.category_id = c.id
     WHERE c.id = ? GROUP BY c.id`,
    [id]
  );
  return rows[0] || null;
}

async function create({ nom, description, actif }) {
  const [result] = await pool.query(
    'INSERT INTO categories (nom, description, actif) VALUES (?, ?, ?)',
    [nom, description || null, actif === undefined ? 1 : Number(!!actif)]
  );
  return findById(result.insertId);
}

async function update(id, { nom, description, actif }) {
  await pool.query(
    'UPDATE categories SET nom = ?, description = ?, actif = ? WHERE id = ?',
    [nom, description || null, actif ? 1 : 0, id]
  );
  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, create, update, remove };
