-- ============================================================
--  E-COMMERCE — Schéma des tables (SQL Server 2019+ / T-SQL)
--  Prérequis : database.sql exécuté
-- ============================================================

USE ecommerce_db;
GO

-- Suppression ordonnée si ré-exécution
IF OBJECT_ID('dbo.product_movements', 'U') IS NOT NULL DROP TABLE dbo.product_movements;
IF OBJECT_ID('dbo.payments',          'U') IS NOT NULL DROP TABLE dbo.payments;
IF OBJECT_ID('dbo.order_details',     'U') IS NOT NULL DROP TABLE dbo.order_details;
IF OBJECT_ID('dbo.orders',            'U') IS NOT NULL DROP TABLE dbo.orders;
IF OBJECT_ID('dbo.customers',         'U') IS NOT NULL DROP TABLE dbo.customers;
IF OBJECT_ID('dbo.products',          'U') IS NOT NULL DROP TABLE dbo.products;
IF OBJECT_ID('dbo.categories',        'U') IS NOT NULL DROP TABLE dbo.categories;
IF OBJECT_ID('dbo.users',             'U') IS NOT NULL DROP TABLE dbo.users;
GO

-- ------------------------------------------------------------
--  Utilisateurs
-- ------------------------------------------------------------
CREATE TABLE dbo.users (
  id          INT IDENTITY(1,1) NOT NULL,
  nom         NVARCHAR(100) NOT NULL,
  prenom      NVARCHAR(100) NOT NULL,
  email       NVARCHAR(190) NOT NULL,
  password    NVARCHAR(255) NOT NULL,
  role        NVARCHAR(20) NOT NULL
              CONSTRAINT DF_users_role DEFAULT 'CLIENT'
              CONSTRAINT CK_users_role CHECK (role IN ('ADMIN','GESTIONNAIRE','CLIENT')),
  actif       BIT NOT NULL CONSTRAINT DF_users_actif DEFAULT 1,
  created_at  DATETIME2 NOT NULL CONSTRAINT DF_users_created DEFAULT SYSUTCDATETIME(),
  updated_at  DATETIME2 NOT NULL CONSTRAINT DF_users_updated DEFAULT SYSUTCDATETIME(),
  CONSTRAINT PK_users PRIMARY KEY (id),
  CONSTRAINT UQ_users_email UNIQUE (email)
);
CREATE INDEX IX_users_role  ON dbo.users (role);
CREATE INDEX IX_users_actif ON dbo.users (actif);
GO

-- ------------------------------------------------------------
--  Catégories
-- ------------------------------------------------------------
CREATE TABLE dbo.categories (
  id          INT IDENTITY(1,1) NOT NULL,
  nom         NVARCHAR(120) NOT NULL,
  description NVARCHAR(MAX) NULL,
  actif       BIT NOT NULL CONSTRAINT DF_categories_actif DEFAULT 1,
  created_at  DATETIME2 NOT NULL CONSTRAINT DF_categories_created DEFAULT SYSUTCDATETIME(),
  updated_at  DATETIME2 NOT NULL CONSTRAINT DF_categories_updated DEFAULT SYSUTCDATETIME(),
  CONSTRAINT PK_categories PRIMARY KEY (id),
  CONSTRAINT UQ_categories_nom UNIQUE (nom)
);
CREATE INDEX IX_categories_actif ON dbo.categories (actif);
GO

-- ------------------------------------------------------------
--  Produits
-- ------------------------------------------------------------
CREATE TABLE dbo.products (
  id           INT IDENTITY(1,1) NOT NULL,
  category_id  INT NOT NULL,
  nom          NVARCHAR(180) NOT NULL,
  description  NVARCHAR(MAX) NULL,
  reference    NVARCHAR(50) NOT NULL,
  prix         DECIMAL(10,2) NOT NULL,
  stock        INT NOT NULL CONSTRAINT DF_products_stock DEFAULT 0,
  seuil_stock  INT NOT NULL CONSTRAINT DF_products_seuil DEFAULT 5,
  image        NVARCHAR(500) NULL,
  actif        BIT NOT NULL CONSTRAINT DF_products_actif DEFAULT 1,
  created_at   DATETIME2 NOT NULL CONSTRAINT DF_products_created DEFAULT SYSUTCDATETIME(),
  updated_at   DATETIME2 NOT NULL CONSTRAINT DF_products_updated DEFAULT SYSUTCDATETIME(),
  CONSTRAINT PK_products PRIMARY KEY (id),
  CONSTRAINT UQ_products_reference UNIQUE (reference),
  CONSTRAINT FK_products_category FOREIGN KEY (category_id)
    REFERENCES dbo.categories (id),
  CONSTRAINT CK_products_prix  CHECK (prix >= 0),
  CONSTRAINT CK_products_stock CHECK (stock >= 0),
  CONSTRAINT CK_products_seuil CHECK (seuil_stock >= 0)
);
CREATE INDEX IX_products_category ON dbo.products (category_id);
CREATE INDEX IX_products_prix     ON dbo.products (prix);
CREATE INDEX IX_products_stock    ON dbo.products (stock);
CREATE INDEX IX_products_actif    ON dbo.products (actif);
GO

-- ------------------------------------------------------------
--  Clients
-- ------------------------------------------------------------
CREATE TABLE dbo.customers (
  id          INT IDENTITY(1,1) NOT NULL,
  user_id     INT NULL,
  telephone   NVARCHAR(30) NULL,
  adresse     NVARCHAR(255) NULL,
  ville       NVARCHAR(120) NULL,
  created_at  DATETIME2 NOT NULL CONSTRAINT DF_customers_created DEFAULT SYSUTCDATETIME(),
  updated_at  DATETIME2 NOT NULL CONSTRAINT DF_customers_updated DEFAULT SYSUTCDATETIME(),
  CONSTRAINT PK_customers PRIMARY KEY (id),
  CONSTRAINT UQ_customers_user UNIQUE (user_id),
  CONSTRAINT FK_customers_user FOREIGN KEY (user_id)
    REFERENCES dbo.users (id) ON DELETE SET NULL
);
CREATE INDEX IX_customers_ville ON dbo.customers (ville);
GO

-- ------------------------------------------------------------
--  Commandes
-- ------------------------------------------------------------
CREATE TABLE dbo.orders (
  id                INT IDENTITY(1,1) NOT NULL,
  customer_id       INT NOT NULL,
  numero_commande   NVARCHAR(30) NOT NULL,
  date_commande     DATETIME2 NOT NULL CONSTRAINT DF_orders_date DEFAULT SYSUTCDATETIME(),
  montant_total     DECIMAL(12,2) NOT NULL CONSTRAINT DF_orders_montant DEFAULT 0,
  statut            NVARCHAR(20) NOT NULL
                    CONSTRAINT DF_orders_statut DEFAULT 'EN_ATTENTE'
                    CONSTRAINT CK_orders_statut CHECK (statut IN
                      ('EN_ATTENTE','CONFIRMEE','EN_PREPARATION','EXPEDIEE','LIVREE','ANNULEE')),
  adresse_livraison NVARCHAR(255) NULL,
  created_at        DATETIME2 NOT NULL CONSTRAINT DF_orders_created DEFAULT SYSUTCDATETIME(),
  updated_at        DATETIME2 NOT NULL CONSTRAINT DF_orders_updated DEFAULT SYSUTCDATETIME(),
  CONSTRAINT PK_orders PRIMARY KEY (id),
  CONSTRAINT UQ_orders_numero UNIQUE (numero_commande),
  CONSTRAINT FK_orders_customer FOREIGN KEY (customer_id)
    REFERENCES dbo.customers (id),
  CONSTRAINT CK_orders_montant CHECK (montant_total >= 0)
);
CREATE INDEX IX_orders_customer ON dbo.orders (customer_id);
CREATE INDEX IX_orders_statut   ON dbo.orders (statut);
CREATE INDEX IX_orders_date     ON dbo.orders (date_commande);
GO

-- ------------------------------------------------------------
--  Détails des commandes
-- ------------------------------------------------------------
CREATE TABLE dbo.order_details (
  id            INT IDENTITY(1,1) NOT NULL,
  order_id      INT NOT NULL,
  product_id    INT NOT NULL,
  quantite      INT NOT NULL,
  prix_unitaire DECIMAL(10,2) NOT NULL,
  sous_total    DECIMAL(12,2) NOT NULL,
  CONSTRAINT PK_order_details PRIMARY KEY (id),
  CONSTRAINT UQ_details_order_product UNIQUE (order_id, product_id),
  CONSTRAINT FK_details_order FOREIGN KEY (order_id)
    REFERENCES dbo.orders (id) ON DELETE CASCADE,
  CONSTRAINT FK_details_product FOREIGN KEY (product_id)
    REFERENCES dbo.products (id),
  CONSTRAINT CK_details_quantite CHECK (quantite > 0),
  CONSTRAINT CK_details_prix     CHECK (prix_unitaire >= 0)
);
CREATE INDEX IX_details_product ON dbo.order_details (product_id);
GO

-- ------------------------------------------------------------
--  Paiements
-- ------------------------------------------------------------
CREATE TABLE dbo.payments (
  id             INT IDENTITY(1,1) NOT NULL,
  order_id       INT NOT NULL,
  montant        DECIMAL(12,2) NOT NULL,
  methode        NVARCHAR(20) NOT NULL
                 CONSTRAINT CK_payments_methode CHECK (methode IN
                   ('ESPECES','CARTE','MOBILE_MONEY','VIREMENT')),
  statut         NVARCHAR(20) NOT NULL
                 CONSTRAINT DF_payments_statut DEFAULT 'EN_ATTENTE'
                 CONSTRAINT CK_payments_statut CHECK (statut IN
                   ('EN_ATTENTE','PAYE','ECHOUE','REMBOURSE')),
  date_paiement  DATETIME2 NULL,
  created_at     DATETIME2 NOT NULL CONSTRAINT DF_payments_created DEFAULT SYSUTCDATETIME(),
  updated_at     DATETIME2 NOT NULL CONSTRAINT DF_payments_updated DEFAULT SYSUTCDATETIME(),
  CONSTRAINT PK_payments PRIMARY KEY (id),
  CONSTRAINT FK_payments_order FOREIGN KEY (order_id)
    REFERENCES dbo.orders (id) ON DELETE CASCADE,
  CONSTRAINT CK_payments_montant CHECK (montant > 0)
);
CREATE INDEX IX_payments_order  ON dbo.payments (order_id);
CREATE INDEX IX_payments_statut ON dbo.payments (statut);
GO

-- ------------------------------------------------------------
--  Mouvements de stock
-- ------------------------------------------------------------
CREATE TABLE dbo.product_movements (
  id          INT IDENTITY(1,1) NOT NULL,
  product_id  INT NOT NULL,
  type        NVARCHAR(10) NOT NULL
              CONSTRAINT CK_movements_type CHECK (type IN ('ENTREE','SORTIE')),
  quantite    INT NOT NULL,
  motif       NVARCHAR(255) NULL,
  created_at  DATETIME2 NOT NULL CONSTRAINT DF_movements_created DEFAULT SYSUTCDATETIME(),
  CONSTRAINT PK_product_movements PRIMARY KEY (id),
  CONSTRAINT FK_movements_product FOREIGN KEY (product_id)
    REFERENCES dbo.products (id) ON DELETE CASCADE,
  CONSTRAINT CK_movements_quantite CHECK (quantite > 0)
);
CREATE INDEX IX_movements_product ON dbo.product_movements (product_id);
CREATE INDEX IX_movements_type    ON dbo.product_movements (type);
CREATE INDEX IX_movements_date    ON dbo.product_movements (created_at);
GO

PRINT 'Tables SQL Server créées avec clés étrangères, index et contraintes.';
GO
