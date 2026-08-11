-- ============================================================
--  E-COMMERCE — Procédures stockées (T-SQL / SQL Server)
-- ============================================================

USE ecommerce_db;
GO

-- ------------------------------------------------------------
--  Enregistre un mouvement de stock avec contrôle transactionnel
-- ------------------------------------------------------------
CREATE OR ALTER PROCEDURE dbo.sp_mouvement_stock
  @product_id INT,
  @type       NVARCHAR(10),
  @quantite   INT,
  @motif      NVARCHAR(255) = NULL
AS
BEGIN
  SET NOCOUNT ON;
  BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @stock INT;
    SELECT @stock = stock
    FROM dbo.products WITH (UPDLOCK, HOLDLOCK)
    WHERE id = @product_id;

    IF @stock IS NULL
      THROW 50001, 'Produit introuvable', 1;

    IF @type = 'SORTIE' AND @stock < @quantite
      THROW 50002, 'Stock insuffisant', 1;

    UPDATE dbo.products
    SET stock = CASE WHEN @type = 'ENTREE' THEN stock + @quantite ELSE stock - @quantite END
    WHERE id = @product_id;

    INSERT INTO dbo.product_movements (product_id, type, quantite, motif)
    VALUES (@product_id, @type, @quantite, @motif);

    COMMIT TRANSACTION;
  END TRY
  BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
  END CATCH
END
GO

-- ------------------------------------------------------------
--  Change le statut d'une commande (restock si annulation)
-- ------------------------------------------------------------
CREATE OR ALTER PROCEDURE dbo.sp_changer_statut_commande
  @order_id INT,
  @statut   NVARCHAR(20)
AS
BEGIN
  SET NOCOUNT ON;
  BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @ancien NVARCHAR(20);
    SELECT @ancien = statut
    FROM dbo.orders WITH (UPDLOCK, HOLDLOCK)
    WHERE id = @order_id;

    IF @ancien IS NULL
      THROW 50003, 'Commande introuvable', 1;

    IF @statut = 'ANNULEE' AND @ancien <> 'ANNULEE'
    BEGIN
      UPDATE p
      SET p.stock = p.stock + d.quantite
      FROM dbo.products p
      JOIN dbo.order_details d ON d.product_id = p.id
      WHERE d.order_id = @order_id;

      INSERT INTO dbo.product_movements (product_id, type, quantite, motif)
      SELECT d.product_id, 'ENTREE', d.quantite,
             CONCAT('Annulation commande n° ', o.numero_commande)
      FROM dbo.order_details d
      JOIN dbo.orders o ON o.id = d.order_id
      WHERE d.order_id = @order_id;
    END

    UPDATE dbo.orders SET statut = @statut WHERE id = @order_id;

    COMMIT TRANSACTION;
  END TRY
  BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
  END CATCH
END
GO

-- ------------------------------------------------------------
--  Chiffre d'affaires et volume par mois
-- ------------------------------------------------------------
CREATE OR ALTER PROCEDURE dbo.sp_ventes_par_mois
  @mois INT = 12
AS
BEGIN
  SET NOCOUNT ON;
  SELECT FORMAT(date_commande, 'yyyy-MM') AS mois,
         COUNT(*) AS commandes,
         COALESCE(SUM(montant_total), 0) AS chiffre_affaires
  FROM dbo.orders
  WHERE statut <> 'ANNULEE'
    AND date_commande >= DATEADD(MONTH, -@mois, CAST(GETUTCDATE() AS DATE))
  GROUP BY FORMAT(date_commande, 'yyyy-MM')
  ORDER BY mois;
END
GO

-- ------------------------------------------------------------
--  Produits les plus vendus
-- ------------------------------------------------------------
CREATE OR ALTER PROCEDURE dbo.sp_top_produits
  @limite INT = 10
AS
BEGIN
  SET NOCOUNT ON;
  SELECT TOP (@limite)
         p.id, p.nom, p.reference,
         SUM(d.quantite) AS quantite_vendue,
         SUM(d.sous_total) AS chiffre_affaires
  FROM dbo.order_details d
  JOIN dbo.products p ON p.id = d.product_id
  JOIN dbo.orders o   ON o.id = d.order_id AND o.statut <> 'ANNULEE'
  GROUP BY p.id, p.nom, p.reference
  ORDER BY quantite_vendue DESC;
END
GO

PRINT 'Procédures stockées SQL Server créées.';
GO
