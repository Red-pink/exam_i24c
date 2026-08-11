-- ============================================================
--  E-COMMERCE — Procédures stockées (MySQL 8+)
--  Elles offrent une alternative "côté base" aux traitements
--  réalisés par le backend (services Node.js).
-- ============================================================

USE ecommerce_db;

DROP PROCEDURE IF EXISTS sp_mouvement_stock;
DROP PROCEDURE IF EXISTS sp_changer_statut_commande;
DROP PROCEDURE IF EXISTS sp_ventes_par_mois;
DROP PROCEDURE IF EXISTS sp_top_produits;

DELIMITER //

-- ------------------------------------------------------------
--  Enregistre un mouvement de stock et met à jour le produit
--  (refuse toute sortie qui rendrait le stock négatif)
-- ------------------------------------------------------------
CREATE PROCEDURE sp_mouvement_stock (
  IN p_product_id INT UNSIGNED,
  IN p_type       VARCHAR(10),
  IN p_quantite   INT,
  IN p_motif      VARCHAR(255)
)
BEGIN
  DECLARE v_stock INT DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT stock INTO v_stock
  FROM products
  WHERE id = p_product_id
  FOR UPDATE;

  IF v_stock IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Produit introuvable';
  END IF;

  IF p_type = 'SORTIE' AND v_stock < p_quantite THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Stock insuffisant';
  END IF;

  UPDATE products
  SET stock = IF(p_type = 'ENTREE', stock + p_quantite, stock - p_quantite)
  WHERE id = p_product_id;

  INSERT INTO product_movements (product_id, type, quantite, motif)
  VALUES (p_product_id, p_type, p_quantite, p_motif);

  COMMIT;
END//

-- ------------------------------------------------------------
--  Change le statut d'une commande. En cas d'annulation,
--  les produits sont restockés automatiquement.
-- ------------------------------------------------------------
CREATE PROCEDURE sp_changer_statut_commande (
  IN p_order_id INT UNSIGNED,
  IN p_statut   VARCHAR(20)
)
BEGIN
  DECLARE v_statut VARCHAR(20);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT statut INTO v_statut
  FROM orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF v_statut IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Commande introuvable';
  END IF;

  IF p_statut = 'ANNULEE' AND v_statut <> 'ANNULEE' THEN
    UPDATE products p
    JOIN order_details d ON d.product_id = p.id
    SET p.stock = p.stock + d.quantite
    WHERE d.order_id = p_order_id;

    INSERT INTO product_movements (product_id, type, quantite, motif)
    SELECT product_id, 'ENTREE', quantite,
           CONCAT('Annulation commande n° ', (SELECT numero_commande FROM orders WHERE id = p_order_id))
    FROM order_details
    WHERE order_id = p_order_id;
  END IF;

  UPDATE orders SET statut = p_statut WHERE id = p_order_id;

  COMMIT;
END//

-- ------------------------------------------------------------
--  Chiffre d'affaires et volume par mois (12 derniers mois)
-- ------------------------------------------------------------
CREATE PROCEDURE sp_ventes_par_mois (IN p_mois INT)
BEGIN
  SELECT DATE_FORMAT(date_commande, '%Y-%m') AS mois,
         COUNT(*) AS commandes,
         COALESCE(SUM(montant_total), 0) AS chiffre_affaires
  FROM orders
  WHERE statut <> 'ANNULEE'
    AND date_commande >= DATE_SUB(CURDATE(), INTERVAL p_mois MONTH)
  GROUP BY mois
  ORDER BY mois;
END//

-- ------------------------------------------------------------
--  Produits les plus vendus
-- ------------------------------------------------------------
CREATE PROCEDURE sp_top_produits (IN p_limite INT)
BEGIN
  SELECT p.id, p.nom, p.reference,
         SUM(d.quantite) AS quantite_vendue,
         SUM(d.sous_total) AS chiffre_affaires
  FROM order_details d
  JOIN products p ON p.id = d.product_id
  JOIN orders o   ON o.id = d.order_id AND o.statut <> 'ANNULEE'
  GROUP BY p.id, p.nom, p.reference
  ORDER BY quantite_vendue DESC
  LIMIT p_limite;
END//

DELIMITER ;

SELECT 'Procédures stockées créées (sp_mouvement_stock, sp_changer_statut_commande, sp_ventes_par_mois, sp_top_produits).' AS info;
