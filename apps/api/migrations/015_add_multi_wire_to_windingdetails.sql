-- Migration 015: Support decimal SWG (e.g. 21.5) and multiple wires per winding (double/triple/mixed gauges) on windingdetails

ALTER TABLE `windingdetails`
  MODIFY COLUMN `swg_run` decimal(5,2) DEFAULT NULL,
  MODIFY COLUMN `swg_start` decimal(5,2) DEFAULT NULL,
  MODIFY COLUMN `swg_3phase` decimal(5,2) DEFAULT NULL,
  ADD COLUMN `wires_run` json DEFAULT NULL AFTER `slot_turns_3phase`,
  ADD COLUMN `wires_start` json DEFAULT NULL AFTER `wires_run`,
  ADD COLUMN `wires_3phase` json DEFAULT NULL AFTER `wires_start`;
