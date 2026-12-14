-- Migration 014: Pump & Motor Catalog (Phase 1 - standalone, no changes to existing tables)

CREATE TABLE IF NOT EXISTS `catalog_models` (
  `ModelId` int NOT NULL AUTO_INCREMENT,
  `Make` varchar(100) NOT NULL,
  `Model` varchar(100) NOT NULL,
  `Kind` enum('PUMPSET','PUMP','MOTOR') NOT NULL,
  `Description` text,
  `IsSellable` tinyint(1) NOT NULL DEFAULT '0',
  `IsActive` tinyint(1) NOT NULL DEFAULT '1',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ModelId`),
  UNIQUE KEY `uq_catalog_make_model` (`Make`, `Model`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `catalog_variants` (
  `VariantId` int NOT NULL AUTO_INCREMENT,
  `ModelId` int NOT NULL,
  `VariantCode` varchar(100) NOT NULL,
  `Hp` decimal(7,2) DEFAULT NULL,
  `Kw` decimal(7,2) DEFAULT NULL,
  `Phase` enum('1-PHASE','3-PHASE') DEFAULT NULL,
  `Voltage` varchar(30) DEFAULT NULL,
  `Rpm` int DEFAULT NULL,
  `HeadM` varchar(50) DEFAULT NULL,
  `FlowLpm` varchar(50) DEFAULT NULL,
  `Stages` int DEFAULT NULL,
  `OutletSize` varchar(30) DEFAULT NULL,
  `ImpellerType` varchar(50) DEFAULT NULL,
  `InventoryPartId` int DEFAULT NULL,
  `ListPrice` decimal(10,2) DEFAULT NULL,
  `Notes` text,
  `IsActive` tinyint(1) NOT NULL DEFAULT '1',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`VariantId`),
  UNIQUE KEY `uq_variant_code` (`ModelId`, `VariantCode`),
  CONSTRAINT `fk_cv_model` FOREIGN KEY (`ModelId`) REFERENCES `catalog_models` (`ModelId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `catalog_compat` (
  `CompatId` int NOT NULL AUTO_INCREMENT,
  `PumpVariantId` int NOT NULL,
  `MotorVariantId` int NOT NULL,
  `Notes` text,
  PRIMARY KEY (`CompatId`),
  UNIQUE KEY `uq_compat_pair` (`PumpVariantId`, `MotorVariantId`),
  KEY `idx_compat_motor` (`MotorVariantId`),
  CONSTRAINT `fk_cc_pump` FOREIGN KEY (`PumpVariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE,
  CONSTRAINT `fk_cc_motor` FOREIGN KEY (`MotorVariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `catalog_part_roles` (
  `RoleId` int NOT NULL AUTO_INCREMENT,
  `RoleName` varchar(100) NOT NULL,
  `SortOrder` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`RoleId`),
  UNIQUE KEY `uq_role_name` (`RoleName`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT IGNORE INTO `catalog_part_roles` (`RoleName`, `SortOrder`) VALUES
  ('Mechanical Seal', 1), ('Bearing DE', 2), ('Bearing NDE', 3), ('Capacitor', 4),
  ('Impeller', 5), ('Diffuser', 6), ('Cable', 7);

-- Exactly one of ModelId / VariantId must be set (enforced in the API)
CREATE TABLE IF NOT EXISTS `catalog_parts` (
  `CatalogPartId` int NOT NULL AUTO_INCREMENT,
  `PartId` int NOT NULL,
  `RoleId` int DEFAULT NULL,
  `ModelId` int DEFAULT NULL,
  `VariantId` int DEFAULT NULL,
  `QtyPerUnit` decimal(10,2) NOT NULL DEFAULT '1.00',
  `Notes` text,
  PRIMARY KEY (`CatalogPartId`),
  KEY `idx_cp_part` (`PartId`),
  KEY `idx_cp_model` (`ModelId`),
  KEY `idx_cp_variant` (`VariantId`),
  CONSTRAINT `fk_cp_part` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE CASCADE,
  CONSTRAINT `fk_cp_role` FOREIGN KEY (`RoleId`) REFERENCES `catalog_part_roles` (`RoleId`),
  CONSTRAINT `fk_cp_model` FOREIGN KEY (`ModelId`) REFERENCES `catalog_models` (`ModelId`) ON DELETE CASCADE,
  CONSTRAINT `fk_cp_variant` FOREIGN KEY (`VariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- One row = one complete winding option (Standard or alternate) for a motor-capable variant
CREATE TABLE IF NOT EXISTS `catalog_windings` (
  `WindingId` int NOT NULL AUTO_INCREMENT,
  `VariantId` int NOT NULL,
  `Label` varchar(100) NOT NULL DEFAULT 'Standard',
  `IsStandard` tinyint(1) NOT NULL DEFAULT '0',
  `hp` decimal(5,2) DEFAULT NULL,
  `kw` decimal(5,2) DEFAULT NULL,
  `phase` enum('1-PHASE','3-PHASE') DEFAULT NULL,
  `slots` int DEFAULT NULL,
  `core_length` decimal(6,2) DEFAULT NULL,
  `core_dia` decimal(6,2) DEFAULT NULL,
  `connection_type` enum('STAR','DELTA','NONE') DEFAULT 'NONE',
  `swg_run` decimal(5,2) DEFAULT NULL,
  `swg_start` decimal(5,2) DEFAULT NULL,
  `swg_3phase` decimal(5,2) DEFAULT NULL,
  `wire_id_run` decimal(5,3) DEFAULT NULL,
  `wire_od_run` decimal(5,3) DEFAULT NULL,
  `wire_id_start` decimal(5,3) DEFAULT NULL,
  `wire_od_start` decimal(5,3) DEFAULT NULL,
  `wire_id_3phase` decimal(5,3) DEFAULT NULL,
  `wire_od_3phase` decimal(5,3) DEFAULT NULL,
  `turns_run` int DEFAULT NULL,
  `turns_start` int DEFAULT NULL,
  `turns_3phase` int DEFAULT NULL,
  `slot_turns_run` json DEFAULT NULL,
  `slot_turns_start` json DEFAULT NULL,
  `slot_turns_3phase` json DEFAULT NULL,
  `wires_run` json DEFAULT NULL,
  `wires_start` json DEFAULT NULL,
  `wires_3phase` json DEFAULT NULL,
  `weight` decimal(6,3) DEFAULT NULL,
  `weight_run` decimal(6,3) DEFAULT NULL,
  `weight_start` decimal(6,3) DEFAULT NULL,
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`WindingId`),
  UNIQUE KEY `uq_winding_label` (`VariantId`, `Label`),
  CONSTRAINT `fk_cw_variant` FOREIGN KEY (`VariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `catalog_documents` (
  `DocId` int NOT NULL AUTO_INCREMENT,
  `ModelId` int DEFAULT NULL,
  `VariantId` int DEFAULT NULL,
  `DocType` enum('Manual','Datasheet','ExplodedView','Other') NOT NULL DEFAULT 'Other',
  `EmbedTag` text NOT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `CreatedBy` int DEFAULT NULL,
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`DocId`),
  KEY `idx_cd_model` (`ModelId`),
  KEY `idx_cd_variant` (`VariantId`),
  CONSTRAINT `fk_cd_model` FOREIGN KEY (`ModelId`) REFERENCES `catalog_models` (`ModelId`) ON DELETE CASCADE,
  CONSTRAINT `fk_cd_variant` FOREIGN KEY (`VariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
