# Gestion des Commandes et Produits — Application E-commerce

Application web complète de gestion e-commerce pour un point de vente : **produits, catégories, clients, commandes, paiements, stock, utilisateurs et statistiques** — avec authentification JWT, rôles (ADMIN / GESTIONNAIRE / CLIENT), dashboard analytique et interface moderne responsive.

| Couche | Technologies |
|---|---|
| Frontend | React 18, Vite, TailwindCSS, React Router, Axios, Recharts, Lucide |
| Backend | Node.js, Express 4 (API REST), JWT, bcryptjs, express-validator |
| Base de données | MySQL 8 (drivers natifs `mysql2`) + scripts SQL Server complets |

---

## 1. Arborescence

```text
gestion-commandes-produits/
├── README.md                  ← ce fichier
├── API_DOCUMENTATION.md       ← documentation complète de l'API REST
├── .gitignore
├── database/
│   ├── mysql/                 ← database.sql, tables.sql, procedures.sql, triggers.sql, seed.sql
│   └── sqlserver/             ← équivalents T-SQL (database, tables, procedures, triggers, seed)
├── backend/                   ← API REST Express (voir backend/.env.example)
└── frontend/                  ← SPA React + Vite + Tailwind (voir frontend/.env.example)
```

---

## 2. Prérequis

- **Node.js 18+** et npm
- **MySQL 8+** (option par défaut) **ou** **SQL Server 2019+** (scripts fournis)
- Un éditeur : **VS Code** (ouvrez directement le dossier `gestion-commandes-produits/`)

---

## 3. Installation de la base de données

### 3.1 Option A — MySQL (recommandé, backend prêt à l'emploi)

**Installer MySQL :**

- Windows : installez [MySQL Installer](https://dev.mysql.com/downloads/installer/) (ou XAMPP/WAMP).
- macOS : `brew install mysql && brew services start mysql`
- Ubuntu/Debian : `sudo apt install mysql-server && sudo systemctl start mysql`
- Docker : `docker run -d --name mysql -e MYSQL_ROOT_PASSWORD=root -p 3306:3306 mysql:8`

**Importer les scripts (dans cet ordre) :**

```bash
mysql -u root -p < database/mysql/database.sql
mysql -u root -p < database/mysql/tables.sql
mysql -u root -p < database/mysql/procedures.sql
mysql -u root -p < database/mysql/triggers.sql
mysql -u root -p < database/mysql/seed.sql
```

Cela crée la base `ecommerce_db`, 8 tables (clés étrangères, index, contraintes), des procédures stockées, des triggers de sécurité et des **données de démonstration réalistes** (7 utilisateurs, 5 catégories, 20 produits, 8 commandes, paiements, mouvements de stock).

### 3.2 Option B — SQL Server

**Installer SQL Server :**

- Windows : [SQL Server Express](https://www.microsoft.com/sql-server/sql-server-downloads) + SSMS ou Azure Data Studio.
- Docker (Linux/macOS/Windows) :
  ```bash
  docker run -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=Str0ng!Passw0rd" \
    -p 1433:1433 -d --name sqlserver mcr.microsoft.com/mssql/server:2022-latest
  ```

**Importer les scripts (avec sqlcmd ou SSMS) :**

```bash
sqlcmd -S localhost -U sa -P "Str0ng!Passw0rd" -i database/sqlserver/database.sql
sqlcmd -S localhost -U sa -P "Str0ng!Passw0rd" -i database/sqlserver/tables.sql
sqlcmd -S localhost -U sa -P "Str0ng!Passw0rd" -i database/sqlserver/procedures.sql
sqlcmd -S localhost -U sa -P "Str0ng!Passw0rd" -i database/sqlserver/triggers.sql
sqlcmd -S localhost -U sa -P "Str0ng!Passw0rd" -i database/sqlserver/seed.sql
```

> **Note backend / SQL Server :** le backend est livré préconfiguré pour MySQL (`mysql2`). Pour brancher SQL Server, installez le driver `mssql` (`npm install mssql`), remplacez le pool dans `backend/src/config/db.js` par un pool `mssql` et adaptez les rares requêtes spécifiques (`DATE_FORMAT` → `FORMAT`, `LIMIT` → `OFFSET/FETCH`). Les scripts SQL fournis recréent l'intégralité du schéma et des données côté SQL Server.

---

## 4. Backend (API REST)

```bash
cd backend
npm install
cp .env.example .env      # puis éditez .env (identifiants MySQL, JWT_SECRET...)
npm run dev               # http://localhost:5000
```

Variables du fichier `backend/.env` :

| Variable | Description | Défaut |
|---|---|---|
| `PORT` | Port HTTP de l'API | `5000` |
| `DB_HOST` / `DB_PORT` | Hôte / port MySQL | `localhost` / `3306` |
| `DB_USER` / `DB_PASSWORD` | Identifiants MySQL | `root` / *(vide)* |
| `DB_NAME` | Base de données | `ecommerce_db` |
| `JWT_SECRET` | Secret de signature des tokens (à changer !) | — |
| `JWT_EXPIRES_IN` | Durée de validité des tokens | `7d` |
| `CORS_ORIGIN` | Origines autorisées (séparées par virgule) | `http://localhost:5173` |

Scripts npm backend :

```json
{
  "dev": "nodemon server.js",
  "start": "node server.js",
  "test": "node --test tests/"
}
```

---

## 5. Frontend (React + Vite)

Dans un **second terminal** :

```bash
cd frontend
npm install
cp .env.example .env      # optionnel : valeur par défaut déjà fonctionnelle
npm run dev               # http://localhost:5173
```

Le proxy Vite redirige `/api` vers `http://localhost:5000` automatiquement en développement — aucune configuration n'est nécessaire. En production, définissez `VITE_API_URL` (ex. `https://api.mondomaine.com/api`).

Scripts npm frontend :

```json
{
  "dev": "vite",
  "build": "vite build",
  "preview": "vite preview"
}
```

---

## 6. Connexion à l'application

- Frontend : **http://localhost:5173**
- Backend (API) : **http://localhost:5000** (contrôle : `GET http://localhost:5000/api/health`)

### Comptes de démonstration (mot de passe hashé bcrypt en base)

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | `admin@ecommerce.com` | `Admin123!` |
| Gestionnaire | `gestionnaire@ecommerce.com` | `Gestion123!` |
| Client | `amina@client.com` | `Client123!` |

---

## 7. Fonctionnalités

- **Authentification JWT** (login/register/me/logout), mots de passe hashés avec bcrypt, middleware de rôles.
- **Dashboard** : chiffre d'affaires, commandes, clients, produits, graphiques (ventes par mois, statuts, top produits), ruptures et stocks faibles, activité récente.
- **Produits** : CRUD complet, recherche instantanée, pagination, tri, filtres (catégorie, prix, stock), activation/désactivation, images avec visuel de remplacement.
- **Catégories** : CRUD + nombre de produits.
- **Clients** : CRUD, fiche client avec historique des commandes.
- **Commandes** : création multi-produits, contrôle du stock, sous-totaux et total calculés automatiquement, décrément du stock + mouvements, paiement optionnel — le tout dans une **transaction SQL** ; cycle de vie des statuts (EN_ATTENTE → CONFIRMEE → EN_PREPARATION → EXPEDIEE → LIVREE, ANNULEE avec restock automatique) ; **facture imprimable**.
- **Stock** : ajustements ENTRÉE/SORTIE avec motif, journal des mouvements, alertes `stock <= seuil_stock`, ruptures.
- **Paiements** : liste, création, filtres par statut, méthodes (ESPÈCES, CARTE, MOBILE MONEY, VIREMENT).
- **Rapports** : CA par période, meilleurs produits, **export CSV** (ventes, produits, commandes).
- **Utilisateurs** (admin) : création, édition, rôles, activation/désactivation — jamais de mot de passe affiché.
- **Profil & paramètres** : édition du profil, changement de mot de passe, **mode sombre**.
- **UX** : sidebar responsive, toasts, confirmations de suppression, skeletons, états vides, erreurs de validation champ par champ.

---

## 8. Exécuter les tests backend

Les tests d'intégration (`node:test` natif, aucune dépendance supplémentaire) s'exécutent contre l'API démarrée :

```bash
# Terminal 1 : API en marche (base seedée)
cd backend && npm run dev

# Terminal 2
cd backend && npm test
```

Couverture : santé de l'API, connexion admin, création/récupération d'un produit, création de commande avec **vérification de la décrémentation du stock**, changement de statut, refus de commande en rupture de stock.

---

## 9. Sécurité

- JWT ( Authorization : `Bearer <token>` ), expiration configurable
- bcrypt (coût 10) pour tous les mots de passe
- Requêtes 100 % paramétrées (`mysql2`) → protection contre les **injections SQL**
- Validation systématique des entrées (`express-validator`) côté serveur + validations côté client
- CORS restreint par variable d'environnement, secrets jamais commités (`.env.example` fourni)
- Gestion centralisée des erreurs, codes HTTP cohérents, suppression protégée par contraintes référentielles

---

## 10. Dépannage

| Problème | Solution |
|---|---|
| `ECONNREFUSED 127.0.0.1:3306` | MySQL n'est pas démarré ou mauvais port dans `.env`. |
| `Access denied for user` | Identifiants `DB_USER` / `DB_PASSWORD` incorrects dans `backend/.env`. |
| `Unknown database 'ecommerce_db'` | Importez `database/mysql/database.sql` puis les autres scripts (section 3). |
| Page blanche / erreurs réseau côté frontend | Vérifiez que le backend tourne sur le port 5000 et rechargez (proxy Vite en dev). |
| `Token invalide` | Reconnectez-vous ; la durée `JWT_EXPIRES_IN` a expiré. |
| Port déjà utilisé | Changez `PORT` (backend) ou lancez `vite --port 5174` (frontend). |
