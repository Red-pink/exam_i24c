-- ============================================================
--  E-COMMERCE — Triggers de sécurité métier (MySQL 8+)
--  Filets de sécurité complémentaires à la logique du backend
--  et aux contraintes CHECK.
-- ============================================================

USE ecommerce_db;

DROP TRIGGER IF EXISTS trg_products_stock_guard;
DROP TRIGGER IF EXISTS trg_order_details_bi;
DROP TRIGGER IF EXISTS trg_payments_bi;

DELIMITER //

-- ------------------------------------------------------------
--  Empêche tout stock négatif, quelle que soit la requête
-- ------------------------------------------------------------
CREATE TRIGGER trg_products_stock_guard
BEFORE UPDATE ON products
FOR EACH ROW
BEGIN
  IF NEW.stock < 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Le stock d''un produit ne peut pas être négatif';
  END IF;
END//

-- ------------------------------------------------------------
--  Calcule automatiquement le sous-total d'une ligne si absent
-- ------------------------------------------------------------
CREATE TRIGGER trg_order_details_bi
BEFORE INSERT ON order_details
FOR EACH ROW
BEGIN
  IF NEW.sous_total IS NULL OR NEW.sous_total = 0 THEN
    SET NEW.sous_total = NEW.quantite * NEW.prix_unitaire;
  END IF;
END//

-- ------------------------------------------------------------
--  Horodate le paiement lorsqu'il est directement créé "PAYE"
-- ------------------------------------------------------------
CREATE TRIGGER trg_payments_bi
BEFORE INSERT ON payments
FOR EACH ROW
BEGIN
  IF NEW.statut = 'PAYE' AND NEW.date_paiement IS NULL THEN
    SET NEW.date_paiement = NOW();
  END IF;
END//

DELIMITER ;

SELECT 'Triggers créés (garde stock, sous-total automatique, horodatage paiement).' AS info;
