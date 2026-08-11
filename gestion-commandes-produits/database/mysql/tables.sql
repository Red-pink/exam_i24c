-- ============================================================
--  E-COMMERCE — Schéma des tables (MySQL 8+)
--  Prérequis : database.sql exécuté
-- ============================================================

USE ecommerce_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS product_movements;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS order_details;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------
--  Utilisateurs de l'application (auth + rôles)
-- ------------------------------------------------------------
CREATE TABLE users (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom         VARCHAR(100) NOT NULL,
  prenom      VARCHAR(100) NOT NULL,
  email       VARCHAR(190) NOT NULL,
  password    VARCHAR(255) NOT NULL,                -- hash bcrypt, jamais en clair
  role        ENUM('ADMIN','GESTIONNAIRE','CLIENT') NOT NULL DEFAULT 'CLIENT',
  actif       TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_users_email UNIQUE (email),
  INDEX idx_users_role (role),
  INDEX idx_users_actif (actif)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
--  Catégories de produits
-- ------------------------------------------------------------
CREATE TABLE categories (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom         VARCHAR(120) NOT NULL,
  description TEXT NULL,
  actif       TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_categories_nom UNIQUE (nom),
  INDEX idx_categories_actif (actif)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
--  Produits
-- ------------------------------------------------------------
CREATE TABLE products (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id  INT UNSIGNED NOT NULL,
  nom          VARCHAR(180) NOT NULL,
  description  TEXT NULL,
  reference    VARCHAR(50) NOT NULL,
  prix         DECIMAL(10,2) NOT NULL,
  stock        INT NOT NULL DEFAULT 0,
  seuil_stock  INT NOT NULL DEFAULT 5,
  image        VARCHAR(500) NULL,
  actif        TINYINT(1) NOT NULL DEFAULT 1,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_products_reference UNIQUE (reference),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id)
    REFERENCES categories (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_products_prix   CHECK (prix >= 0),
  CONSTRAINT chk_products_stock  CHECK (stock >= 0),
  CONSTRAINT chk_products_seuil  CHECK (seuil_stock >= 0),
  INDEX idx_products_category (category_id),
  INDEX idx_products_prix (prix),
  INDEX idx_products_stock (stock),
  INDEX idx_products_actif (actif)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
--  Clients (profil lié éventuellement à un compte utilisateur)
-- ------------------------------------------------------------
CREATE TABLE customers (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NULL,
  telephone   VARCHAR(30) NULL,
  adresse     VARCHAR(255) NULL,
  ville       VARCHAR(120) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_customers_user UNIQUE (user_id),
  CONSTRAINT fk_customers_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_customers_ville (ville)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
--  Commandes
-- ------------------------------------------------------------
CREATE TABLE orders (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  customer_id      INT UNSIGNED NOT NULL,
  numero_commande  VARCHAR(30) NOT NULL,
  date_commande    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  montant_total    DECIMAL(12,2) NOT NULL DEFAULT 0,
  statut           ENUM('EN_ATTENTE','CONFIRMEE','EN_PREPARATION','EXPEDIEE','LIVREE','ANNULEE')
                   NOT NULL DEFAULT 'EN_ATTENTE',
  adresse_livraison VARCHAR(255) NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_orders_numero UNIQUE (numero_commande),
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id)
    REFERENCES customers (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_orders_montant CHECK (montant_total >= 0),
  INDEX idx_orders_customer (customer_id),
  INDEX idx_orders_statut (statut),
  INDEX idx_orders_date (date_commande)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
--  Détails des commandes (lignes)
-- ------------------------------------------------------------
CREATE TABLE order_details (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id      INT UNSIGNED NOT NULL,
  product_id    INT UNSIGNED NOT NULL,
  quantite      INT NOT NULL,
  prix_unitaire DECIMAL(10,2) NOT NULL,
  sous_total    DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_details_order_product UNIQUE (order_id, product_id),
  CONSTRAINT fk_details_order FOREIGN KEY (order_id)
    REFERENCES orders (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_details_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_details_quantite CHECK (quantite > 0),
  CONSTRAINT chk_details_prix     CHECK (prix_unitaire >= 0),
  INDEX idx_details_product (product_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
--  Paiements
-- ------------------------------------------------------------
CREATE TABLE payments (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id       INT UNSIGNED NOT NULL,
  montant        DECIMAL(12,2) NOT NULL,
  methode        ENUM('ESPECES','CARTE','MOBILE_MONEY','VIREMENT') NOT NULL,
  statut         ENUM('EN_ATTENTE','PAYE','ECHOUE','REMBOURSE') NOT NULL DEFAULT 'EN_ATTENTE',
  date_paiement  DATETIME NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id)
    REFERENCES orders (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT chk_payments_montant CHECK (montant > 0),
  INDEX idx_payments_order (order_id),
  INDEX idx_payments_statut (statut)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
--  Mouvements de stock (traçabilité)
-- ------------------------------------------------------------
CREATE TABLE product_movements (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id  INT UNSIGNED NOT NULL,
  type        ENUM('ENTREE','SORTIE') NOT NULL,
  quantite    INT NOT NULL,
  motif       VARCHAR(255) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_movements_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT chk_movements_quantite CHECK (quantite > 0),
  INDEX idx_movements_product (product_id),
  INDEX idx_movements_type (type),
  INDEX idx_movements_date (created_at)
) ENGINE=InnoDB;

SELECT 'Tables créées avec leurs clés étrangères, index et contraintes.' AS info;
