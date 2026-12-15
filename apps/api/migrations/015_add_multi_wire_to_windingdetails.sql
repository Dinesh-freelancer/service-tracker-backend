-- Migration 015: Support decimal SWG (e.g. 21.5) and multiple wires per winding (double/triple/mixed gauges)
-- Applies to both `windingdetails` and `catalog_windings`.
-- Separate ALTER TABLE statements are used so each AFTER clause references an already-created column.

-- 1. windingdetails
ALTER TABLE `windingdetails` MODIFY COLUMN `swg_run` decimal(5,2) DEFAULT NULL;
ALTER TABLE `windingdetails` MODIFY COLUMN `swg_start` decimal(5,2) DEFAULT NULL;
ALTER TABLE `windingdetails` MODIFY COLUMN `swg_3phase` decimal(5,2) DEFAULT NULL;

ALTER TABLE `windingdetails` ADD COLUMN `wires_run` json DEFAULT NULL AFTER `slot_turns_3phase`;
ALTER TABLE `windingdetails` ADD COLUMN `wires_start` json DEFAULT NULL AFTER `wires_run`;
ALTER TABLE `windingdetails` ADD COLUMN `wires_3phase` json DEFAULT NULL AFTER `wires_start`;

-- 2. catalog_windings
ALTER TABLE `catalog_windings` MODIFY COLUMN `swg_run` decimal(5,2) DEFAULT NULL;
ALTER TABLE `catalog_windings` MODIFY COLUMN `swg_start` decimal(5,2) DEFAULT NULL;
ALTER TABLE `catalog_windings` MODIFY COLUMN `swg_3phase` decimal(5,2) DEFAULT NULL;

ALTER TABLE `catalog_windings` ADD COLUMN `wires_run` json DEFAULT NULL AFTER `slot_turns_3phase`;
ALTER TABLE `catalog_windings` ADD COLUMN `wires_start` json DEFAULT NULL AFTER `wires_run`;
ALTER TABLE `catalog_windings` ADD COLUMN `wires_3phase` json DEFAULT NULL AFTER `wires_start`;
