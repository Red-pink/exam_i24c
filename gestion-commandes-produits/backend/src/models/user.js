/**
 * Requêtes SQL liées aux utilisateurs.
 * Le mot de passe n'est jamais renvoyé par les lectures publiques.
 */
const { pool } = require('../config/db');

const PUBLIC_FIELDS = 'id, nom, prenom, email, role, actif, created_at, updated_at';

async function findAll({ search, role, actif, limit, offset }) {
  const where = [];
  const params = [];

  if (search) {
    where.push('(nom LIKE ? OR prenom LIKE ? OR email LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (role) { where.push('role = ?'); params.push(role); }
  if (actif !== undefined && actif !== '') { where.push('actif = ?'); params.push(Number(actif)); }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM users ${clause}`, params);
  const [rows] = await pool.query(
    `SELECT ${PUBLIC_FIELDS} FROM users ${clause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return { rows, total };
}

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [id]);
  return rows[0] || null;
}

async function findByEmail(email, withPassword = false) {
  const fields = withPassword ? '*' : PUBLIC_FIELDS;
  const [rows] = await pool.query(`SELECT ${fields} FROM users WHERE email = ?`, [email]);
  return rows[0] || null;
}

async function findClients() {
  const [rows] = await pool.query(
    `SELECT ${PUBLIC_FIELDS} FROM users WHERE role = 'CLIENT' AND actif = 1 ORDER BY nom, prenom`
  );
  return rows;
}

async function create({ nom, prenom, email, password, role }) {
  const [result] = await pool.query(
    'INSERT INTO users (nom, prenom, email, password, role) VALUES (?, ?, ?, ?, ?)',
    [nom, prenom, email, password, role || 'CLIENT']
  );
  return findById(result.insertId);
}

async function update(id, { nom, prenom, email, role, password }) {
  const sets = [];
  const params = [];
  if (nom !== undefined) { sets.push('nom = ?'); params.push(nom); }
  if (prenom !== undefined) { sets.push('prenom = ?'); params.push(prenom); }
  if (email !== undefined) { sets.push('email = ?'); params.push(email); }
  if (role !== undefined) { sets.push('role = ?'); params.push(role); }
  if (password !== undefined) { sets.push('password = ?'); params.push(password); }
  if (!sets.length) return findById(id);
  params.push(id);
  await pool.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
  return findById(id);
}

async function setActif(id, actif) {
  await pool.query('UPDATE users SET actif = ? WHERE id = ?', [actif ? 1 : 0, id]);
  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, findByEmail, findClients, create, update, setActif, remove };
