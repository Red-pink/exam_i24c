-- ============================================================
--  E-COMMERCE — Données de démonstration (MySQL 8+)
--  Prérequis : database.sql, tables.sql exécutés
--  Mots de passe (hashés bcrypt, coût 10) :
--    admin@ecommerce.com        → Admin123!
--    gestionnaire@ecommerce.com → Gestion123!
--    *@client.com               → Client123!
-- ============================================================

USE ecommerce_db;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE product_movements;
TRUNCATE TABLE payments;
TRUNCATE TABLE order_details;
TRUNCATE TABLE orders;
TRUNCATE TABLE customers;
TRUNCATE TABLE products;
TRUNCATE TABLE categories;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------
--  Utilisateurs
-- ------------------------------------------------------------
INSERT INTO users (id, nom, prenom, email, password, role, actif) VALUES
(1, 'Admin',      'Système',  'admin@ecommerce.com',        '$2b$10$vqCtGxqzTDVPzzVeenw3G.S2QSiwM/uw2Gg9aY5cYVlR5TRbx6HoG', 'ADMIN',        1),
(2, 'Benjelloun', 'Karim',    'gestionnaire@ecommerce.com', '$2b$10$ggNuYZY67ddHqedhyLWL9u1wTtmeOsCvPY/kp.2I57zFGOUf/q8rm', 'GESTIONNAIRE', 1),
(3, 'El Fassi',   'Amina',    'amina@client.com',           '$2b$10$456DQUNJ.JhHi/tPHEWmeOCinCndK1k3n/9OcYRClO4WPvpiOm9fS', 'CLIENT', 1),
(4, 'Alaoui',     'Youssef',  'youssef@client.com',         '$2b$10$456DQUNJ.JhHi/tPHEWmeOCinCndK1k3n/9OcYRClO4WPvpiOm9fS', 'CLIENT', 1),
(5, 'Berrada',    'Salma',    'salma@client.com',           '$2b$10$456DQUNJ.JhHi/tPHEWmeOCinCndK1k3n/9OcYRClO4WPvpiOm9fS', 'CLIENT', 1),
(6, 'Tazi',       'Mehdi',    'mehdi@client.com',           '$2b$10$456DQUNJ.JhHi/tPHEWmeOCinCndK1k3n/9OcYRClO4WPvpiOm9fS', 'CLIENT', 1),
(7, 'Idrissi',    'Khadija',  'khadija@client.com',         '$2b$10$456DQUNJ.JhHi/tPHEWmeOCinCndK1k3n/9OcYRClO4WPvpiOm9fS', 'CLIENT', 1);

-- ------------------------------------------------------------
--  Catégories
-- ------------------------------------------------------------
INSERT INTO categories (id, nom, description, actif) VALUES
(1, 'Électronique', 'Appareils et accessoires électroniques grand public.', 1),
(2, 'Informatique', 'Ordinateurs, périphériques et composants.', 1),
(3, 'Vêtements',    'Habillement homme, femme et accessoires.', 1),
(4, 'Alimentation', 'Produits alimentaires et épicerie fine.', 1),
(5, 'Mobilier',     'Meubles et aménagement de bureau.', 1);

-- ------------------------------------------------------------
--  Produits (20)
-- ------------------------------------------------------------
INSERT INTO products (id, category_id, nom, description, reference, prix, stock, seuil_stock, image, actif) VALUES
(1,  1, 'Smartphone Galaxy A54',    'Smartphone 5G 128 Go, écran 6,4" Super AMOLED.',      'ELEC-001',  899.00,  45,  10, NULL, 1),
(2,  1, 'Écouteurs Bluetooth Pro',  'Réduction de bruit active, autonomie 30 h.',          'ELEC-002',  149.00, 120,  20, NULL, 1),
(3,  1, 'Montre Connectée Fit 2',   'Suivi santé, GPS intégré, étanche 5 ATM.',            'ELEC-003',  249.00,   8,  10, NULL, 1),
(4,  1, 'Enceinte Portable Boom',   'Enceinte Bluetooth 20 W, basses profondes.',          'ELEC-004',  199.00,  60,  15, NULL, 1),
(5,  2, 'Laptop UltraBook 14',      'Intel i7, 16 Go RAM, SSD 512 Go, écran 14".',         'INFO-001', 3499.00,  25,   5, NULL, 1),
(6,  2, 'Souris Sans Fil M310',     'Souris ergonomique optique, 1000 dpi.',               'INFO-002',   79.00, 200,  30, NULL, 1),
(7,  2, 'Clavier Mécanique K87',    'Switches tactiles, rétroéclairage RGB.',              'INFO-003',  349.00,  85,  15, NULL, 1),
(8,  2, 'Écran 24" Full HD',        'Dalle IPS 75 Hz, HDMI / DisplayPort.',                'INFO-004',  649.00,  40,   8, NULL, 1),
(9,  2, 'Disque SSD 1To',           'NVMe PCIe Gen4, lecture 7000 Mo/s.',                  'INFO-005',  299.00,   0,  20, NULL, 1),
(10, 2, 'Webcam HD Pro',            '1080p 60 fps, micro double, correcteur lumière.',     'INFO-006',  189.00,  75,  12, NULL, 1),
(11, 3, 'T-Shirt Coton Bio',        'Coupe regular, coton biologique 180 g/m².',           'VET-001',    89.00, 300,  50, NULL, 1),
(12, 3, 'Jean Slim Stretch',        'Denim stretch confort, lavage stone.',                'VET-002',   249.00, 150,  25, NULL, 1),
(13, 3, 'Veste Coupe-Vent',         'Imperméable, capuche repliable.',                     'VET-003',   399.00,  60,  12, NULL, 1),
(14, 3, 'Baskets Running Air',      'Amorti air, mesh respirant.',                         'VET-004',   459.00,  90,  15, NULL, 1),
(15, 4, 'Café Arabica 250g',        'Assemblage 100% arabica, torréfaction moyenne.',      'ALI-001',    45.00, 400,  60, NULL, 1),
(16, 4, 'Chocolat Noir 70%',        'Tablette grand cru, 100 g.',                          'ALI-002',    25.00, 500,  80, NULL, 1),
(17, 4, "Huile d'Olive 1L",         'Extra vierge, première pression à froid.',            'ALI-003',    69.00, 180,  30, NULL, 1),
(18, 4, 'Thé Vert Bio x20',         'Infusettes de thé vert biologique.',                  'ALI-004',    29.00, 350,  50, NULL, 1),
(19, 5, 'Chaise Bureau Ergo',       'Support lombaire, accoudoirs réglables.',             'MOB-001',   899.00,  35,   8, NULL, 1),
(20, 5, 'Bureau Bois 120cm',        'Plateau chêne massif, piètement métal.',              'MOB-002',  1299.00,  18,   5, NULL, 1);

-- ------------------------------------------------------------
--  Clients
-- ------------------------------------------------------------
INSERT INTO customers (id, user_id, telephone, adresse, ville) VALUES
(1, 3, '0661234501', '12 rue des Fleurs, quartier Gauthier', 'Casablanca'),
(2, 4, '0661234502', '45 avenue Mohammed V, Agdal',          'Rabat'),
(3, 5, '0661234503', '8 boulevard Zerktouni, Guéliz',        'Marrakech'),
(4, 6, '0661234504', '23 rue de la Liberté, Ville Nouvelle', 'Fès'),
(5, 7, '0661234505', '67 avenue Pasteur, Centre-Ville',      'Tanger');

-- ------------------------------------------------------------
--  Commandes
-- ------------------------------------------------------------
INSERT INTO orders (id, customer_id, numero_commande, date_commande, montant_total, statut, adresse_livraison) VALUES
(1, 1, 'CMD-2025-0001', '2025-09-05 10:24:00', 1197.00, 'LIVREE',         '12 rue des Fleurs, Casablanca'),
(2, 2, 'CMD-2025-0002', '2025-09-22 15:41:00', 3657.00, 'LIVREE',         '45 avenue Mohammed V, Rabat'),
(3, 3, 'CMD-2025-0003', '2025-10-12 09:05:00',  516.00, 'EXPEDIEE',       '8 boulevard Zerktouni, Marrakech'),
(4, 1, 'CMD-2025-0004', '2025-10-28 18:32:00',  998.00, 'EN_PREPARATION', '12 rue des Fleurs, Casablanca'),
(5, 4, 'CMD-2025-0005', '2025-11-14 11:17:00',  318.00, 'CONFIRMEE',      '23 rue de la Liberté, Fès'),
(6, 5, 'CMD-2025-0006', '2025-12-03 16:49:00',  517.00, 'EN_ATTENTE',     '67 avenue Pasteur, Tanger'),
(7, 2, 'CMD-2025-0007', '2025-12-19 14:02:00',  588.00, 'ANNULEE',        '45 avenue Mohammed V, Rabat'),
(8, 3, 'CMD-2026-0001', '2026-01-09 09:56:00', 2198.00, 'LIVREE',         '8 boulevard Zerktouni, Marrakech');

-- ------------------------------------------------------------
--  Détails des commandes (sous_total = quantite x prix_unitaire)
-- ------------------------------------------------------------
INSERT INTO order_details (order_id, product_id, quantite, prix_unitaire, sous_total) VALUES
(1, 1, 1,  899.00,  899.00), (1, 2, 2,  149.00,  298.00),
(2, 5, 1, 3499.00, 3499.00), (2, 6, 2,   79.00,  158.00),
(3, 11, 3,  89.00,  267.00), (3, 12, 1, 249.00,  249.00),
(4, 7, 1,  349.00,  349.00), (4, 8, 1,  649.00,  649.00),
(5, 15, 4,  45.00,  180.00), (5, 17, 2,  69.00,  138.00),
(6, 14, 1,  459.00,  459.00), (6, 18, 2,  29.00,   58.00),
(7, 10, 1,  189.00,  189.00), (7, 13, 1, 399.00,  399.00),
(8, 20, 1, 1299.00, 1299.00), (8, 19, 1, 899.00,  899.00);

-- ------------------------------------------------------------
--  Paiements
-- ------------------------------------------------------------
INSERT INTO payments (order_id, montant, methode, statut, date_paiement) VALUES
(1, 1197.00, 'CARTE',        'PAYE', '2025-09-05 10:25:00'),
(2, 3657.00, 'CARTE',        'PAYE', '2025-09-22 15:45:00'),
(3,  516.00, 'ESPECES',      'PAYE', '2025-10-12 09:10:00'),
(4,  998.00, 'VIREMENT',     'PAYE', '2025-10-29 09:00:00'),
(5,  318.00, 'MOBILE_MONEY', 'PAYE', '2025-11-14 11:20:00'),
(6,  517.00, 'MOBILE_MONEY', 'EN_ATTENTE', NULL),
(8, 2198.00, 'ESPECES',      'PAYE', '2026-01-10 10:05:00');

-- ------------------------------------------------------------
--  Mouvements de stock (réception initiale + ventes tracées)
-- ------------------------------------------------------------
INSERT INTO product_movements (product_id, type, quantite, motif, created_at) VALUES
(1,  'ENTREE',  50, 'Stock initial', '2025-09-01 08:00:00'),
(2,  'ENTREE', 125, 'Stock initial', '2025-09-01 08:00:00'),
(3,  'ENTREE',  10, 'Stock initial', '2025-09-01 08:00:00'),
(4,  'ENTREE',  60, 'Stock initial', '2025-09-01 08:00:00'),
(5,  'ENTREE',  26, 'Stock initial', '2025-09-01 08:00:00'),
(6,  'ENTREE', 202, 'Stock initial', '2025-09-01 08:00:00'),
(7,  'ENTREE',  86, 'Stock initial', '2025-09-01 08:00:00'),
(8,  'ENTREE',  41, 'Stock initial', '2025-09-01 08:00:00'),
(9,  'ENTREE',  30, 'Stock initial', '2025-09-01 08:00:00'),
(10, 'ENTREE',  76, 'Stock initial', '2025-09-01 08:00:00'),
(11, 'ENTREE', 303, 'Stock initial', '2025-09-01 08:00:00'),
(12, 'ENTREE', 151, 'Stock initial', '2025-09-01 08:00:00'),
(13, 'ENTREE',  61, 'Stock initial', '2025-09-01 08:00:00'),
(14, 'ENTREE',  91, 'Stock initial', '2025-09-01 08:00:00'),
(15, 'ENTREE', 404, 'Stock initial', '2025-09-01 08:00:00'),
(16, 'ENTREE', 500, 'Stock initial', '2025-09-01 08:00:00'),
(17, 'ENTREE', 182, 'Stock initial', '2025-09-01 08:00:00'),
(18, 'ENTREE', 352, 'Stock initial', '2025-09-01 08:00:00'),
(19, 'ENTREE',  36, 'Stock initial', '2025-09-01 08:00:00'),
(20, 'ENTREE',  19, 'Stock initial', '2025-09-01 08:00:00'),
(1,  'SORTIE',  1, 'Commande CMD-2025-0001', '2025-09-05 10:24:00'),
(2,  'SORTIE',  2, 'Commande CMD-2025-0001', '2025-09-05 10:24:00'),
(5,  'SORTIE',  1, 'Commande CMD-2025-0002', '2025-09-22 15:41:00'),
(11, 'SORTIE',  3, 'Commande CMD-2025-0003', '2025-10-12 09:05:00'),
(15, 'SORTIE',  4, 'Commande CMD-2025-0005', '2025-11-14 11:17:00'),
(9,  'SORTIE', 30, 'Inventaire : produits défectueux', '2025-12-20 09:30:00');

SELECT 'Données de démonstration insérées (7 utilisateurs, 5 catégories, 20 produits, 8 commandes).' AS info;
