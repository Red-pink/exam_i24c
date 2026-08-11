/**
 * Tests d'intégration de l'API (node:test + fetch natif, Node 18+).
 *
 * Prérequis :
 *   1. Base MySQL créée et seedée (voir ../database/mysql/*.sql)
 *   2. API démarrée :        npm run dev
 *   3. Exécution des tests : npm test
 *
 * Les identifiants sont configurables via les variables d'environnement
 * TEST_EMAIL / TEST_PASSWORD / API_URL.
 */
const { test, before } = require('node:test');
const assert = require('node:assert/strict');

const API_URL = process.env.API_URL || 'http://localhost:5000/api';
const EMAIL = process.env.TEST_EMAIL || 'admin@ecommerce.com';
const PASSWORD = process.env.TEST_PASSWORD || 'Admin123!';

let token = null;
const random = Math.floor(Math.random() * 1e6);
let createdProductId = null;
let productBeforeOrder = null;
let createdOrderId = null;

async function api(path, { method = 'GET', body, auth = true } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

before(async () => {
  const health = await api('/health', { auth: false });
  assert.equal(health.status, 200, 'L\'API doit être démarrée avant les tests');
});

test('santé : GET /health répond et la base est connectée', async () => {
  const { status, json } = await api('/health', { auth: false });
  assert.equal(status, 200);
  assert.equal(json.success, true);
  assert.equal(json.database, 'connectée');
});

test('auth : connexion administrateur retourne un token JWT', async () => {
  const { status, json } = await api('/auth/login', {
    method: 'POST', auth: false,
    body: { email: EMAIL, password: PASSWORD },
  });
  assert.equal(status, 200, JSON.stringify(json));
  assert.ok(json.data.token);
  token = json.data.token;
});

test('auth : un mauvais mot de passe est refusé (401)', async () => {
  const { status } = await api('/auth/login', {
    method: 'POST', auth: false,
    body: { email: EMAIL, password: 'MauvaisMotDePasse1!' },
  });
  assert.equal(status, 401);
});

test('auth : GET /auth/me retourne le profil courant', async () => {
  const { status, json } = await api('/auth/me');
  assert.equal(status, 200);
  assert.equal(json.data.user.email, EMAIL);
  assert.ok(!('password' in json.data.user), 'le mot de passe ne doit jamais être exposé');
});

test('produits : création avec validation (422 sur données invalides)', async () => {
  const { status, json } = await api('/products', { method: 'POST', body: { nom: '' } });
  assert.equal(status, 422);
  assert.ok(Array.isArray(json.errors));
});

test('produits : création puis récupération', async () => {
  const create = await api('/products', {
    method: 'POST',
    body: {
      category_id: 1,
      nom: `Produit de test ${random}`,
      reference: `TEST-${random}`,
      description: 'Créé par la suite de tests',
      prix: 99.9,
      stock: 25,
      seuil_stock: 5,
    },
  });
  assert.equal(create.status, 201, JSON.stringify(create.json));
  createdProductId = create.json.data.id;

  const get = await api(`/products/${createdProductId}`);
  assert.equal(get.status, 200);
  assert.equal(get.json.data.reference, `TEST-${random}`);
});

test('produits : recherche et pagination', async () => {
  const { status, json } = await api(`/products?search=TEST-${random}&page=1&limit=5&sort=prix&order=asc`);
  assert.equal(status, 200);
  assert.equal(json.data.total, 1);
  assert.equal(json.data.items[0].id, createdProductId);
});

test('commandes : création + décrémentation exacte du stock', async () => {
  const before = await api(`/products/${createdProductId}`);
  productBeforeOrder = before.json.data.stock;

  const create = await api('/orders', {
    method: 'POST',
    body: {
      customer_id: 1,
      adresse_livraison: 'Adresse de test',
      details: [{ product_id: createdProductId, quantite: 3 }],
      paiement: { methode: 'ESPECES' },
    },
  });
  assert.equal(create.status, 201, JSON.stringify(create.json));
  createdOrderId = create.json.data.id;

  // Le montant total doit être calculé côté serveur : 3 x 99.90
  assert.equal(Number(create.json.data.montant_total), 299.7);
  assert.equal(create.json.data.details[0].sous_total, '299.70');

  const after = await api(`/products/${createdProductId}`);
  assert.equal(after.json.data.stock, productBeforeOrder - 3, 'le stock doit être décrémenté');

  // Un mouvement SORTIE doit être tracé
  const moves = await api(`/stock/movements?product_id=${createdProductId}&type=SORTIE`);
  assert.ok(moves.json.data.total >= 1);
});

test('commandes : refus si stock insuffisant (400)', async () => {
  const { status, json } = await api('/orders', {
    method: 'POST',
    body: { customer_id: 1, details: [{ product_id: createdProductId, quantite: 99999 }] },
  });
  assert.equal(status, 400);
  assert.match(json.message, /Stock insuffisant/);
});

test('commandes : transition de statut encadrée', async () => {
  const confirm = await api(`/orders/${createdOrderId}/status`, {
    method: 'PATCH', body: { statut: 'CONFIRMEE' },
  });
  assert.equal(confirm.status, 200);
  assert.equal(confirm.json.data.statut, 'CONFIRMEE');

  // Transition illégale : CONFIRMEE -> LIVREE (EN_PREPARATION est requise)
  const illegal = await api(`/orders/${createdOrderId}/status`, {
    method: 'PATCH', body: { statut: 'LIVREE' },
  });
  assert.equal(illegal.status, 400);
});

test('commandes : annulation restocke les produits', async () => {
  await api(`/orders/${createdOrderId}/status`, { method: 'PATCH', body: { statut: 'ANNULEE' } });
  const after = await api(`/products/${createdProductId}`);
  assert.equal(after.json.data.stock, productBeforeOrder, 'l\'annulation doit restocker');
});

test('sécurité : un compte CLIENT ne peut pas créer de produit (403)', async () => {
  const reg = await api('/auth/register', {
    method: 'POST', auth: false,
    body: { nom: 'Test', prenom: 'Client', email: `client${random}@test.com`, password: 'Client123!' },
  });
  const clientToken = reg.json.data.token;

  const res = await fetch(`${API_URL}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${clientToken}` },
    body: JSON.stringify({ category_id: 1, nom: 'Interdit', reference: `Nope-${random}`, prix: 1, stock: 1 }),
  });
  assert.equal(res.status, 403);
});

test('dashboard : les statistiques agrégées sont cohérentes', async () => {
  const { status, json } = await api('/dashboard/stats');
  assert.equal(status, 200);
  for (const cle of ['ca_total', 'commandes', 'clients', 'produits', 'ruptures', 'stocks_faibles']) {
    assert.ok(cle in json.data, `clé manquante : ${cle}`);
  }
});
