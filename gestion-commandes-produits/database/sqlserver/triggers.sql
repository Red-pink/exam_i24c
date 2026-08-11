-- ============================================================
--  E-COMMERCE — Triggers (T-SQL / SQL Server)
--  - Mise à jour automatique de updated_at (pas de ON UPDATE
--    natif dans SQL Server)
--  - Gardes métier (stock négatif, sous-total, horodatage)
-- ============================================================

USE ecommerce_db;
GO

-- ------------------------------------------------------------
--  updated_at automatique sur les tables principales
-- ------------------------------------------------------------
CREATE OR ALTER TRIGGER dbo.trg_users_updated_at ON dbo.users
AFTER UPDATE AS
BEGIN
  SET NOCOUNT ON;
  UPDATE u SET updated_at = SYSUTCDATETIME()
  FROM dbo.users u
  JOIN inserted i ON i.id = u.id;
END
GO

CREATE OR ALTER TRIGGER dbo.trg_products_updated_at ON dbo.products
AFTER UPDATE AS
BEGIN
  SET NOCOUNT ON;
  IF TRIGGER_NESTLEVEL() > 1 RETURN;
  UPDATE p SET updated_at = SYSUTCDATETIME()
  FROM dbo.products p
  JOIN inserted i ON i.id = p.id;
END
GO

CREATE OR ALTER TRIGGER dbo.trg_orders_updated_at ON dbo.orders
AFTER UPDATE AS
BEGIN
  SET NOCOUNT ON;
  IF TRIGGER_NESTLEVEL() > 1 RETURN;
  UPDATE o SET updated_at = SYSUTCDATETIME()
  FROM dbo.orders o
  JOIN inserted i ON i.id = o.id;
END
GO

CREATE OR ALTER TRIGGER dbo.trg_categories_updated_at ON dbo.categories
AFTER UPDATE AS
BEGIN
  SET NOCOUNT ON;
  UPDATE c SET updated_at = SYSUTCDATETIME()
  FROM dbo.categories c
  JOIN inserted i ON i.id = c.id;
END
GO

CREATE OR ALTER TRIGGER dbo.trg_customers_updated_at ON dbo.customers
AFTER UPDATE AS
BEGIN
  SET NOCOUNT ON;
  UPDATE c SET updated_at = SYSUTCDATETIME()
  FROM dbo.customers c
  JOIN inserted i ON i.id = c.id;
END
GO

-- ------------------------------------------------------------
--  Garde-fou métier : jamais de stock négatif
-- ------------------------------------------------------------
CREATE OR ALTER TRIGGER dbo.trg_products_stock_guard ON dbo.products
AFTER UPDATE AS
BEGIN
  SET NOCOUNT ON;
  IF EXISTS (SELECT 1 FROM inserted WHERE stock < 0)
  BEGIN
    RAISERROR('Le stock d''un produit ne peut pas être négatif.', 16, 1);
    ROLLBACK TRANSACTION;
  END
END
GO

-- ------------------------------------------------------------
--  Sous-total automatique sur les lignes de commande
-- ------------------------------------------------------------
CREATE OR ALTER TRIGGER dbo.trg_order_details_auto_total ON dbo.order_details
AFTER INSERT AS
BEGIN
  SET NOCOUNT ON;
  UPDATE d
  SET sous_total = i.quantite * i.prix_unitaire
  FROM dbo.order_details d
  JOIN inserted i ON i.id = d.id
  WHERE i.sous_total IS NULL OR i.sous_total = 0;
END
GO

-- ------------------------------------------------------------
--  Horodatage automatique d'un paiement créé "PAYE"
-- ------------------------------------------------------------
CREATE OR ALTER TRIGGER dbo.trg_payments_date ON dbo.payments
AFTER INSERT AS
BEGIN
  SET NOCOUNT ON;
  UPDATE p
  SET date_paiement = SYSUTCDATETIME()
  FROM dbo.payments p
  JOIN inserted i ON i.id = p.id
  WHERE i.statut = 'PAYE' AND i.date_paiement IS NULL;
END
GO

PRINT 'Triggers SQL Server créés.';
GO
