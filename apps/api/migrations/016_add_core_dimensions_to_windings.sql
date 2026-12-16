-- Migration 016: Add core_length and core_dia (mm) to windingdetails and catalog_windings

-- 1. windingdetails
ALTER TABLE `windingdetails` ADD COLUMN `core_length` decimal(6,2) DEFAULT NULL AFTER `slots`;
ALTER TABLE `windingdetails` ADD COLUMN `core_dia` decimal(6,2) DEFAULT NULL AFTER `core_length`;

-- 2. catalog_windings
ALTER TABLE `catalog_windings` ADD COLUMN `core_length` decimal(6,2) DEFAULT NULL AFTER `slots`;
ALTER TABLE `catalog_windings` ADD COLUMN `core_dia` decimal(6,2) DEFAULT NULL AFTER `core_length`;
