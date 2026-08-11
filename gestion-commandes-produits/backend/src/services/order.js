/**
 * Logique métier des commandes — exécutée en TRANSACTION SQL :
 *  1. verrouillage des produits (FOR UPDATE) et vérification du stock
 *  2. calcul des sous-totaux et du montant total côté serveur
 *  3. insertion de la commande et de ses lignes
 *  4. décrément du stock + mouvements SORTIE
 *  5. paiement initial éventuel
 * En cas d'erreur : ROLLBACK complet, aucune donnée incohérente.
 */
const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');

const TRANSITIONS = {
  EN_ATTENTE: ['CONFIRMEE', 'ANNULEE'],
  CONFIRMEE: ['EN_PREPARATION', 'ANNULEE'],
  EN_PREPARATION: ['EXPEDIEE', 'ANNULEE'],
  EXPEDIEE: ['LIVREE'],
  LIVREE: [],
  ANNULEE: [],
};

/** Génère un numéro du type CMD-2025-0009 (compteur annuel, verrouillé). */
async function nextNumero(conn, year) {
  const [[{ total }]] = await conn.query(
    'SELECT COUNT(*) AS total FROM orders WHERE YEAR(created_at) = ? FOR UPDATE',
    [year]
  );
  return `CMD-${year}-${String(total + 1).padStart(4, '0')}`;
}

async function create({ customer_id, adresse_livraison, details, paiement }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // --- Le client existe-t-il ? ---
    const [[customer]] = await conn.query('SELECT id FROM customers WHERE id = ?', [customer_id]);
    if (!customer) throw ApiError.badRequest('Client introuvable');

    // --- 1 & 2. Stock + calculs serveur (prix toujours lus en base) ---
    let montantTotal = 0;
    const lignes = [];
    for (const d of details) {
      const [[product]] = await conn.query(
        'SELECT id, nom, prix, stock, actif FROM products WHERE id = ? FOR UPDATE',
        [d.product_id]
      );
      if (!product || !product.actif) {
        throw ApiError.badRequest(`Produit #${d.product_id} indisponible`);
      }
      if (product.stock < d.quantite) {
        throw ApiError.badRequest(
          `Stock insuffisant pour « ${product.nom} » : ${product.stock} disponible(s), ${d.quantite} demandée(s)`
        );
      }
      const sousTotal = Number((product.prix * d.quantite).toFixed(2));
      montantTotal = Number((montantTotal + sousTotal).toFixed(2));
      lignes.push({ product, quantite: d.quantite, prix_unitaire: product.prix, sous_total: sousTotal });
    }

    // --- 3. Commande + lignes ---
    const numero = await nextNumero(conn, new Date().getFullYear());
    const [orderResult] = await conn.query(
      `INSERT INTO orders (customer_id, numero_commande, montant_total, statut, adresse_livraison)
       VALUES (?, ?, ?, 'EN_ATTENTE', ?)`,
      [customer_id, numero, montantTotal, adresse_livraison || null]
    );
    const orderId = orderResult.insertId;

    for (const l of lignes) {
      await conn.query(
        'INSERT INTO order_details (order_id, product_id, quantite, prix_unitaire, sous_total) VALUES (?, ?, ?, ?, ?)',
        [orderId, l.product.id, l.quantite, l.prix_unitaire, l.sous_total]
      );
      // --- 4. Décrément du stock + mouvement ---
      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [l.quantite, l.product.id]);
      await conn.query(
        'INSERT INTO product_movements (product_id, type, quantite, motif) VALUES (?, \'SORTIE\', ?, ?)',
        [l.product.id, l.quantite, `Commande ${numero}`]
      );
    }

    // --- 5. Paiement éventuel ---
    let paymentId = null;
    if (paiement && paiement.methode) {
      const montant = paiement.montant !== undefined ? Number(paiement.montant) : montantTotal;
      if (montant <= 0) throw ApiError.badRequest('Le montant du paiement doit être positif');
      if (montant > montantTotal) throw ApiError.badRequest('Le paiement dépasse le montant de la commande');
      const [r] = await conn.query(
        `INSERT INTO payments (order_id, montant, methode, statut, date_paiement)
         VALUES (?, ?, ?, 'PAYE', NOW())`,
        [orderId, montant, paiement.methode]
      );
      paymentId = r.insertId;
    }

    await conn.commit();
    return { orderId, numero, montantTotal, paymentId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Changement de statut avec transitions contrôlées.
 * L'annulation restocke les produits (mouvements ENTREE) en transaction.
 */
async function changeStatus(orderId, nouveauStatut) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[order]] = await conn.query('SELECT id, statut, numero_commande FROM orders WHERE id = ? FOR UPDATE', [orderId]);
    if (!order) throw ApiError.notFound('Commande introuvable');

    const autorise = TRANSITIONS[order.statut] || [];
    if (order.statut !== nouveauStatut && !autorise.includes(nouveauStatut)) {
      throw ApiError.badRequest(
        `Transition impossible : ${order.statut} → ${nouveauStatut}. Autorisées : ${autorise.join(', ') || 'aucune'}`
      );
    }

    if (nouveauStatut === 'ANNULEE' && order.statut !== 'ANNULEE') {
      const [lignes] = await conn.query('SELECT product_id, quantite FROM order_details WHERE order_id = ?', [orderId]);
      for (const l of lignes) {
        await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [l.quantite, l.product_id]);
        await conn.query(
          'INSERT INTO product_movements (product_id, type, quantite, motif) VALUES (?, \'ENTREE\', ?, ?)',
          [l.product_id, l.quantite, `Annulation commande ${order.numero_commande}`]
        );
      }
    }

    await conn.query('UPDATE orders SET statut = ? WHERE id = ?', [nouveauStatut, orderId]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Suppression sécurisée : uniquement EN_ATTENTE ou ANNULEE.
 * Le stock est restauré si la commande n'était pas encore annulée.
 */
async function removeOrder(orderId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[order]] = await conn.query('SELECT id, statut, numero_commande FROM orders WHERE id = ? FOR UPDATE', [orderId]);
    if (!order) throw ApiError.notFound('Commande introuvable');
    if (!['EN_ATTENTE', 'ANNULEE'].includes(order.statut)) {
      throw ApiError.badRequest(`Suppression impossible pour une commande ${order.statut}. Annulez-la d'abord.`);
    }

    if (order.statut === 'EN_ATTENTE') {
      const [lignes] = await conn.query('SELECT product_id, quantite FROM order_details WHERE order_id = ?', [orderId]);
      for (const l of lignes) {
        await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [l.quantite, l.product_id]);
        await conn.query(
          'INSERT INTO product_movements (product_id, type, quantite, motif) VALUES (?, \'ENTREE\', ?, ?)',
          [l.product_id, l.quantite, `Suppression commande ${order.numero_commande}`]
        );
      }
    }

    await conn.query('DELETE FROM orders WHERE id = ?', [orderId]); // lignes + paiements en CASCADE
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { create, changeStatus, removeOrder, TRANSITIONS };
