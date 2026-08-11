-- ============================================================
--  E-COMMERCE — Données de démonstration (T-SQL / SQL Server)
--  Prérequis : database.sql, tables.sql exécutés
--  Mots de passe (hashés bcrypt, coût 10) :
--    admin@ecommerce.com        → Admin123!
--    gestionnaire@ecommerce.com → Gestion123!
--    *@client.com               → Client123!
-- ============================================================

USE ecommerce_db;
GO

DELETE FROM dbo.product_movements;
DELETE FROM dbo.payments;
DELETE FROM dbo.order_details;
DELETE FROM dbo.orders;
DELETE FROM dbo.customers;
DELETE FROM dbo.products;
DELETE FROM dbo.categories;
DELETE FROM dbo.users;
GO

-- ------------------------------------------------------------
--  Utilisateurs (identités explicites pour des jointures fiables)
-- ------------------------------------------------------------
SET IDENTITY_INSERT dbo.users ON;
INSERT INTO dbo.users (id, nom, prenom, email, password, role, actif) VALUES
(1, 'Admin',      N'Système', 'admin@ecommerce.com',        '$2b$10$vqCtGxqzTDVPzzVeenw3G.S2QSiwM/uw2Gg9aY5cYVlR5TRbx6HoG', 'ADMIN',        1),
(2, 'Benjelloun', 'Karim',    'gestionnaire@ecommerce.com', '$2b$10$ggNuYZY67ddHqedhyLWL9u1wTtmeOsCvPY/kp.2I57zFGOUf/q8rm', 'GESTIONNAIRE', 1),
(3, 'El Fassi',   'Amina',    'amina@client.com',           '$2b$10$456DQUNJ.JhHi/tPHEWmeOCinCndK1k3n/9OcYRClO4WPvpiOm9fS', 'CLIENT', 1),
(4, 'Alaoui',     'Youssef',  'youssef@client.com',         '$2b$10$456DQUNJ.JhHi/tPHEWmeOCinCndK1k3n/9OcYRClO4WPvpiOm9fS', 'CLIENT', 1),
(5, 'Berrada',    'Salma',    'salma@client.com',           '$2b$10$456DQUNJ.JhHi/tPHEWmeOCinCndK1k3n/9OcYRClO4WPvpiOm9fS', 'CLIENT', 1),
(6, 'Tazi',       'Mehdi',    'mehdi@client.com',           '$2b$10$456DQUNJ.JhHi/tPHEWmeOCinCndK1k3n/9OcYRClO4WPvpiOm9fS', 'CLIENT', 1),
(7, 'Idrissi',    'Khadija',  'khadija@client.com',         '$2b$10$456DQUNJ.JhHi/tPHEWmeOCinCndK1k3n/9OcYRClO4WPvpiOm9fS', 'CLIENT', 1);
SET IDENTITY_INSERT dbo.users OFF;
GO

-- ------------------------------------------------------------
--  Catégories
-- ------------------------------------------------------------
SET IDENTITY_INSERT dbo.categories ON;
INSERT INTO dbo.categories (id, nom, description, actif) VALUES
(1, N'Électronique', N'Appareils et accessoires électroniques grand public.', 1),
(2, N'Informatique', N'Ordinateurs, périphériques et composants.', 1),
(3, N'Vêtements',    N'Habillement homme, femme et accessoires.', 1),
(4, N'Alimentation', N'Produits alimentaires et épicerie fine.', 1),
(5, N'Mobilier',     N'Meubles et aménagement de bureau.', 1);
SET IDENTITY_INSERT dbo.categories OFF;
GO

-- ------------------------------------------------------------
--  Produits (20)
-- ------------------------------------------------------------
SET IDENTITY_INSERT dbo.products ON;
INSERT INTO dbo.products (id, category_id, nom, description, reference, prix, stock, seuil_stock, image, actif) VALUES
(1,  1, N'Smartphone Galaxy A54',    N'Smartphone 5G 128 Go, écran 6,4" Super AMOLED.',  'ELEC-001',  899.00,  45,  10, NULL, 1),
(2,  1, N'Écouteurs Bluetooth Pro',  N'Réduction de bruit active, autonomie 30 h.',      'ELEC-002',  149.00, 120,  20, NULL, 1),
(3,  1, N'Montre Connectée Fit 2',   N'Suivi santé, GPS intégré, étanche 5 ATM.',        'ELEC-003',  249.00,   8,  10, NULL, 1),
(4,  1, N'Enceinte Portable Boom',   N'Enceinte Bluetooth 20 W, basses profondes.',      'ELEC-004',  199.00,  60,  15, NULL, 1),
(5,  2, N'Laptop UltraBook 14',      N'Intel i7, 16 Go RAM, SSD 512 Go, écran 14".',     'INFO-001', 3499.00,  25,   5, NULL, 1),
(6,  2, N'Souris Sans Fil M310',     N'Souris ergonomique optique, 1000 dpi.',           'INFO-002',   79.00, 200,  30, NULL, 1),
(7,  2, N'Clavier Mécanique K87',    N'Switches tactiles, rétroéclairage RGB.',          'INFO-003',  349.00,  85,  15, NULL, 1),
(8,  2, N'Écran 24" Full HD',        N'Dalle IPS 75 Hz, HDMI / DisplayPort.',            'INFO-004',  649.00,  40,   8, NULL, 1),
(9,  2, N'Disque SSD 1To',           N'NVMe PCIe Gen4, lecture 7000 Mo/s.',              'INFO-005',  299.00,   0,  20, NULL, 1),
(10, 2, N'Webcam HD Pro',            N'1080p 60 fps, micro double.',                     'INFO-006',  189.00,  75,  12, NULL, 1),
(11, 3, N'T-Shirt Coton Bio',        N'Coupe regular, coton biologique 180 g/m².',       'VET-001',    89.00, 300,  50, NULL, 1),
(12, 3, N'Jean Slim Stretch',        N'Denim stretch confort, lavage stone.',            'VET-002',   249.00, 150,  25, NULL, 1),
(13, 3, N'Veste Coupe-Vent',         N'Imperméable, capuche repliable.',                 'VET-003',   399.00,  60,  12, NULL, 1),
(14, 3, N'Baskets Running Air',      N'Amorti air, mesh respirant.',                     'VET-004',   459.00,  90,  15, NULL, 1),
(15, 4, N'Café Arabica 250g',        N'Assemblage 100% arabica, torréfaction moyenne.',  'ALI-001',    45.00, 400,  60, NULL, 1),
(16, 4, N'Chocolat Noir 70%',        N'Tablette grand cru, 100 g.',                      'ALI-002',    25.00, 500,  80, NULL, 1),
(17, 4, N'Huile d''Olive 1L',        N'Extra vierge, première pression à froid.',        'ALI-003',    69.00, 180,  30, NULL, 1),
(18, 4, N'Thé Vert Bio x20',         N'Infusettes de thé vert biologique.',              'ALI-004',    29.00, 350,  50, NULL, 1),
(19, 5, N'Chaise Bureau Ergo',       N'Support lombaire, accoudoirs réglables.',         'MOB-001',   899.00,  35,   8, NULL, 1),
(20, 5, N'Bureau Bois 120cm',        N'Plateau chêne massif, piètement métal.',          'MOB-002',  1299.00,  18,   5, NULL, 1);
SET IDENTITY_INSERT dbo.products OFF;
GO

-- ------------------------------------------------------------
--  Clients
-- ------------------------------------------------------------
SET IDENTITY_INSERT dbo.customers ON;
INSERT INTO dbo.customers (id, user_id, telephone, adresse, ville) VALUES
(1, 3, '0661234501', N'12 rue des Fleurs, quartier Gauthier', N'Casablanca'),
(2, 4, '0661234502', N'45 avenue Mohammed V, Agdal',          N'Rabat'),
(3, 5, '0661234503', N'8 boulevard Zerktouni, Guéliz',        N'Marrakech'),
(4, 6, '0661234504', N'23 rue de la Liberté, Ville Nouvelle', N'Fès'),
(5, 7, '0661234505', N'67 avenue Pasteur, Centre-Ville',      N'Tanger');
SET IDENTITY_INSERT dbo.customers OFF;
GO

-- ------------------------------------------------------------
--  Commandes
-- ------------------------------------------------------------
SET IDENTITY_INSERT dbo.orders ON;
INSERT INTO dbo.orders (id, customer_id, numero_commande, date_commande, montant_total, statut, adresse_livraison) VALUES
(1, 1, 'CMD-2025-0001', '2025-09-05T10:24:00', 1197.00, 'LIVREE',         N'12 rue des Fleurs, Casablanca'),
(2, 2, 'CMD-2025-0002', '2025-09-22T15:41:00', 3657.00, 'LIVREE',         N'45 avenue Mohammed V, Rabat'),
(3, 3, 'CMD-2025-0003', '2025-10-12T09:05:00',  516.00, 'EXPEDIEE',       N'8 boulevard Zerktouni, Marrakech'),
(4, 1, 'CMD-2025-0004', '2025-10-28T18:32:00',  998.00, 'EN_PREPARATION', N'12 rue des Fleurs, Casablanca'),
(5, 4, 'CMD-2025-0005', '2025-11-14T11:17:00',  318.00, 'CONFIRMEE',      N'23 rue de la Liberté, Fès'),
(6, 5, 'CMD-2025-0006', '2025-12-03T16:49:00',  517.00, 'EN_ATTENTE',     N'67 avenue Pasteur, Tanger'),
(7, 2, 'CMD-2025-0007', '2025-12-19T14:02:00',  588.00, 'ANNULEE',        N'45 avenue Mohammed V, Rabat'),
(8, 3, 'CMD-2026-0001', '2026-01-09T09:56:00', 2198.00, 'LIVREE',         N'8 boulevard Zerktouni, Marrakech');
SET IDENTITY_INSERT dbo.orders OFF;
GO

-- ------------------------------------------------------------
--  Détails des commandes
-- ------------------------------------------------------------
INSERT INTO dbo.order_details (order_id, product_id, quantite, prix_unitaire, sous_total) VALUES
(1, 1, 1,  899.00,  899.00), (1, 2, 2,  149.00,  298.00),
(2, 5, 1, 3499.00, 3499.00), (2, 6, 2,   79.00,  158.00),
(3, 11, 3,  89.00,  267.00), (3, 12, 1, 249.00,  249.00),
(4, 7, 1,  349.00,  349.00), (4, 8, 1,  649.00,  649.00),
(5, 15, 4,  45.00,  180.00), (5, 17, 2,  69.00,  138.00),
(6, 14, 1,  459.00,  459.00), (6, 18, 2,  29.00,   58.00),
(7, 10, 1,  189.00,  189.00), (7, 13, 1, 399.00,  399.00),
(8, 20, 1, 1299.00, 1299.00), (8, 19, 1, 899.00,  899.00);
GO

-- ------------------------------------------------------------
--  Paiements
-- ------------------------------------------------------------
INSERT INTO dbo.payments (order_id, montant, methode, statut, date_paiement) VALUES
(1, 1197.00, 'CARTE',        'PAYE', '2025-09-05T10:25:00'),
(2, 3657.00, 'CARTE',        'PAYE', '2025-09-22T15:45:00'),
(3,  516.00, 'ESPECES',      'PAYE', '2025-10-12T09:10:00'),
(4,  998.00, 'VIREMENT',     'PAYE', '2025-10-29T09:00:00'),
(5,  318.00, 'MOBILE_MONEY', 'PAYE', '2025-11-14T11:20:00'),
(6,  517.00, 'MOBILE_MONEY', 'EN_ATTENTE', NULL),
(8, 2198.00, 'ESPECES',      'PAYE', '2026-01-10T10:05:00');
GO

-- ------------------------------------------------------------
--  Mouvements de stock
-- ------------------------------------------------------------
INSERT INTO dbo.product_movements (product_id, type, quantite, motif, created_at) VALUES
(1,  'ENTREE',  50, 'Stock initial', '2025-09-01T08:00:00'),
(2,  'ENTREE', 125, 'Stock initial', '2025-09-01T08:00:00'),
(3,  'ENTREE',  10, 'Stock initial', '2025-09-01T08:00:00'),
(5,  'ENTREE',  26, 'Stock initial', '2025-09-01T08:00:00'),
(6,  'ENTREE', 202, 'Stock initial', '2025-09-01T08:00:00'),
(7,  'ENTREE',  86, 'Stock initial', '2025-09-01T08:00:00'),
(8,  'ENTREE',  41, 'Stock initial', '2025-09-01T08:00:00'),
(9,  'ENTREE',  30, 'Stock initial', '2025-09-01T08:00:00'),
(11, 'ENTREE', 303, 'Stock initial', '2025-09-01T08:00:00'),
(12, 'ENTREE', 151, 'Stock initial', '2025-09-01T08:00:00'),
(15, 'ENTREE', 404, 'Stock initial', '2025-09-01T08:00:00'),
(17, 'ENTREE', 182, 'Stock initial', '2025-09-01T08:00:00'),
(19, 'ENTREE',  36, 'Stock initial', '2025-09-01T08:00:00'),
(20, 'ENTREE',  19, 'Stock initial', '2025-09-01T08:00:00'),
(1,  'SORTIE',  1, 'Commande CMD-2025-0001', '2025-09-05T10:24:00'),
(2,  'SORTIE',  2, 'Commande CMD-2025-0001', '2025-09-05T10:24:00'),
(5,  'SORTIE',  1, 'Commande CMD-2025-0002', '2025-09-22T15:41:00'),
(11, 'SORTIE',  3, 'Commande CMD-2025-0003', '2025-10-12T09:05:00'),
(15, 'SORTIE',  4, 'Commande CMD-2025-0005', '2025-11-14T11:17:00'),
(9,  'SORTIE', 30, 'Inventaire : produits défectueux', '2025-12-20T09:30:00');
GO

PRINT 'Données de démonstration insérées (SQL Server).';
GO
