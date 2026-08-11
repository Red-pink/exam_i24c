/**
 * Requêtes SQL liées aux produits : recherche, filtres, tri, pagination.
 */
const { pool } = require('../config/db');

const SELECT = `
  SELECT p.*, c.nom AS categorie
  FROM products p
  JOIN categories c ON c.id = p.category_id`;

async function findAll({ search, category_id, min_price, max_price, stock, actif, sort, order, limit, offset }) {
  const where = [];
  const params = [];

  if (search) {
    where.push('(p.nom LIKE ? OR p.reference LIKE ? OR p.description LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (category_id) { where.push('p.category_id = ?'); params.push(category_id); }
  if (min_price !== undefined && min_price !== '') { where.push('p.prix >= ?'); params.push(min_price); }
  if (max_price !== undefined && max_price !== '') { where.push('p.prix <= ?'); params.push(max_price); }
  if (stock === 'low') where.push('p.stock > 0 AND p.stock <= p.seuil_stock');
  if (stock === 'out') where.push('p.stock = 0');
  if (stock === 'in') where.push('p.stock > p.seuil_stock');
  if (actif !== undefined && actif !== '') { where.push('p.actif = ?'); params.push(Number(actif)); }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sortable = { nom: 'p.nom', prix: 'p.prix', stock: 'p.stock', created_at: 'p.created_at' };
  const orderBy = sortable[sort] || 'p.created_at';

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM products p ${clause}`,
    params
  );
  const [rows] = await pool.query(
    `${SELECT} ${clause} ORDER BY ${orderBy} ${order} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return { rows, total };
}

async function findById(id) {
  const [rows] = await pool.query(`${SELECT} WHERE p.id = ?`, [id]);
  return rows[0] || null;
}

async function findByReference(reference) {
  const [rows] = await pool.query('SELECT id FROM products WHERE reference = ?', [reference]);
  return rows[0] || null;
}

async function create({ category_id, nom, description, reference, prix, stock, seuil_stock, image, actif }) {
  const [result] = await pool.query(
    `INSERT INTO products (category_id, nom, description, reference, prix, stock, seuil_stock, image, actif)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [category_id, nom, description || null, reference, prix, stock, seuil_stock, image || null,
     actif === undefined ? 1 : Number(!!actif)]
  );
  return findById(result.insertId);
}

async function update(id, { category_id, nom, description, reference, prix, stock, seuil_stock, image, actif }) {
  await pool.query(
    `UPDATE products
     SET category_id = ?, nom = ?, description = ?, reference = ?, prix = ?,
         stock = ?, seuil_stock = ?, image = ?, actif = ?
     WHERE id = ?`,
    [category_id, nom, description || null, reference, prix, stock, seuil_stock, image || null,
     actif ? 1 : 0, id]
  );
  return findById(id);
}

async function setActif(id, actif) {
  await pool.query('UPDATE products SET actif = ? WHERE id = ?', [actif ? 1 : 0, id]);
  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

/** Compte les références (commandes) d'un produit — utile avant suppression. */
async function countOrderReferences(id) {
  const [[{ total }]] = await pool.query(
    'SELECT COUNT(*) AS total FROM order_details WHERE product_id = ?', [id]
  );
  return total;
}

module.exports = { findAll, findById, findByReference, create, update, setActif, remove, countOrderReferences };
