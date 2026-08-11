/**
 * Point d'entrée du serveur.
 * Charge la configuration, vérifie la connexion MySQL puis démarre l'API.
 */
const app = require('./src/app');
const env = require('./src/config/env');
const { testConnection, closePool } = require('./src/config/db');

async function start() {
  try {
    await testConnection();

    const server = app.listen(env.port, () => {
      console.log(`API démarrée sur http://localhost:${env.port}`);
      console.log(`Environnement : ${env.nodeEnv}`);
    });

    // Arrêt propre (Ctrl+C / signal d'arrêt)
    const shutdown = async () => {
      console.log('\nArrêt du serveur...');
      server.close(async () => {
        await closePool();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Impossible de démarrer le serveur :', err.message);
    process.exit(1);
  }
}

start();
