/**
 * Pool de connexions MySQL (mysql2/promise).
 * Toutes les requêtes de l'application passent par ce pool :
 * requêtes 100 % paramétrées => protection contre les injections SQL.
 */
const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4_unicode_ci',
});

async function testConnection() {
  const conn = await pool.getConnection();
  await conn.ping();
  conn.release();
  console.log(`MySQL connecté : ${env.db.host}:${env.db.port}/${env.db.database}`);
}

async function closePool() {
  await pool.end();
}

module.exports = { pool, testConnection, closePool };
