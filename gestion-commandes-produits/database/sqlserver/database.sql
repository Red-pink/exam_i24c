-- ============================================================
--  E-COMMERCE — Création de la base de données (SQL Server)
--  Usage : sqlcmd -S localhost -U sa -i database.sql
-- ============================================================

IF DB_ID('ecommerce_db') IS NULL
BEGIN
  CREATE DATABASE ecommerce_db;
END
GO

USE ecommerce_db;
GO

PRINT 'Base de données ecommerce_db créée / sélectionnée.';
GO
