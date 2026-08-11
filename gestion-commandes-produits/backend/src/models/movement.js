/**
 * Requêtes SQL liées aux mouvements de stock.
 * L'ajustement s'effectue dans une transaction : mise à jour du
 * stock + écriture du mouvement de façon atomique.
 */
const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');

async function findAll({ product_id, type, search, limit, offset }) {
  const where = [];
  const params = [];
  if (product_id) { where.push('m.product_id = ?'); params.push(product_id); }
  if (type) { where.push('m.type = ?'); params.push(type); }
  if (search) { where.push('p.nom LIKE ?'); params.push(`%${search}%`); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM product_movements m JOIN products p ON p.id = m.product_id ${clause}`,
    params
  );
  const [rows] = await pool.query(
    `SELECT m.*, p.nom AS produit, p.reference
     FROM product_movements m JOIN products p ON p.id = m.product_id
     ${clause}
     ORDER BY m.created_at DESC, m.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return { rows, total };
}

/**
 * Ajuste le stock d'un produit (ENTREE/SORTIE) en transaction.
 * Refuse toute sortie qui rendrait le stock négatif.
 */
async function adjust({ product_id, type, quantite, motif }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query('SELECT id, stock, actif FROM products WHERE id = ? FOR UPDATE', [product_id]);
    if (!rows.length) throw ApiError.notFound('Produit introuvable');

    const stock = rows[0].stock;
    if (type === 'SORTIE' && stock < quantite) {
      throw ApiError.badRequest(`Stock insuffisant : ${stock} unité(s) disponible(s), ${quantite} demandée(s)`);
    }

    await conn.query(
      'UPDATE products SET stock = stock ' + (type === 'ENTREE' ? '+' : '-') + ' ? WHERE id = ?',
      [quantite, product_id]
    );
    const [result] = await conn.query(
      'INSERT INTO product_movements (product_id, type, quantite, motif) VALUES (?, ?, ?, ?)',
      [product_id, type, quantite, motif || null]
    );

    await conn.commit();
    return { id: result.insertId, product_id, type, quantite, motif: motif || null };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function recent(limit = 8) {
  const [rows] = await pool.query(
    `SELECT m.*, p.nom AS produit, p.reference
     FROM product_movements m JOIN products p ON p.id = m.product_id
     ORDER BY m.created_at DESC, m.id DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

module.exports = { findAll, adjust, recent };
