# Documentation API — Gestion des Commandes et Produits

Base URL : `http://localhost:5000/api`

## Conventions

- **Format** : JSON (`Content-Type: application/json`).
- **Authentification** : en-tête `Authorization: Bearer <token>` obtenu via `POST /auth/login`.
- **Réponse de succès** : `{ "success": true, "message": "...", "data": ... }`
- **Réponse de liste paginée** : `{ "success": true, "data": { "items": [...], "total": 42, "page": 1, "limit": 10, "totalPages": 5 } }`
- **Erreur** : `{ "success": false, "message": "...", "errors": [{ "champ": "email", "message": "..." }] }`

## Codes HTTP utilisés

| Code | Signification |
|---|---|
| 200 | Succès (lecture, mise à jour) |
| 201 | Ressource créée |
| 400 | Requête invalide / règle métier violée |
| 401 | Non authentifié (token absent/invalide) |
| 403 | Authentifié mais rôle insuffisant |
| 404 | Ressource introuvable |
| 409 | Conflit (doublon, contrainte FK) |
| 422 | Erreurs de validation (champ par champ) |
| 500 | Erreur serveur |

## Rôles

`CLIENT` < `GESTIONNAIRE` < `ADMIN`. Les routes « staff » acceptent `ADMIN` et `GESTIONNAIRE`. Les routes marquées **Admin** acceptent `ADMIN` uniquement.

---

## Authentification — `/auth`

### `POST /auth/login` — *public*
| | |
|---|---|
| Description | Authentifie un utilisateur et retourne un JWT. |
| Body | `{ "email": "admin@ecommerce.com", "password": "Admin123!" }` |
| Réponse 200 | `{ "success": true, "data": { "token": "...", "user": { "id", "nom", "prenom", "email", "role" } } }` |
| Erreurs | 401 identifiants invalides · 403 compte désactivé · 422 validation |

### `POST /auth/register` — *public*
| | |
|---|---|
| Description | Crée un compte `CLIENT` (et son profil client si coordonnées fournies). |
| Body | `{ "nom", "prenom", "email", "password", "telephone?", "adresse?", "ville?" }` — mot de passe ≥ 8 caractères, 1 majuscule, 1 chiffre. |
| Réponse 201 | `{ token, user }` |
| Erreurs | 409 email déjà utilisé · 422 validation |

### `GET /auth/me` — *authentifié*
Retourne l'utilisateur courant (+ profil client éventuel). Erreur 401 sans token.

### `PUT /auth/me` — *authentifié*
Met à jour `{ "nom", "prenom" }`. Réponse 200 : utilisateur à jour.

### `PUT /auth/password` — *authentifié*
Body `{ "currentPassword", "newPassword" }`. Erreurs : 400 mot de passe actuel incorrect · 422 validation.

### `POST /auth/logout` — *authentifié*
Réponse 200 (le retrait du token se fait côté client).

---

## Produits — `/products`

### `GET /products` — *authentifié*
| Paramètre query | Type | Description |
|---|---|---|
| `search` | string | Recherche sur nom, référence, description |
| `category_id` | int | Filtre par catégorie |
| `min_price` / `max_price` | nombre | Fourchette de prix |
| `stock` | `low` \| `out` \| `in` | Stock faible (`stock <= seuil`), rupture (`stock = 0`), disponible |
| `actif` | `0` \| `1` | Filtre d'activation |
| `sort` | `nom` \| `prix` \| `stock` \| `created_at` | Champ de tri |
| `order` | `asc` \| `desc` | Sens du tri |
| `page` / `limit` | int | Pagination (`limit` ≤ 100) |

### `GET /products/:id` — *authentifié*
Détail d'un produit avec sa catégorie. 404 si introuvable.

### `POST /products` — *staff*
Body : `{ "category_id", "nom", "description?", "reference", "prix", "stock", "seuil_stock"? (défaut 5), "image?", "actif"? }`. Réponse 201. Erreurs : 409 référence déjà utilisée · 422 validation.

### `PUT /products/:id` — *staff*
Même body (partiel autorisé). Réponse 200.

### `PATCH /products/:id/toggle` — *staff*
Active/désactive le produit. Réponse 200 : `{ "actif": 0|1 }`.

### `DELETE /products/:id` — *Admin*
Suppression. Si le produit est référencé par des commandes, il est automatiquement **désactivé** (réponse 200 avec message explicite) afin de préserver l'intégrité référentielle.

---

## Catégories — `/categories`

| Méthode | URL | Auth | Description |
|---|---|---|---|
| GET | `/categories` | authentifié | Liste (+ `products_count`). Option `?actif=1`. |
| GET | `/categories/:id` | authentifié | Détail. 404 si absente. |
| POST | `/categories` | staff | Créer `{ "nom", "description?", "actif?" }` → 201. |
| PUT | `/categories/:id` | staff | Modifier → 200. |
| DELETE | `/categories/:id` | Admin | Supprimer → 200 · **409 si des produits y sont rattachés**. |

---

## Clients — `/customers`

| Méthode | URL | Auth | Description |
|---|---|---|---|
| GET | `/customers` | staff | Liste paginée (`search`, `page`, `limit`), jointure utilisateur. |
| GET | `/customers/:id` | staff | Détail + statistiques (nb commandes, total dépensé). |
| POST | `/customers` | staff | Créer `{ "user_id?", "telephone", "adresse", "ville" }` → 201. |
| PUT | `/customers/:id` | staff | Modifier → 200. |
| DELETE | `/customers/:id` | Admin | Supprimer → 200 · 409 si le client a des commandes. |
| GET | `/customers/:id/orders` | staff | Commandes du client (paginées). |

---

## Commandes — `/orders`

### `GET /orders` — *staff*
Paramètres : `search` (numéro), `statut`, `customer_id`, `date_from`, `date_to`, `page`, `limit`, `sort`, `order`. Inclut client et résumé de paiement.

### `GET /orders/:id` — *staff* (ou client pour **sa** commande)
Détail complet : client, lignes (produit, quantité, prix unitaire, sous-total), paiements.

### `POST /orders` — *staff*
```json
{
  "customer_id": 3,
  "adresse_livraison": "12 rue des Fleurs, Casablanca",
  "details": [{ "product_id": 1, "quantite": 2 }],
  "paiement": { "methode": "CARTE", "montant": 1798.00 }
}
```
Traitement **transactionnel** : vérification du stock (verrous `FOR UPDATE`) → calcul des sous-totaux et du total → création de la commande et des lignes → décrément du stock → mouvements `SORTIE` → paiement optionnel. Réponse 201. Erreurs : 400 stock insuffisant (message détaillé) · 422 validation.

### `PUT /orders/:id` — *staff*
Met à jour `adresse_livraison` (commande non livrée/annulée uniquement).

### `PATCH /orders/:id/status` — *staff*
Body `{ "statut": "CONFIRMEE" }`. Transitions autorisées :
`EN_ATTENTE → CONFIRMEE|ANNULEE`, `CONFIRMEE → EN_PREPARATION|ANNULEE`, `EN_PREPARATION → EXPEDIEE|ANNULEE`, `EXPEDIEE → LIVREE`. L'annulation **restocke** les produits (mouvements `ENTREE`) en transaction.

### `DELETE /orders/:id` — *Admin*
Suppression possible uniquement si la commande est `EN_ATTENTE` ou `ANNULEE` (les lignes et paiements partent en cascade, le stock est restauré si besoin). Sinon 400.

---

## Paiements — `/payments`

| Méthode | URL | Auth | Description |
|---|---|---|---|
| GET | `/payments` | staff | Liste paginée (`statut`, `methode`, `search` sur n° commande). |
| GET | `/payments/:id` | staff | Détail. |
| POST | `/payments` | staff | Créer `{ "order_id", "montant", "methode" }` → 201. 400 si dépassement du reste à payer ou commande annulée. |
| PATCH | `/payments/:id/status` | staff | `{ "statut": "PAYE" | "ECHOUE" | "REMBOURSE" }`. Passer à `PAYE` fixe `date_paiement`. |
| DELETE | `/payments/:id` | Admin | Supprimer un paiement non encaissé. |

Statuts : `EN_ATTENTE`, `PAYE`, `ECHOUE`, `REMBOURSE`. Méthodes : `ESPECES`, `CARTE`, `MOBILE_MONEY`, `VIREMENT`.

---

## Stock — `/stock`

| Méthode | URL | Auth | Description |
|---|---|---|---|
| GET | `/stock` | staff | Produits avec état de stock (`OK`, `FAIBLE`, `RUPTURE`) + compteurs. |
| GET | `/stock/alerts` | staff | Listes `ruptures` et `faibles`. |
| GET | `/stock/movements` | staff | Journal paginé (`product_id`, `type`, recherche). |
| POST | `/stock/movements` | staff | Ajustement `{ "product_id", "type": "ENTREE"\|"SORTIE", "quantite", "motif" }` — transaction (stock + mouvement). 400 si retrait > stock disponible. |

---

## Utilisateurs — `/users` *(Admin uniquement)*

| Méthode | URL | Description |
|---|---|---|
| GET | `/users` | Liste paginée (`search`, `role`, `actif`). Jamais de mot de passe exposé. |
| GET | `/users/:id` | Détail. |
| POST | `/users` | Créer `{ "nom", "prenom", "email", "password", "role" }` → 201. |
| PUT | `/users/:id` | Modifier nom/prénom/email/rôle (+ réinitialisation optionnelle `password`). |
| PATCH | `/users/:id/toggle` | Activer/désactiver (impossible sur son propre compte). |
| DELETE | `/users/:id` | Suppression (bloquée pour soi-même ou si des données dépendantes existent → suggère la désactivation). |

---

## Dashboard — `/dashboard` *(staff)*

| Endpoint | Contenu |
|---|---|
| `GET /dashboard/stats` | `ca_total`, `commandes`, `clients`, `produits`, `ruptures`, `stocks_faibles`, `commandes_en_attente`, paiements encaissés, CA du mois + variation. |
| `GET /dashboard/sales?months=6` | CA et nombre de commandes par mois. |
| `GET /dashboard/top-products?limit=5` | Produits les plus vendus (quantités + CA). |
| `GET /dashboard/orders` | Répartition des commandes par statut + 5 dernières commandes. |
| `GET /dashboard/stock` | Ruptures, stocks faibles, derniers mouvements. |

---

## Santé

`GET /api/health` — *public* → `{ "success": true, "message": "API opérationnelle" }` (avec état de la connexion base de données).
