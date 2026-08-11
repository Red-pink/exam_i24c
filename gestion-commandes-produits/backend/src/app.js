/**
 * Application Express : middlewares globaux, routes API, gestion des erreurs.
 */
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorMiddleware');

const app = express();

// --- Middlewares globaux ---
app.use(cors({ origin: env.corsOrigin.split(',').map((o) => o.trim()), credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (env.nodeEnv !== 'production') app.use(morgan('dev'));

// --- Route de santé (contrôle rapide + état DB) ---
const { pool } = require('./config/db');
app.get('/api/health', async (req, res) => {
  let db = 'connectée';
  try {
    await pool.query('SELECT 1');
  } catch {
    db = 'indisponible';
  }
  res.json({ success: true, message: 'API opérationnelle', database: db, timestamp: new Date().toISOString() });
});

// --- Routes métier ---
app.use('/api', routes);

// --- 404 + gestion centralisée des erreurs ---
app.use(notFound);
app.use(errorHandler);

module.exports = app;
