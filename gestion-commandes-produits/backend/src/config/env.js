/**
 * Chargement centralisé des variables d'environnement.
 * Aucun secret n'est codé en dur : tout vient du fichier .env.
 */
require('dotenv').config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ecommerce_db',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'secret_de_secours_a_changer',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};

if (env.nodeEnv === 'production' && env.jwt.secret === 'secret_de_secours_a_changer') {
  console.warn('ATTENTION : définissez JWT_SECRET dans le fichier .env en production.');
}

module.exports = env;
