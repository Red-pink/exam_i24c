/**
 * Agrégation des données du tableau de bord.
 * Transforme les lignes SQL en structures directement consommables
 * par les graphiques du frontend (séries continues, labels localisés).
 */
const dashboardModel = require('../models/dashboardModel');
const movementModel = require('../models/movementModel');

const MOIS_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** Série continue des ventes : les mois sans commande valent 0. */
async function salesSeries(months = 6) {
  const rows = await dashboardModel.getSales(months);
  const byMonth = new Map(rows.map((r) => [r.mois, r]));

  const series = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const row = byMonth.get(key);
    series.push({
      mois: key,
      label: `${MOIS_FR[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
      commandes: row ? Number(row.commandes) : 0,
      chiffre_affaires: row ? Number(row.chiffre_affaires) : 0,
    });
  }
  return series;
}

async function dashboard() {
  const [stats, ventes, top, overview, stock, activite] = await Promise.all([
    dashboardModel.getStats(),
    salesSeries(6),
    dashboardModel.getTopProducts(5),
    dashboardModel.getOrdersOverview(),
    dashboardModel.getStockOverview(),
    movementModel.recent(8),
  ]);
  return { stats, ventes, top_produits: top, commandes_par_statut: overview.parStatut, dernieres_commandes: overview.recentes, stock, activite };
}

module.exports = { salesSeries, dashboard };
