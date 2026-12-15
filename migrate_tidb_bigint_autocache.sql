-- =============================================================================
-- TiDB Migration: Convert INT PKs/FKs to BIGINT + Enable AUTO_ID_CACHE = 1
-- Database: servicedb (TiDB v8.5.3-serverless)
-- Generated from live schema inspection
--
-- What this script does:
--   1. Drops all 57 foreign key constraints so tables can be safely swapped.
--   2. Recreates all 46 affected tables as <table>_new with:
--        - BIGINT on all 43 AUTO_INCREMENT PKs, 45 FK columns, and 7 logical IDs
--        - AUTO_ID_CACHE = 1 on all 43 AUTO_INCREMENT tables (sequential IDs)
--        - AUTO_INCREMENT set to MAX(id) + 1
--      Copies all existing rows verbatim (preserving all IDs and timestamps),
--      and swaps <table> -> <table>_old, <table>_new -> <table>.
--   3. Re-adds all 57 foreign key constraints with exact ON DELETE / ON UPDATE.
--   4. Leaves <table>_old backup tables intact until you verify & drop them.
--
-- Unaffected tables (not modified): annexure, settings, spare_price_search
--   (spare_price_search.id is already BIGINT).
--
-- IMPORTANT: Pause writes to the application while running this migration.
-- =============================================================================

SET @OLD_FOREIGN_KEY_CHECKS = @@FOREIGN_KEY_CHECKS;
SET @OLD_SQL_MODE = @@SQL_MODE;
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = CONCAT_WS(',', @@SQL_MODE, 'NO_AUTO_VALUE_ON_ZERO');

-- =============================================================================
-- PHASE 1: Drop all foreign key constraints
-- =============================================================================

ALTER TABLE `assets` DROP FOREIGN KEY `fk_asset_customer`;
ALTER TABLE `attendance` DROP FOREIGN KEY `fk_att_worker`;
ALTER TABLE `auditdetails` DROP FOREIGN KEY `auditdetails_ibfk_1`;
ALTER TABLE `catalog_compat` DROP FOREIGN KEY `fk_cc_motor`;
ALTER TABLE `catalog_compat` DROP FOREIGN KEY `fk_cc_pump`;
ALTER TABLE `catalog_documents` DROP FOREIGN KEY `fk_cd_model`;
ALTER TABLE `catalog_documents` DROP FOREIGN KEY `fk_cd_variant`;
ALTER TABLE `catalog_parts` DROP FOREIGN KEY `fk_cp_model`;
ALTER TABLE `catalog_parts` DROP FOREIGN KEY `fk_cp_part`;
ALTER TABLE `catalog_parts` DROP FOREIGN KEY `fk_cp_role`;
ALTER TABLE `catalog_parts` DROP FOREIGN KEY `fk_cp_variant`;
ALTER TABLE `catalog_variants` DROP FOREIGN KEY `fk_cv_model`;
ALTER TABLE `catalog_windings` DROP FOREIGN KEY `fk_cw_variant`;
ALTER TABLE `customerdetails` DROP FOREIGN KEY `fk_customer_org`;
ALTER TABLE `customermobilenumbers` DROP FOREIGN KEY `fk_mobile_customer`;
ALTER TABLE `documents` DROP FOREIGN KEY `fk_doc_asset`;
ALTER TABLE `documents` DROP FOREIGN KEY `fk_doc_job`;
ALTER TABLE `documents` DROP FOREIGN KEY `fk_doc_user`;
ALTER TABLE `free_of_cost_claims` DROP FOREIGN KEY `free_of_cost_claims_ibfk_1`;
ALTER TABLE `free_of_cost_claims` DROP FOREIGN KEY `free_of_cost_claims_ibfk_2`;
ALTER TABLE `incident_log_workers` DROP FOREIGN KEY `fk_ilw_log`;
ALTER TABLE `incident_log_workers` DROP FOREIGN KEY `fk_ilw_worker`;
ALTER TABLE `incident_logs` DROP FOREIGN KEY `fk_inc_job`;
ALTER TABLE `incident_logs` DROP FOREIGN KEY `fk_inc_user`;
ALTER TABLE `inventory_batches` DROP FOREIGN KEY `fk_batch_inventory`;
ALTER TABLE `inventory_movements` DROP FOREIGN KEY `fk_mov_inventory`;
ALTER TABLE `inventory_movements` DROP FOREIGN KEY `fk_mov_location`;
ALTER TABLE `inventory_movements` DROP FOREIGN KEY `fk_mov_stock`;
ALTER TABLE `inventory_movements` DROP FOREIGN KEY `fk_mov_user`;
ALTER TABLE `inventory_stock` DROP FOREIGN KEY `fk_stock_inventory`;
ALTER TABLE `inventory_stock` DROP FOREIGN KEY `fk_stock_location`;
ALTER TABLE `inventory_tags` DROP FOREIGN KEY `fk_it_inventory`;
ALTER TABLE `inventory_tags` DROP FOREIGN KEY `fk_it_tag`;
ALTER TABLE `notifications` DROP FOREIGN KEY `notifications_ibfk_1`;
ALTER TABLE `partsused` DROP FOREIGN KEY `fk_parts_inventory`;
ALTER TABLE `partsused` DROP FOREIGN KEY `fk_parts_job`;
ALTER TABLE `partsused` DROP FOREIGN KEY `fk_parts_stock`;
ALTER TABLE `payments` DROP FOREIGN KEY `fk_payment_job`;
ALTER TABLE `purchaseitems` DROP FOREIGN KEY `fk_pi_inventory`;
ALTER TABLE `purchaseitems` DROP FOREIGN KEY `fk_pi_purchase`;
ALTER TABLE `purchases` DROP FOREIGN KEY `fk_purch_supplier`;
ALTER TABLE `purchases` DROP FOREIGN KEY `fk_purch_user`;
ALTER TABLE `quote_items` DROP FOREIGN KEY `fk_qi_quote`;
ALTER TABLE `quotes` DROP FOREIGN KEY `fk_quote_job`;
ALTER TABLE `salarypayments` DROP FOREIGN KEY `fk_salarypayment_worker`;
ALTER TABLE `servicerequest` DROP FOREIGN KEY `fk_sr_asset`;
ALTER TABLE `servicerequest` DROP FOREIGN KEY `fk_sr_customer`;
ALTER TABLE `servicerequest` DROP FOREIGN KEY `fk_sr_enquiry`;
ALTER TABLE `servicerequest_history` DROP FOREIGN KEY `fk_history_job`;
ALTER TABLE `subtasks` DROP FOREIGN KEY `fk_subtask_todo_1`;
ALTER TABLE `todos` DROP FOREIGN KEY `fk_todo_job`;
ALTER TABLE `users` DROP FOREIGN KEY `fk_user_customer`;
ALTER TABLE `users` DROP FOREIGN KEY `fk_user_worker`;
ALTER TABLE `warranty_claims` DROP FOREIGN KEY `fk_warranty_sr`;
ALTER TABLE `windingdetails` DROP FOREIGN KEY `fk_asset_id`;
ALTER TABLE `worklog` DROP FOREIGN KEY `fk_worklog_job`;
ALTER TABLE `worklog` DROP FOREIGN KEY `fk_worklog_worker`;

-- =============================================================================
-- PHASE 2: Recreate affected tables with BIGINT + AUTO_ID_CACHE=1, copy & swap
-- =============================================================================

-- Table: assets (rows: 118, max AssetId: 210002)
CREATE TABLE `assets_new` (
  `AssetId` bigint NOT NULL AUTO_INCREMENT,
  `CustomerId` bigint NOT NULL,
  `InternalTag` varchar(50) NOT NULL,
  `Brand` varchar(100) DEFAULT NULL,
  `AssetType` enum('Pumpset','Motor Only','Pump Only','Others') DEFAULT 'Pumpset',
  `PumpModel` varchar(100) DEFAULT NULL,
  `MotorModel` varchar(100) DEFAULT NULL,
  `PowerRating` decimal(10,2) DEFAULT NULL,
  `Phase` enum('1-PHASE','3-PHASE','') DEFAULT NULL,
  `SerialNumber` varchar(100) DEFAULT NULL,
  `InstallationDate` date DEFAULT NULL,
  `WarrantyExpiry` date DEFAULT NULL,
  `IsActive` tinyint(1) DEFAULT '1',
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `PumpType` varchar(100) DEFAULT NULL,
  `AssetDescription` text DEFAULT NULL,
  `PowerUnit` enum('HP','KW') DEFAULT 'HP',
  PRIMARY KEY (`AssetId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `InternalTag` (`InternalTag`),
  KEY `idx_brand_serial` (`Brand`,`SerialNumber`),
  KEY `fk_asset_customer` (`CustomerId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=210003 AUTO_ID_CACHE=1;
INSERT INTO `assets_new` (`AssetId`, `CustomerId`, `InternalTag`, `Brand`, `AssetType`, `PumpModel`, `MotorModel`, `PowerRating`, `Phase`, `SerialNumber`, `InstallationDate`, `WarrantyExpiry`, `IsActive`, `CreatedAt`, `PumpType`, `AssetDescription`, `PowerUnit`)
SELECT `AssetId`, `CustomerId`, `InternalTag`, `Brand`, `AssetType`, `PumpModel`, `MotorModel`, `PowerRating`, `Phase`, `SerialNumber`, `InstallationDate`, `WarrantyExpiry`, `IsActive`, `CreatedAt`, `PumpType`, `AssetDescription`, `PowerUnit` FROM `assets`;
RENAME TABLE `assets` TO `assets_old`, `assets_new` TO `assets`;

-- Table: attendance (rows: 480, max AttendanceId: 60006)
CREATE TABLE `attendance_new` (
  `AttendanceId` bigint NOT NULL AUTO_INCREMENT,
  `WorkerId` bigint NOT NULL,
  `AttendanceDate` date NOT NULL,
  `Status` enum('Present','Absent','Half Day','Field Work','On Leave','Week off','Holiday') NOT NULL DEFAULT 'Present',
  `CheckInTime` time DEFAULT NULL,
  `CheckOutTime` time DEFAULT NULL,
  PRIMARY KEY (`AttendanceId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_worker_date` (`WorkerId`,`AttendanceDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=60007 AUTO_ID_CACHE=1;
INSERT INTO `attendance_new` (`AttendanceId`, `WorkerId`, `AttendanceDate`, `Status`, `CheckInTime`, `CheckOutTime`)
SELECT `AttendanceId`, `WorkerId`, `AttendanceDate`, `Status`, `CheckInTime`, `CheckOutTime` FROM `attendance`;
RENAME TABLE `attendance` TO `attendance_old`, `attendance_new` TO `attendance`;

-- Table: auditdetails (rows: 660, max AuditId: 540004)
CREATE TABLE `auditdetails_new` (
  `AuditId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) DEFAULT NULL,
  `ChangedDateTime` datetime DEFAULT CURRENT_TIMESTAMP,
  `ActionType` varchar(50) DEFAULT NULL,
  `ChangedBy` varchar(100) DEFAULT NULL,
  `Details` text DEFAULT NULL,
  PRIMARY KEY (`AuditId`) /*T![clustered_index] CLUSTERED */,
  KEY `idx_audit_job` (`JobNumber`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=540005 AUTO_ID_CACHE=1;
INSERT INTO `auditdetails_new` (`AuditId`, `JobNumber`, `ChangedDateTime`, `ActionType`, `ChangedBy`, `Details`)
SELECT `AuditId`, `JobNumber`, `ChangedDateTime`, `ActionType`, `ChangedBy`, `Details` FROM `auditdetails`;
RENAME TABLE `auditdetails` TO `auditdetails_old`, `auditdetails_new` TO `auditdetails`;

-- Table: catalog_compat (rows: 98, max CompatId: 330007)
CREATE TABLE `catalog_compat_new` (
  `CompatId` bigint NOT NULL AUTO_INCREMENT,
  `PumpVariantId` bigint NOT NULL,
  `MotorVariantId` bigint NOT NULL,
  `Notes` text COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  PRIMARY KEY (`CompatId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_compat_pair` (`PumpVariantId`,`MotorVariantId`),
  KEY `idx_compat_motor` (`MotorVariantId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_INCREMENT=330008 AUTO_ID_CACHE=1;
INSERT INTO `catalog_compat_new` (`CompatId`, `PumpVariantId`, `MotorVariantId`, `Notes`)
SELECT `CompatId`, `PumpVariantId`, `MotorVariantId`, `Notes` FROM `catalog_compat`;
RENAME TABLE `catalog_compat` TO `catalog_compat_old`, `catalog_compat_new` TO `catalog_compat`;

-- Table: catalog_documents (rows: 0, max DocId: 0)
CREATE TABLE `catalog_documents_new` (
  `DocId` bigint NOT NULL AUTO_INCREMENT,
  `ModelId` bigint DEFAULT NULL,
  `VariantId` bigint DEFAULT NULL,
  `DocType` enum('Manual','Datasheet','ExplodedView','Other') COLLATE utf8mb4_0900_ai_ci NOT NULL DEFAULT 'Other',
  `EmbedTag` text COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `Description` varchar(255) COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `CreatedBy` bigint DEFAULT NULL,
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`DocId`) /*T![clustered_index] CLUSTERED */,
  KEY `idx_cd_model` (`ModelId`),
  KEY `idx_cd_variant` (`VariantId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_INCREMENT=1 AUTO_ID_CACHE=1;
INSERT INTO `catalog_documents_new` (`DocId`, `ModelId`, `VariantId`, `DocType`, `EmbedTag`, `Description`, `CreatedBy`, `CreatedAt`)
SELECT `DocId`, `ModelId`, `VariantId`, `DocType`, `EmbedTag`, `Description`, `CreatedBy`, `CreatedAt` FROM `catalog_documents`;
RENAME TABLE `catalog_documents` TO `catalog_documents_old`, `catalog_documents_new` TO `catalog_documents`;

-- Table: catalog_models (rows: 16, max ModelId: 180001)
CREATE TABLE `catalog_models_new` (
  `ModelId` bigint NOT NULL AUTO_INCREMENT,
  `Make` varchar(100) COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `Model` varchar(100) COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `Kind` enum('PUMPSET','PUMP','MOTOR') COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `Description` text COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `IsSellable` tinyint(1) NOT NULL DEFAULT '0',
  `IsActive` tinyint(1) NOT NULL DEFAULT '1',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ModelId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_catalog_make_model` (`Make`,`Model`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_INCREMENT=180002 AUTO_ID_CACHE=1;
INSERT INTO `catalog_models_new` (`ModelId`, `Make`, `Model`, `Kind`, `Description`, `IsSellable`, `IsActive`, `CreatedAt`, `UpdatedAt`)
SELECT `ModelId`, `Make`, `Model`, `Kind`, `Description`, `IsSellable`, `IsActive`, `CreatedAt`, `UpdatedAt` FROM `catalog_models`;
RENAME TABLE `catalog_models` TO `catalog_models_old`, `catalog_models_new` TO `catalog_models`;

-- Table: catalog_part_roles (rows: 7, max RoleId: 7)
CREATE TABLE `catalog_part_roles_new` (
  `RoleId` bigint NOT NULL AUTO_INCREMENT,
  `RoleName` varchar(100) COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `SortOrder` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`RoleId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_role_name` (`RoleName`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_INCREMENT=8 AUTO_ID_CACHE=1;
INSERT INTO `catalog_part_roles_new` (`RoleId`, `RoleName`, `SortOrder`)
SELECT `RoleId`, `RoleName`, `SortOrder` FROM `catalog_part_roles`;
RENAME TABLE `catalog_part_roles` TO `catalog_part_roles_old`, `catalog_part_roles_new` TO `catalog_part_roles`;

-- Table: catalog_parts (rows: 1, max CatalogPartId: 1)
CREATE TABLE `catalog_parts_new` (
  `CatalogPartId` bigint NOT NULL AUTO_INCREMENT,
  `PartId` bigint NOT NULL,
  `RoleId` bigint DEFAULT NULL,
  `ModelId` bigint DEFAULT NULL,
  `VariantId` bigint DEFAULT NULL,
  `QtyPerUnit` decimal(10,2) NOT NULL DEFAULT '1.00',
  `Notes` text COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  PRIMARY KEY (`CatalogPartId`) /*T![clustered_index] CLUSTERED */,
  KEY `idx_cp_part` (`PartId`),
  KEY `idx_cp_model` (`ModelId`),
  KEY `idx_cp_variant` (`VariantId`),
  KEY `fk_cp_role` (`RoleId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_INCREMENT=2 AUTO_ID_CACHE=1;
INSERT INTO `catalog_parts_new` (`CatalogPartId`, `PartId`, `RoleId`, `ModelId`, `VariantId`, `QtyPerUnit`, `Notes`)
SELECT `CatalogPartId`, `PartId`, `RoleId`, `ModelId`, `VariantId`, `QtyPerUnit`, `Notes` FROM `catalog_parts`;
RENAME TABLE `catalog_parts` TO `catalog_parts_old`, `catalog_parts_new` TO `catalog_parts`;

-- Table: catalog_variants (rows: 99, max VariantId: 210008)
CREATE TABLE `catalog_variants_new` (
  `VariantId` bigint NOT NULL AUTO_INCREMENT,
  `ModelId` bigint NOT NULL,
  `VariantCode` varchar(100) COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `Hp` decimal(7,2) DEFAULT NULL,
  `Kw` decimal(7,2) DEFAULT NULL,
  `Phase` enum('1-PHASE','3-PHASE') COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `Voltage` varchar(30) COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `Rpm` int DEFAULT NULL,
  `HeadM` varchar(50) COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `FlowLpm` varchar(50) COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `Stages` int DEFAULT NULL,
  `OutletSize` varchar(30) COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `ImpellerType` varchar(50) COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `InventoryPartId` bigint DEFAULT NULL,
  `ListPrice` decimal(10,2) DEFAULT NULL,
  `Notes` text COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `IsActive` tinyint(1) NOT NULL DEFAULT '1',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`VariantId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_variant_code` (`ModelId`,`VariantCode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_INCREMENT=210009 AUTO_ID_CACHE=1;
INSERT INTO `catalog_variants_new` (`VariantId`, `ModelId`, `VariantCode`, `Hp`, `Kw`, `Phase`, `Voltage`, `Rpm`, `HeadM`, `FlowLpm`, `Stages`, `OutletSize`, `ImpellerType`, `InventoryPartId`, `ListPrice`, `Notes`, `IsActive`, `CreatedAt`, `UpdatedAt`)
SELECT `VariantId`, `ModelId`, `VariantCode`, `Hp`, `Kw`, `Phase`, `Voltage`, `Rpm`, `HeadM`, `FlowLpm`, `Stages`, `OutletSize`, `ImpellerType`, `InventoryPartId`, `ListPrice`, `Notes`, `IsActive`, `CreatedAt`, `UpdatedAt` FROM `catalog_variants`;
RENAME TABLE `catalog_variants` TO `catalog_variants_old`, `catalog_variants_new` TO `catalog_variants`;

-- Table: catalog_windings (rows: 4, max WindingId: 60002)
CREATE TABLE `catalog_windings_new` (
  `WindingId` bigint NOT NULL AUTO_INCREMENT,
  `VariantId` bigint NOT NULL,
  `Label` varchar(100) COLLATE utf8mb4_0900_ai_ci NOT NULL DEFAULT 'Standard',
  `IsStandard` tinyint(1) NOT NULL DEFAULT '0',
  `hp` decimal(5,2) DEFAULT NULL,
  `kw` decimal(5,2) DEFAULT NULL,
  `phase` enum('1-PHASE','3-PHASE') COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `slots` int DEFAULT NULL,
  `core_length` decimal(6,2) DEFAULT NULL,
  `core_dia` decimal(6,2) DEFAULT NULL,
  `connection_type` enum('STAR','DELTA','NONE') COLLATE utf8mb4_0900_ai_ci DEFAULT 'NONE',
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
  `notes` text COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`WindingId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_winding_label` (`VariantId`,`Label`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_INCREMENT=60003 AUTO_ID_CACHE=1;
INSERT INTO `catalog_windings_new` (`WindingId`, `VariantId`, `Label`, `IsStandard`, `hp`, `kw`, `phase`, `slots`, `core_length`, `core_dia`, `connection_type`, `swg_run`, `swg_start`, `swg_3phase`, `wire_id_run`, `wire_od_run`, `wire_id_start`, `wire_od_start`, `wire_id_3phase`, `wire_od_3phase`, `turns_run`, `turns_start`, `turns_3phase`, `slot_turns_run`, `slot_turns_start`, `slot_turns_3phase`, `wires_run`, `wires_start`, `wires_3phase`, `weight`, `weight_run`, `weight_start`, `notes`, `created_at`, `updated_at`)
SELECT `WindingId`, `VariantId`, `Label`, `IsStandard`, `hp`, `kw`, `phase`, `slots`, `core_length`, `core_dia`, `connection_type`, `swg_run`, `swg_start`, `swg_3phase`, `wire_id_run`, `wire_od_run`, `wire_id_start`, `wire_od_start`, `wire_id_3phase`, `wire_od_3phase`, `turns_run`, `turns_start`, `turns_3phase`, `slot_turns_run`, `slot_turns_start`, `slot_turns_3phase`, `wires_run`, `wires_start`, `wires_3phase`, `weight`, `weight_run`, `weight_start`, `notes`, `created_at`, `updated_at` FROM `catalog_windings`;
RENAME TABLE `catalog_windings` TO `catalog_windings_old`, `catalog_windings_new` TO `catalog_windings`;

-- Table: customerdetails (rows: 41, max CustomerId: 120002)
CREATE TABLE `customerdetails_new` (
  `CustomerId` bigint NOT NULL AUTO_INCREMENT,
  `CustomerName` varchar(100) NOT NULL,
  `CompanyName` varchar(100) DEFAULT NULL,
  `Address` varchar(255) DEFAULT NULL,
  `City` varchar(100) DEFAULT NULL,
  `State` varchar(100) DEFAULT NULL,
  `Pincode` varchar(10) DEFAULT NULL,
  `PrimaryContact` varchar(20) DEFAULT NULL,
  `WhatsappSameAsMobile` tinyint(1) DEFAULT '0',
  `Email` varchar(255) DEFAULT NULL,
  `Designation` varchar(100) DEFAULT NULL,
  `Notes` text DEFAULT NULL,
  `OrganizationId` bigint DEFAULT NULL,
  `CustomerType` enum('Individual','OrganizationMember') DEFAULT 'Individual',
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`CustomerId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_customer_org` (`OrganizationId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=120003 AUTO_ID_CACHE=1;
INSERT INTO `customerdetails_new` (`CustomerId`, `CustomerName`, `CompanyName`, `Address`, `City`, `State`, `Pincode`, `PrimaryContact`, `WhatsappSameAsMobile`, `Email`, `Designation`, `Notes`, `OrganizationId`, `CustomerType`, `CreatedAt`, `UpdatedAt`)
SELECT `CustomerId`, `CustomerName`, `CompanyName`, `Address`, `City`, `State`, `Pincode`, `PrimaryContact`, `WhatsappSameAsMobile`, `Email`, `Designation`, `Notes`, `OrganizationId`, `CustomerType`, `CreatedAt`, `UpdatedAt` FROM `customerdetails`;
RENAME TABLE `customerdetails` TO `customerdetails_old`, `customerdetails_new` TO `customerdetails`;

-- Table: customermobilenumbers (rows: 0, max MobileId: 0)
CREATE TABLE `customermobilenumbers_new` (
  `MobileId` bigint NOT NULL AUTO_INCREMENT,
  `CustomerId` bigint NOT NULL,
  `MobileNumber` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`MobileId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_mobile_customer` (`CustomerId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=1 AUTO_ID_CACHE=1;
INSERT INTO `customermobilenumbers_new` (`MobileId`, `CustomerId`, `MobileNumber`)
SELECT `MobileId`, `CustomerId`, `MobileNumber` FROM `customermobilenumbers`;
RENAME TABLE `customermobilenumbers` TO `customermobilenumbers_old`, `customermobilenumbers_new` TO `customermobilenumbers`;

-- Table: documents (rows: 119, max DocumentId: 30002)
CREATE TABLE `documents_new` (
  `DocumentId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) DEFAULT NULL,
  `AssetId` bigint DEFAULT NULL,
  `CustomerId` bigint DEFAULT NULL,
  `DocumentType` enum('Quote','Invoice','Photo','Other') NOT NULL,
  `EmbedTag` text NOT NULL,
  `CreatedBy` bigint NOT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `IsCustomerVisible` tinyint(1) DEFAULT '1',
  `Description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`DocumentId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_doc_job` (`JobNumber`),
  KEY `fk_doc_asset` (`AssetId`),
  KEY `fk_doc_user` (`CreatedBy`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=30003 AUTO_ID_CACHE=1;
INSERT INTO `documents_new` (`DocumentId`, `JobNumber`, `AssetId`, `CustomerId`, `DocumentType`, `EmbedTag`, `CreatedBy`, `CreatedAt`, `IsCustomerVisible`, `Description`)
SELECT `DocumentId`, `JobNumber`, `AssetId`, `CustomerId`, `DocumentType`, `EmbedTag`, `CreatedBy`, `CreatedAt`, `IsCustomerVisible`, `Description` FROM `documents`;
RENAME TABLE `documents` TO `documents_old`, `documents_new` TO `documents`;

-- Table: enquiry (rows: 0, max EnquiryId: 0)
CREATE TABLE `enquiry_new` (
  `EnquiryId` bigint NOT NULL AUTO_INCREMENT,
  `EnquiryDate` date NOT NULL,
  `CustomerName` varchar(100) NOT NULL,
  `ContactNumber` varchar(20) DEFAULT NULL,
  `NatureOfQuery` varchar(255) DEFAULT NULL,
  `QueryDetails` text DEFAULT NULL,
  `NextFollowUpDate` date DEFAULT NULL,
  `FollowUpNotes` text DEFAULT NULL,
  `EnteredBy` varchar(100) DEFAULT NULL,
  `LinkedJobNumber` varchar(50) DEFAULT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `Status` varchar(50) DEFAULT 'New',
  PRIMARY KEY (`EnquiryId`) /*T![clustered_index] CLUSTERED */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=1 AUTO_ID_CACHE=1;
INSERT INTO `enquiry_new` (`EnquiryId`, `EnquiryDate`, `CustomerName`, `ContactNumber`, `NatureOfQuery`, `QueryDetails`, `NextFollowUpDate`, `FollowUpNotes`, `EnteredBy`, `LinkedJobNumber`, `CreatedAt`, `Status`)
SELECT `EnquiryId`, `EnquiryDate`, `CustomerName`, `ContactNumber`, `NatureOfQuery`, `QueryDetails`, `NextFollowUpDate`, `FollowUpNotes`, `EnteredBy`, `LinkedJobNumber`, `CreatedAt`, `Status` FROM `enquiry`;
RENAME TABLE `enquiry` TO `enquiry_old`, `enquiry_new` TO `enquiry`;

-- Table: free_of_cost_claims (rows: 45, max Id: 150003)
CREATE TABLE `free_of_cost_claims_new` (
  `Id` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) DEFAULT NULL,
  `SRNumber` text NOT NULL,
  `SRDate` text NOT NULL,
  `SRType` enum('Repair','Site Visit') DEFAULT NULL,
  `ClaimStatus` enum('Pending','On Hold','Submitted','Approved','Post Sent','False') DEFAULT NULL,
  `FOCNumber` varchar(15) DEFAULT NULL,
  `ClaimAmount` decimal(10,2) DEFAULT NULL,
  `Notes` text DEFAULT NULL,
  `AnnexNumber` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`Id`) /*T![clustered_index] CLUSTERED */,
  KEY `JobNumber` (`JobNumber`),
  KEY `AnnexNumber` (`AnnexNumber`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=150004 AUTO_ID_CACHE=1;
INSERT INTO `free_of_cost_claims_new` (`Id`, `JobNumber`, `SRNumber`, `SRDate`, `SRType`, `ClaimStatus`, `FOCNumber`, `ClaimAmount`, `Notes`, `AnnexNumber`)
SELECT `Id`, `JobNumber`, `SRNumber`, `SRDate`, `SRType`, `ClaimStatus`, `FOCNumber`, `ClaimAmount`, `Notes`, `AnnexNumber` FROM `free_of_cost_claims`;
RENAME TABLE `free_of_cost_claims` TO `free_of_cost_claims_old`, `free_of_cost_claims_new` TO `free_of_cost_claims`;

-- Table: incident_log_workers
CREATE TABLE `incident_log_workers_new` (
  `LogId` bigint NOT NULL,
  `WorkerId` bigint NOT NULL,
  PRIMARY KEY (`LogId`,`WorkerId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_ilw_worker` (`WorkerId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
INSERT INTO `incident_log_workers_new` (`LogId`, `WorkerId`)
SELECT `LogId`, `WorkerId` FROM `incident_log_workers`;
RENAME TABLE `incident_log_workers` TO `incident_log_workers_old`, `incident_log_workers_new` TO `incident_log_workers`;

-- Table: incident_logs (rows: 2, max LogId: 30002)
CREATE TABLE `incident_logs_new` (
  `LogId` bigint NOT NULL AUTO_INCREMENT,
  `LogType` varchar(100) NOT NULL DEFAULT 'General',
  `LogDate` date NOT NULL,
  `Title` varchar(255) NOT NULL,
  `Description` text DEFAULT NULL,
  `Severity` enum('Info','Minor','Major','Critical') NOT NULL DEFAULT 'Info',
  `JobNumber` varchar(50) DEFAULT NULL,
  `EmbedTag` text DEFAULT NULL,
  `CreatedBy` bigint NOT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`LogId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_inc_job` (`JobNumber`),
  KEY `fk_inc_user` (`CreatedBy`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=30003 AUTO_ID_CACHE=1;
INSERT INTO `incident_logs_new` (`LogId`, `LogType`, `LogDate`, `Title`, `Description`, `Severity`, `JobNumber`, `EmbedTag`, `CreatedBy`, `CreatedAt`, `UpdatedAt`)
SELECT `LogId`, `LogType`, `LogDate`, `Title`, `Description`, `Severity`, `JobNumber`, `EmbedTag`, `CreatedBy`, `CreatedAt`, `UpdatedAt` FROM `incident_logs`;
RENAME TABLE `incident_logs` TO `incident_logs_old`, `incident_logs_new` TO `incident_logs`;

-- Table: inventory (rows: 28, max PartId: 30)
CREATE TABLE `inventory_new` (
  `PartId` bigint NOT NULL AUTO_INCREMENT,
  `PartName` varchar(100) NOT NULL,
  `Make` varchar(100) NOT NULL DEFAULT '',
  `Size` varchar(100) NOT NULL DEFAULT '',
  `Attributes` json DEFAULT NULL,
  `Unit` varchar(10) DEFAULT 'Nos',
  `DefaultCostPrice` decimal(10,2) DEFAULT NULL,
  `DefaultSellingPrice` decimal(10,2) DEFAULT NULL,
  `Supplier` varchar(100) DEFAULT NULL,
  `QuantityInStock` decimal(10,2) DEFAULT '0.00',
  `LowStockThreshold` decimal(10,2) DEFAULT '0.00',
  `Notes` text DEFAULT NULL,
  `LastUpdated` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `HSNCode` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`PartId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_part_make_size` (`PartName`,`Make`,`Size`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=31 AUTO_ID_CACHE=1;
INSERT INTO `inventory_new` (`PartId`, `PartName`, `Make`, `Size`, `Attributes`, `Unit`, `DefaultCostPrice`, `DefaultSellingPrice`, `Supplier`, `QuantityInStock`, `LowStockThreshold`, `Notes`, `LastUpdated`, `HSNCode`)
SELECT `PartId`, `PartName`, `Make`, `Size`, `Attributes`, `Unit`, `DefaultCostPrice`, `DefaultSellingPrice`, `Supplier`, `QuantityInStock`, `LowStockThreshold`, `Notes`, `LastUpdated`, `HSNCode` FROM `inventory`;
RENAME TABLE `inventory` TO `inventory_old`, `inventory_new` TO `inventory`;

-- Table: inventory_batches (rows: 23, max BatchId: 23)
CREATE TABLE `inventory_batches_new` (
  `BatchId` bigint NOT NULL AUTO_INCREMENT,
  `PartId` bigint NOT NULL,
  `CostPrice` decimal(10,2) NOT NULL,
  `OriginalQty` decimal(10,2) NOT NULL,
  `QuantityRemaining` decimal(10,2) NOT NULL,
  `SourceType` enum('Purchase','Adjustment','Return') DEFAULT 'Adjustment',
  `SourceId` bigint DEFAULT NULL,
  `ReceivedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`BatchId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_batch_inventory` (`PartId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=24 AUTO_ID_CACHE=1;
INSERT INTO `inventory_batches_new` (`BatchId`, `PartId`, `CostPrice`, `OriginalQty`, `QuantityRemaining`, `SourceType`, `SourceId`, `ReceivedAt`)
SELECT `BatchId`, `PartId`, `CostPrice`, `OriginalQty`, `QuantityRemaining`, `SourceType`, `SourceId`, `ReceivedAt` FROM `inventory_batches`;
RENAME TABLE `inventory_batches` TO `inventory_batches_old`, `inventory_batches_new` TO `inventory_batches`;

-- Table: inventory_movements (rows: 20, max MovementId: 60003)
CREATE TABLE `inventory_movements_new` (
  `MovementId` bigint NOT NULL AUTO_INCREMENT,
  `PartId` bigint NOT NULL,
  `StockId` bigint DEFAULT NULL,
  `LocationId` bigint DEFAULT NULL,
  `PackType` varchar(50) DEFAULT NULL,
  `QuantityDelta` decimal(10,2) NOT NULL,
  `QuantityAfter` decimal(10,2) DEFAULT NULL,
  `MovementType` enum('Purchase','JobUsed','JobReturn','Adjustment','TransferOut','TransferIn') NOT NULL,
  `ReferenceType` varchar(50) DEFAULT NULL,
  `ReferenceId` varchar(100) DEFAULT NULL,
  `Notes` varchar(255) DEFAULT NULL,
  `CreatedBy` bigint DEFAULT NULL,
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`MovementId`) /*T![clustered_index] CLUSTERED */,
  KEY `idx_mov_part_date` (`PartId`,`CreatedAt`),
  KEY `idx_mov_location` (`LocationId`),
  KEY `fk_mov_stock` (`StockId`),
  KEY `fk_mov_user` (`CreatedBy`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=60004 AUTO_ID_CACHE=1;
INSERT INTO `inventory_movements_new` (`MovementId`, `PartId`, `StockId`, `LocationId`, `PackType`, `QuantityDelta`, `QuantityAfter`, `MovementType`, `ReferenceType`, `ReferenceId`, `Notes`, `CreatedBy`, `CreatedAt`)
SELECT `MovementId`, `PartId`, `StockId`, `LocationId`, `PackType`, `QuantityDelta`, `QuantityAfter`, `MovementType`, `ReferenceType`, `ReferenceId`, `Notes`, `CreatedBy`, `CreatedAt` FROM `inventory_movements`;
RENAME TABLE `inventory_movements` TO `inventory_movements_old`, `inventory_movements_new` TO `inventory_movements`;

-- Table: inventory_stock (rows: 34, max StockId: 36)
CREATE TABLE `inventory_stock_new` (
  `StockId` bigint NOT NULL AUTO_INCREMENT,
  `PartId` bigint NOT NULL,
  `LocationId` bigint NOT NULL,
  `PackType` varchar(50) NOT NULL DEFAULT 'Loose',
  `UnitsPerPack` decimal(10,2) NOT NULL DEFAULT '1.00',
  `Quantity` decimal(10,2) NOT NULL DEFAULT '0.00',
  `LastUpdated` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`StockId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_part_loc_pack` (`PartId`,`LocationId`,`PackType`,`UnitsPerPack`),
  KEY `idx_stock_location` (`LocationId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=37 AUTO_ID_CACHE=1;
INSERT INTO `inventory_stock_new` (`StockId`, `PartId`, `LocationId`, `PackType`, `UnitsPerPack`, `Quantity`, `LastUpdated`)
SELECT `StockId`, `PartId`, `LocationId`, `PackType`, `UnitsPerPack`, `Quantity`, `LastUpdated` FROM `inventory_stock`;
RENAME TABLE `inventory_stock` TO `inventory_stock_old`, `inventory_stock_new` TO `inventory_stock`;

-- Table: inventory_tags
CREATE TABLE `inventory_tags_new` (
  `PartId` bigint NOT NULL,
  `TagId` bigint NOT NULL,
  PRIMARY KEY (`PartId`,`TagId`) /*T![clustered_index] CLUSTERED */,
  KEY `idx_tag_part` (`TagId`,`PartId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
INSERT INTO `inventory_tags_new` (`PartId`, `TagId`)
SELECT `PartId`, `TagId` FROM `inventory_tags`;
RENAME TABLE `inventory_tags` TO `inventory_tags_old`, `inventory_tags_new` TO `inventory_tags`;

-- Table: leads (rows: 0, max LeadId: 0)
CREATE TABLE `leads_new` (
  `LeadId` bigint NOT NULL AUTO_INCREMENT,
  `Name` varchar(255) NOT NULL,
  `Phone` varchar(20) NOT NULL,
  `PumpType` varchar(100) DEFAULT NULL,
  `ApproxWeight` varchar(50) DEFAULT NULL,
  `Location` varchar(255) DEFAULT NULL,
  `Status` enum('New','Contacted','Converted','Closed') DEFAULT 'New',
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`LeadId`) /*T![clustered_index] CLUSTERED */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=1 AUTO_ID_CACHE=1;
INSERT INTO `leads_new` (`LeadId`, `Name`, `Phone`, `PumpType`, `ApproxWeight`, `Location`, `Status`, `CreatedAt`)
SELECT `LeadId`, `Name`, `Phone`, `PumpType`, `ApproxWeight`, `Location`, `Status`, `CreatedAt` FROM `leads`;
RENAME TABLE `leads` TO `leads_old`, `leads_new` TO `leads`;

-- Table: locations (rows: 8, max LocationId: 8)
CREATE TABLE `locations_new` (
  `LocationId` bigint NOT NULL AUTO_INCREMENT,
  `Name` varchar(100) NOT NULL,
  `LocationType` enum('Warehouse','Zone','Aisle','Rack','Shelf','Bin') NOT NULL DEFAULT 'Bin',
  `ParentLocationId` bigint NOT NULL DEFAULT '0',
  `FullPath` varchar(500) NOT NULL DEFAULT '',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`LocationId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_parent_name` (`ParentLocationId`,`Name`),
  KEY `idx_parent_location` (`ParentLocationId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=9 AUTO_ID_CACHE=1;
INSERT INTO `locations_new` (`LocationId`, `Name`, `LocationType`, `ParentLocationId`, `FullPath`, `CreatedAt`, `UpdatedAt`)
SELECT `LocationId`, `Name`, `LocationType`, `ParentLocationId`, `FullPath`, `CreatedAt`, `UpdatedAt` FROM `locations`;
RENAME TABLE `locations` TO `locations_old`, `locations_new` TO `locations`;

-- Table: notifications (rows: 380, max NotificationId: 210005)
CREATE TABLE `notifications_new` (
  `NotificationId` bigint NOT NULL AUTO_INCREMENT,
  `UserId` bigint NOT NULL,
  `Type` enum('JobUpdate','LowStock','Payment','System','JobAssignment') NOT NULL,
  `Title` varchar(255) NOT NULL,
  `Message` text DEFAULT NULL,
  `ReferenceId` varchar(50) DEFAULT NULL,
  `IsRead` tinyint(1) DEFAULT '0',
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`NotificationId`) /*T![clustered_index] CLUSTERED */,
  KEY `idx_user` (`UserId`),
  KEY `idx_isread` (`IsRead`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=210006 AUTO_ID_CACHE=1;
INSERT INTO `notifications_new` (`NotificationId`, `UserId`, `Type`, `Title`, `Message`, `ReferenceId`, `IsRead`, `CreatedAt`)
SELECT `NotificationId`, `UserId`, `Type`, `Title`, `Message`, `ReferenceId`, `IsRead`, `CreatedAt` FROM `notifications`;
RENAME TABLE `notifications` TO `notifications_old`, `notifications_new` TO `notifications`;

-- Table: organizations (rows: 23, max OrganizationId: 60002)
CREATE TABLE `organizations_new` (
  `OrganizationId` bigint NOT NULL AUTO_INCREMENT,
  `OrganizationName` varchar(255) NOT NULL,
  `Email` varchar(255) DEFAULT NULL,
  `PrimaryContact` varchar(20) DEFAULT NULL,
  `Address` text DEFAULT NULL,
  `City` varchar(100) DEFAULT NULL,
  `State` varchar(100) DEFAULT NULL,
  `ZipCode` varchar(20) DEFAULT NULL,
  `GSTNumber` varchar(50) DEFAULT NULL,
  `OrganizationType` enum('Company','Apartments','Dealers','Electricals','Other') DEFAULT 'Company',
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`OrganizationId`) /*T![clustered_index] CLUSTERED */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=60003 AUTO_ID_CACHE=1;
INSERT INTO `organizations_new` (`OrganizationId`, `OrganizationName`, `Email`, `PrimaryContact`, `Address`, `City`, `State`, `ZipCode`, `GSTNumber`, `OrganizationType`, `CreatedAt`, `UpdatedAt`)
SELECT `OrganizationId`, `OrganizationName`, `Email`, `PrimaryContact`, `Address`, `City`, `State`, `ZipCode`, `GSTNumber`, `OrganizationType`, `CreatedAt`, `UpdatedAt` FROM `organizations`;
RENAME TABLE `organizations` TO `organizations_old`, `organizations_new` TO `organizations`;

-- Table: partsused (rows: 16, max PartUsedId: 60003)
CREATE TABLE `partsused_new` (
  `PartUsedId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) NOT NULL,
  `PartId` bigint DEFAULT NULL,
  `StockId` bigint DEFAULT NULL,
  `PartName` varchar(100) NOT NULL,
  `Qty` decimal(10,2) DEFAULT '1.00',
  `CostPrice` decimal(10,2) NOT NULL,
  `SellingPrice` decimal(10,2) DEFAULT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`PartUsedId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_parts_job` (`JobNumber`),
  KEY `fk_parts_inventory` (`PartId`),
  KEY `fk_parts_stock` (`StockId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=60004 AUTO_ID_CACHE=1;
INSERT INTO `partsused_new` (`PartUsedId`, `JobNumber`, `PartId`, `StockId`, `PartName`, `Qty`, `CostPrice`, `SellingPrice`, `CreatedAt`)
SELECT `PartUsedId`, `JobNumber`, `PartId`, `StockId`, `PartName`, `Qty`, `CostPrice`, `SellingPrice`, `CreatedAt` FROM `partsused`;
RENAME TABLE `partsused` TO `partsused_old`, `partsused_new` TO `partsused`;

-- Table: payments (rows: 38, max PaymentId: 60003)
CREATE TABLE `payments_new` (
  `PaymentId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) NOT NULL,
  `Amount` decimal(10,2) NOT NULL,
  `PaymentDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `PaymentType` enum('Advance','Final','Partial','Refund','Other') NOT NULL,
  `PaymentMode` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`PaymentId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_payment_job` (`JobNumber`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=60004 AUTO_ID_CACHE=1;
INSERT INTO `payments_new` (`PaymentId`, `JobNumber`, `Amount`, `PaymentDate`, `PaymentType`, `PaymentMode`)
SELECT `PaymentId`, `JobNumber`, `Amount`, `PaymentDate`, `PaymentType`, `PaymentMode` FROM `payments`;
RENAME TABLE `payments` TO `payments_old`, `payments_new` TO `payments`;

-- Table: purchaseitems (rows: 23, max PurchaseItemId: 23)
CREATE TABLE `purchaseitems_new` (
  `PurchaseItemId` bigint NOT NULL AUTO_INCREMENT,
  `PurchaseId` bigint NOT NULL,
  `PartId` bigint NOT NULL,
  `Qty` decimal(10,2) NOT NULL DEFAULT '0.00',
  `UnitPrice` decimal(10,2) NOT NULL DEFAULT '0.00',
  `TotalPrice` decimal(10,2) GENERATED ALWAYS AS ((`Qty` * `UnitPrice`)) STORED,
  PRIMARY KEY (`PurchaseItemId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_pi_purchase` (`PurchaseId`),
  KEY `fk_pi_inventory` (`PartId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=24 AUTO_ID_CACHE=1;
INSERT INTO `purchaseitems_new` (`PurchaseItemId`, `PurchaseId`, `PartId`, `Qty`, `UnitPrice`)
SELECT `PurchaseItemId`, `PurchaseId`, `PartId`, `Qty`, `UnitPrice` FROM `purchaseitems`;
RENAME TABLE `purchaseitems` TO `purchaseitems_old`, `purchaseitems_new` TO `purchaseitems`;

-- Table: purchases (rows: 7, max PurchaseId: 7)
CREATE TABLE `purchases_new` (
  `PurchaseId` bigint NOT NULL AUTO_INCREMENT,
  `PurchaseDate` datetime NOT NULL,
  `SupplierId` bigint NOT NULL,
  `PurchasedBy` bigint NOT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `PaymentStatus` enum('Pending','Paid','Partial') DEFAULT 'Pending',
  `Notes` text DEFAULT NULL,
  PRIMARY KEY (`PurchaseId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_purch_supplier` (`SupplierId`),
  KEY `fk_purch_user` (`PurchasedBy`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=8 AUTO_ID_CACHE=1;
INSERT INTO `purchases_new` (`PurchaseId`, `PurchaseDate`, `SupplierId`, `PurchasedBy`, `CreatedAt`, `PaymentStatus`, `Notes`)
SELECT `PurchaseId`, `PurchaseDate`, `SupplierId`, `PurchasedBy`, `CreatedAt`, `PaymentStatus`, `Notes` FROM `purchases`;
RENAME TABLE `purchases` TO `purchases_old`, `purchases_new` TO `purchases`;

-- Table: quote_items (rows: 0, max QuoteItemId: 0)
CREATE TABLE `quote_items_new` (
  `QuoteItemId` bigint NOT NULL AUTO_INCREMENT,
  `QuoteId` bigint NOT NULL,
  `ItemType` enum('Part','Service','Custom') NOT NULL DEFAULT 'Part',
  `ReferenceId` bigint DEFAULT NULL,
  `Description` varchar(255) NOT NULL,
  `HSNSAC` varchar(20) DEFAULT NULL,
  `Qty` decimal(10,2) NOT NULL DEFAULT '1.00',
  `UnitPrice` decimal(10,2) NOT NULL DEFAULT '0.00',
  `Amount` decimal(10,2) GENERATED ALWAYS AS ((`Qty` * `UnitPrice`)) STORED,
  PRIMARY KEY (`QuoteItemId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_qi_quote` (`QuoteId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=1 AUTO_ID_CACHE=1;
INSERT INTO `quote_items_new` (`QuoteItemId`, `QuoteId`, `ItemType`, `ReferenceId`, `Description`, `HSNSAC`, `Qty`, `UnitPrice`)
SELECT `QuoteItemId`, `QuoteId`, `ItemType`, `ReferenceId`, `Description`, `HSNSAC`, `Qty`, `UnitPrice` FROM `quote_items`;
RENAME TABLE `quote_items` TO `quote_items_old`, `quote_items_new` TO `quote_items`;

-- Table: quotes (rows: 0, max QuoteId: 0)
CREATE TABLE `quotes_new` (
  `QuoteId` bigint NOT NULL AUTO_INCREMENT,
  `QuoteNumber` varchar(50) NOT NULL,
  `JobNumber` varchar(50) NOT NULL,
  `Revision` int NOT NULL DEFAULT '1',
  `Status` enum('Draft','Sent','Approved','Rejected','Revised') NOT NULL DEFAULT 'Draft',
  `Subtotal` decimal(10,2) NOT NULL DEFAULT '0.00',
  `Discount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `DismantlingCharge` decimal(10,2) NOT NULL DEFAULT '0.00',
  `TaxRate` decimal(5,2) NOT NULL DEFAULT '18.00',
  `TaxAmount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `GrandTotal` decimal(10,2) NOT NULL DEFAULT '0.00',
  `ValidityDays` int NOT NULL DEFAULT '15',
  `TermsAndConditions` text DEFAULT NULL,
  `CreatedBy` bigint DEFAULT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`QuoteId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uk_quote_number_rev` (`QuoteNumber`,`Revision`),
  KEY `fk_quote_job` (`JobNumber`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=1 AUTO_ID_CACHE=1;
INSERT INTO `quotes_new` (`QuoteId`, `QuoteNumber`, `JobNumber`, `Revision`, `Status`, `Subtotal`, `Discount`, `DismantlingCharge`, `TaxRate`, `TaxAmount`, `GrandTotal`, `ValidityDays`, `TermsAndConditions`, `CreatedBy`, `CreatedAt`, `UpdatedAt`)
SELECT `QuoteId`, `QuoteNumber`, `JobNumber`, `Revision`, `Status`, `Subtotal`, `Discount`, `DismantlingCharge`, `TaxRate`, `TaxAmount`, `GrandTotal`, `ValidityDays`, `TermsAndConditions`, `CreatedBy`, `CreatedAt`, `UpdatedAt` FROM `quotes`;
RENAME TABLE `quotes` TO `quotes_old`, `quotes_new` TO `quotes`;

-- Table: salarypayments (rows: 14, max id: 60002)
CREATE TABLE `salarypayments_new` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `workerId` bigint NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `paymentType` enum('Salary','Advance','Overtime') NOT NULL DEFAULT 'Salary',
  `paymentMode` varchar(30) DEFAULT 'Cash',
  `notes` text DEFAULT NULL,
  `createdtime` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_salarypayment_worker` (`workerId`),
  KEY `idx_salarypayment_createdtime` (`createdtime`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=60003 AUTO_ID_CACHE=1;
INSERT INTO `salarypayments_new` (`id`, `workerId`, `amount`, `paymentType`, `paymentMode`, `notes`, `createdtime`)
SELECT `id`, `workerId`, `amount`, `paymentType`, `paymentMode`, `notes`, `createdtime` FROM `salarypayments`;
RENAME TABLE `salarypayments` TO `salarypayments_old`, `salarypayments_new` TO `salarypayments`;

-- Table: sales_items (rows: 0, max ItemId: 0)
CREATE TABLE `sales_items_new` (
  `ItemId` bigint NOT NULL AUTO_INCREMENT,
  `Category` enum('Refurbished Motors','Motor Spares') NOT NULL,
  `Name` varchar(255) NOT NULL,
  `Status` enum('Available','Out of stock') NOT NULL DEFAULT 'Available',
  `Specs` json DEFAULT NULL,
  `Images` json DEFAULT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ItemId`) /*T![clustered_index] CLUSTERED */
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=1 AUTO_ID_CACHE=1;
INSERT INTO `sales_items_new` (`ItemId`, `Category`, `Name`, `Status`, `Specs`, `Images`, `CreatedAt`, `UpdatedAt`)
SELECT `ItemId`, `Category`, `Name`, `Status`, `Specs`, `Images`, `CreatedAt`, `UpdatedAt` FROM `sales_items`;
RENAME TABLE `sales_items` TO `sales_items_old`, `sales_items_new` TO `sales_items`;

-- Table: servicerequest
CREATE TABLE `servicerequest_new` (
  `JobNumber` varchar(50) NOT NULL,
  `AssetId` bigint NOT NULL,
  `CustomerId` bigint NOT NULL,
  `DateReceived` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `Status` enum('Intake','Assessing','Awaiting Approval','Approved','In Progress','On Hold','Completed','Ready for Pickup','Fulfilled','Cancelled','Closed') NOT NULL DEFAULT 'Intake',
  `HoldReason` varchar(255) DEFAULT NULL,
  `EstimatedAmount` decimal(10,2) DEFAULT NULL,
  `BilledAmount` decimal(10,2) DEFAULT NULL,
  `PaymentStatus` enum('Unpaid','Partial','Paid') DEFAULT 'Unpaid',
  `ResolutionType` enum('Completed Successfully','Estimate Rejected','Customer Unreachable','Change of Mind','Warranty Denied','Abandoned/Unclaimed','Duplicate','Other') DEFAULT NULL,
  `ResolutionNotes` text DEFAULT NULL,
  `Notes` text DEFAULT NULL,
  `EnquiryId` bigint DEFAULT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `FailureReason` varchar(255) DEFAULT NULL,
  `FailureDescription` text DEFAULT NULL,
  `ServicesNeeded` json DEFAULT NULL,
  `IsWarranty` tinyint(1) NOT NULL DEFAULT '0',
  `BillingType` enum('Chargeable','Free of Cost','Split Bill') NOT NULL DEFAULT 'Chargeable',
  `FolderLink` varchar(512) DEFAULT NULL,
  PRIMARY KEY (`JobNumber`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_sr_asset` (`AssetId`),
  KEY `fk_sr_customer` (`CustomerId`),
  KEY `fk_sr_enquiry` (`EnquiryId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
INSERT INTO `servicerequest_new` (`JobNumber`, `AssetId`, `CustomerId`, `DateReceived`, `Status`, `HoldReason`, `EstimatedAmount`, `BilledAmount`, `PaymentStatus`, `ResolutionType`, `ResolutionNotes`, `Notes`, `EnquiryId`, `CreatedAt`, `UpdatedAt`, `FailureReason`, `FailureDescription`, `ServicesNeeded`, `IsWarranty`, `BillingType`, `FolderLink`)
SELECT `JobNumber`, `AssetId`, `CustomerId`, `DateReceived`, `Status`, `HoldReason`, `EstimatedAmount`, `BilledAmount`, `PaymentStatus`, `ResolutionType`, `ResolutionNotes`, `Notes`, `EnquiryId`, `CreatedAt`, `UpdatedAt`, `FailureReason`, `FailureDescription`, `ServicesNeeded`, `IsWarranty`, `BillingType`, `FolderLink` FROM `servicerequest`;
RENAME TABLE `servicerequest` TO `servicerequest_old`, `servicerequest_new` TO `servicerequest`;

-- Table: servicerequest_history (rows: 177, max HistoryId: 180003)
CREATE TABLE `servicerequest_history_new` (
  `HistoryId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) NOT NULL,
  `StatusFrom` varchar(50) DEFAULT NULL,
  `StatusTo` varchar(50) NOT NULL,
  `ChangedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `ChangeComments` text DEFAULT NULL,
  PRIMARY KEY (`HistoryId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_history_job` (`JobNumber`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=180004 AUTO_ID_CACHE=1;
INSERT INTO `servicerequest_history_new` (`HistoryId`, `JobNumber`, `StatusFrom`, `StatusTo`, `ChangedAt`, `ChangeComments`)
SELECT `HistoryId`, `JobNumber`, `StatusFrom`, `StatusTo`, `ChangedAt`, `ChangeComments` FROM `servicerequest_history`;
RENAME TABLE `servicerequest_history` TO `servicerequest_history_old`, `servicerequest_history_new` TO `servicerequest_history`;

-- Table: services (rows: 0, max ServiceId: 0)
CREATE TABLE `services_new` (
  `ServiceId` bigint NOT NULL AUTO_INCREMENT,
  `ServiceName` varchar(255) NOT NULL,
  `SACCode` varchar(20) DEFAULT '998719',
  `DefaultRate` decimal(10,2) NOT NULL DEFAULT '0.00',
  `Description` text DEFAULT NULL,
  `IsActive` tinyint(1) DEFAULT '1',
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ServiceId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `ServiceName` (`ServiceName`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=1 AUTO_ID_CACHE=1;
INSERT INTO `services_new` (`ServiceId`, `ServiceName`, `SACCode`, `DefaultRate`, `Description`, `IsActive`, `CreatedAt`, `UpdatedAt`)
SELECT `ServiceId`, `ServiceName`, `SACCode`, `DefaultRate`, `Description`, `IsActive`, `CreatedAt`, `UpdatedAt` FROM `services`;
RENAME TABLE `services` TO `services_old`, `services_new` TO `services`;

-- Table: subtasks (rows: 6, max Id: 30005)
CREATE TABLE `subtasks_new` (
  `Id` bigint NOT NULL AUTO_INCREMENT,
  `TodoId` bigint NOT NULL,
  `Title` varchar(255) NOT NULL,
  `IsCompleted` tinyint(1) DEFAULT '0',
  `DueDate` datetime DEFAULT NULL,
  `Status` enum('Pending','In Progress','Completed','Cancelled') NOT NULL DEFAULT 'Pending',
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`Id`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_subtask_todo` (`TodoId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=30006 AUTO_ID_CACHE=1;
INSERT INTO `subtasks_new` (`Id`, `TodoId`, `Title`, `IsCompleted`, `DueDate`, `Status`, `CreatedAt`)
SELECT `Id`, `TodoId`, `Title`, `IsCompleted`, `DueDate`, `Status`, `CreatedAt` FROM `subtasks`;
RENAME TABLE `subtasks` TO `subtasks_old`, `subtasks_new` TO `subtasks`;

-- Table: suppliers (rows: 3, max SupplierId: 3)
CREATE TABLE `suppliers_new` (
  `SupplierId` bigint NOT NULL AUTO_INCREMENT,
  `SupplierName` varchar(255) NOT NULL,
  `ContactName` varchar(255) DEFAULT NULL,
  `ContactPhone` varchar(50) DEFAULT NULL,
  `ContactEmail` varchar(255) DEFAULT NULL,
  `Address` text DEFAULT NULL,
  `Notes` text DEFAULT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`SupplierId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `SupplierName` (`SupplierName`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=4 AUTO_ID_CACHE=1;
INSERT INTO `suppliers_new` (`SupplierId`, `SupplierName`, `ContactName`, `ContactPhone`, `ContactEmail`, `Address`, `Notes`, `CreatedAt`, `UpdatedAt`)
SELECT `SupplierId`, `SupplierName`, `ContactName`, `ContactPhone`, `ContactEmail`, `Address`, `Notes`, `CreatedAt`, `UpdatedAt` FROM `suppliers`;
RENAME TABLE `suppliers` TO `suppliers_old`, `suppliers_new` TO `suppliers`;

-- Table: tags (rows: 5, max TagId: 5)
CREATE TABLE `tags_new` (
  `TagId` bigint NOT NULL AUTO_INCREMENT,
  `TagName` varchar(100) NOT NULL,
  PRIMARY KEY (`TagId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uq_tag_name` (`TagName`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=6 AUTO_ID_CACHE=1;
INSERT INTO `tags_new` (`TagId`, `TagName`)
SELECT `TagId`, `TagName` FROM `tags`;
RENAME TABLE `tags` TO `tags_old`, `tags_new` TO `tags`;

-- Table: todos (rows: 6, max Id: 30005)
CREATE TABLE `todos_new` (
  `Id` bigint NOT NULL AUTO_INCREMENT,
  `Title` varchar(255) NOT NULL,
  `Description` text DEFAULT NULL,
  `RelatedJobNumber` varchar(50) DEFAULT NULL,
  `Priority` enum('Low','Medium','High','Urgent') NOT NULL DEFAULT 'Medium',
  `Category` enum('Service Request','Billing and Payment','Administrative','Customer Communication','Sales and Leads','Other') NOT NULL DEFAULT 'Other',
  `Status` enum('Pending','In Progress','Completed','Cancelled') NOT NULL DEFAULT 'Pending',
  `DueDate` datetime DEFAULT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`Id`) /*T![clustered_index] CLUSTERED */,
  KEY `idx_todo_job` (`RelatedJobNumber`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=30006 AUTO_ID_CACHE=1;
INSERT INTO `todos_new` (`Id`, `Title`, `Description`, `RelatedJobNumber`, `Priority`, `Category`, `Status`, `DueDate`, `CreatedAt`, `UpdatedAt`)
SELECT `Id`, `Title`, `Description`, `RelatedJobNumber`, `Priority`, `Category`, `Status`, `DueDate`, `CreatedAt`, `UpdatedAt` FROM `todos`;
RENAME TABLE `todos` TO `todos_old`, `todos_new` TO `todos`;

-- Table: users (rows: 2, max UserId: 11)
CREATE TABLE `users_new` (
  `UserId` bigint NOT NULL AUTO_INCREMENT,
  `Username` varchar(255) NOT NULL,
  `PasswordHash` varchar(255) NOT NULL,
  `Role` enum('Admin','Owner','Worker','Customer') NOT NULL,
  `WorkerId` bigint DEFAULT NULL,
  `CustomerId` bigint DEFAULT NULL,
  `IsActive` tinyint(1) DEFAULT '1',
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`UserId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `Username` (`Username`),
  KEY `fk_user_worker` (`WorkerId`),
  KEY `fk_user_customer` (`CustomerId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=12 AUTO_ID_CACHE=1;
INSERT INTO `users_new` (`UserId`, `Username`, `PasswordHash`, `Role`, `WorkerId`, `CustomerId`, `IsActive`, `CreatedAt`, `UpdatedAt`)
SELECT `UserId`, `Username`, `PasswordHash`, `Role`, `WorkerId`, `CustomerId`, `IsActive`, `CreatedAt`, `UpdatedAt` FROM `users`;
RENAME TABLE `users` TO `users_old`, `users_new` TO `users`;

-- Table: warranty_claims (rows: 11, max ClaimId: 60005)
CREATE TABLE `warranty_claims_new` (
  `ClaimId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) NOT NULL,
  `OEMManufacturer` varchar(100) DEFAULT NULL,
  `WarrantyStatus` enum('Pending SR Completion','Claim Submitted','FOC Approved','FOC Annexure sent through Post') NOT NULL DEFAULT 'Pending SR Completion',
  `ClaimReferenceNumber` varchar(100) DEFAULT NULL,
  `PartReplacementDetails` json DEFAULT NULL,
  `OEMCreditNoteAmount` decimal(10,2) DEFAULT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ClaimId`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uk_job_number` (`JobNumber`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=60006 AUTO_ID_CACHE=1;
INSERT INTO `warranty_claims_new` (`ClaimId`, `JobNumber`, `OEMManufacturer`, `WarrantyStatus`, `ClaimReferenceNumber`, `PartReplacementDetails`, `OEMCreditNoteAmount`, `CreatedAt`, `UpdatedAt`)
SELECT `ClaimId`, `JobNumber`, `OEMManufacturer`, `WarrantyStatus`, `ClaimReferenceNumber`, `PartReplacementDetails`, `OEMCreditNoteAmount`, `CreatedAt`, `UpdatedAt` FROM `warranty_claims`;
RENAME TABLE `warranty_claims` TO `warranty_claims_old`, `warranty_claims_new` TO `warranty_claims`;

-- Table: windingdetails (rows: 4, max id: 30002)
CREATE TABLE `windingdetails_new` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `AssetId` bigint NOT NULL,
  `hp` decimal(5,2) NOT NULL,
  `kw` decimal(5,2) DEFAULT NULL,
  `phase` enum('1-PHASE','3-PHASE') NOT NULL,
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
  `notes` text DEFAULT NULL,
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `weight` decimal(6,3) DEFAULT NULL,
  `weight_run` decimal(6,3) DEFAULT NULL,
  `weight_start` decimal(6,3) DEFAULT NULL,
  PRIMARY KEY (`id`) /*T![clustered_index] CLUSTERED */,
  UNIQUE KEY `uk_winding_asset` (`AssetId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=30003 AUTO_ID_CACHE=1;
INSERT INTO `windingdetails_new` (`id`, `AssetId`, `hp`, `kw`, `phase`, `slots`, `core_length`, `core_dia`, `connection_type`, `swg_run`, `swg_start`, `swg_3phase`, `wire_id_run`, `wire_od_run`, `wire_id_start`, `wire_od_start`, `wire_id_3phase`, `wire_od_3phase`, `turns_run`, `turns_start`, `turns_3phase`, `slot_turns_run`, `slot_turns_start`, `slot_turns_3phase`, `wires_run`, `wires_start`, `wires_3phase`, `notes`, `created_at`, `updated_at`, `weight`, `weight_run`, `weight_start`)
SELECT `id`, `AssetId`, `hp`, `kw`, `phase`, `slots`, `core_length`, `core_dia`, `connection_type`, `swg_run`, `swg_start`, `swg_3phase`, `wire_id_run`, `wire_od_run`, `wire_id_start`, `wire_od_start`, `wire_id_3phase`, `wire_od_3phase`, `turns_run`, `turns_start`, `turns_3phase`, `slot_turns_run`, `slot_turns_start`, `slot_turns_3phase`, `wires_run`, `wires_start`, `wires_3phase`, `notes`, `created_at`, `updated_at`, `weight`, `weight_run`, `weight_start` FROM `windingdetails`;
RENAME TABLE `windingdetails` TO `windingdetails_old`, `windingdetails_new` TO `windingdetails`;

-- Table: worker (rows: 4, max WorkerId: 30002)
CREATE TABLE `worker_new` (
  `WorkerId` bigint NOT NULL AUTO_INCREMENT,
  `WorkerName` varchar(100) NOT NULL,
  `MobileNumber` varchar(20) DEFAULT NULL,
  `AlternateNumber` varchar(20) DEFAULT NULL,
  `WhatsappNumber` varchar(20) DEFAULT NULL,
  `Address` varchar(255) DEFAULT NULL,
  `DateOfJoining` date DEFAULT NULL,
  `Skills` varchar(255) DEFAULT NULL,
  `IsActive` tinyint(1) DEFAULT '1',
  `IsUser` tinyint(1) DEFAULT '0',
  `Notes` text DEFAULT NULL,
  `CreatedAt` timestamp DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`WorkerId`) /*T![clustered_index] CLUSTERED */,
  KEY `idx_worker_name` (`WorkerName`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=30003 AUTO_ID_CACHE=1;
INSERT INTO `worker_new` (`WorkerId`, `WorkerName`, `MobileNumber`, `AlternateNumber`, `WhatsappNumber`, `Address`, `DateOfJoining`, `Skills`, `IsActive`, `IsUser`, `Notes`, `CreatedAt`, `UpdatedAt`)
SELECT `WorkerId`, `WorkerName`, `MobileNumber`, `AlternateNumber`, `WhatsappNumber`, `Address`, `DateOfJoining`, `Skills`, `IsActive`, `IsUser`, `Notes`, `CreatedAt`, `UpdatedAt` FROM `worker`;
RENAME TABLE `worker` TO `worker_old`, `worker_new` TO `worker`;

-- Table: worklog (rows: 0, max WorkLogId: 0)
CREATE TABLE `worklog_new` (
  `WorkLogId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) NOT NULL,
  `WorkerId` bigint DEFAULT NULL,
  `WorkDone` text DEFAULT NULL,
  `StartTime` datetime DEFAULT NULL,
  `EndTime` datetime DEFAULT NULL,
  `WorkDate` date DEFAULT NULL,
  PRIMARY KEY (`WorkLogId`) /*T![clustered_index] CLUSTERED */,
  KEY `fk_worklog_job` (`JobNumber`),
  KEY `fk_worklog_worker` (`WorkerId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin AUTO_INCREMENT=1 AUTO_ID_CACHE=1;
INSERT INTO `worklog_new` (`WorkLogId`, `JobNumber`, `WorkerId`, `WorkDone`, `StartTime`, `EndTime`, `WorkDate`)
SELECT `WorkLogId`, `JobNumber`, `WorkerId`, `WorkDone`, `StartTime`, `EndTime`, `WorkDate` FROM `worklog`;
RENAME TABLE `worklog` TO `worklog_old`, `worklog_new` TO `worklog`;

-- =============================================================================
-- PHASE 3: Re-add all foreign key constraints
-- =============================================================================

ALTER TABLE `assets` ADD CONSTRAINT `fk_asset_customer` FOREIGN KEY (`CustomerId`) REFERENCES `customerdetails` (`CustomerId`);
ALTER TABLE `attendance` ADD CONSTRAINT `fk_att_worker` FOREIGN KEY (`WorkerId`) REFERENCES `worker` (`WorkerId`) ON DELETE CASCADE;
ALTER TABLE `auditdetails` ADD CONSTRAINT `auditdetails_ibfk_1` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE;
ALTER TABLE `catalog_compat` ADD CONSTRAINT `fk_cc_motor` FOREIGN KEY (`MotorVariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE;
ALTER TABLE `catalog_compat` ADD CONSTRAINT `fk_cc_pump` FOREIGN KEY (`PumpVariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE;
ALTER TABLE `catalog_documents` ADD CONSTRAINT `fk_cd_model` FOREIGN KEY (`ModelId`) REFERENCES `catalog_models` (`ModelId`) ON DELETE CASCADE;
ALTER TABLE `catalog_documents` ADD CONSTRAINT `fk_cd_variant` FOREIGN KEY (`VariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE;
ALTER TABLE `catalog_parts` ADD CONSTRAINT `fk_cp_model` FOREIGN KEY (`ModelId`) REFERENCES `catalog_models` (`ModelId`) ON DELETE CASCADE;
ALTER TABLE `catalog_parts` ADD CONSTRAINT `fk_cp_part` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE CASCADE;
ALTER TABLE `catalog_parts` ADD CONSTRAINT `fk_cp_role` FOREIGN KEY (`RoleId`) REFERENCES `catalog_part_roles` (`RoleId`);
ALTER TABLE `catalog_parts` ADD CONSTRAINT `fk_cp_variant` FOREIGN KEY (`VariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE;
ALTER TABLE `catalog_variants` ADD CONSTRAINT `fk_cv_model` FOREIGN KEY (`ModelId`) REFERENCES `catalog_models` (`ModelId`) ON DELETE CASCADE;
ALTER TABLE `catalog_windings` ADD CONSTRAINT `fk_cw_variant` FOREIGN KEY (`VariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE;
ALTER TABLE `customerdetails` ADD CONSTRAINT `fk_customer_org` FOREIGN KEY (`OrganizationId`) REFERENCES `organizations` (`OrganizationId`) ON DELETE SET NULL;
ALTER TABLE `customermobilenumbers` ADD CONSTRAINT `fk_mobile_customer` FOREIGN KEY (`CustomerId`) REFERENCES `customerdetails` (`CustomerId`) ON DELETE CASCADE;
ALTER TABLE `documents` ADD CONSTRAINT `fk_doc_asset` FOREIGN KEY (`AssetId`) REFERENCES `assets` (`AssetId`) ON DELETE SET NULL;
ALTER TABLE `documents` ADD CONSTRAINT `fk_doc_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE SET NULL;
ALTER TABLE `documents` ADD CONSTRAINT `fk_doc_user` FOREIGN KEY (`CreatedBy`) REFERENCES `users` (`UserId`);
ALTER TABLE `free_of_cost_claims` ADD CONSTRAINT `free_of_cost_claims_ibfk_1` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE SET NULL;
ALTER TABLE `free_of_cost_claims` ADD CONSTRAINT `free_of_cost_claims_ibfk_2` FOREIGN KEY (`AnnexNumber`) REFERENCES `annexure` (`AnnexNumber`) ON DELETE SET NULL;
ALTER TABLE `incident_log_workers` ADD CONSTRAINT `fk_ilw_log` FOREIGN KEY (`LogId`) REFERENCES `incident_logs` (`LogId`) ON DELETE CASCADE;
ALTER TABLE `incident_log_workers` ADD CONSTRAINT `fk_ilw_worker` FOREIGN KEY (`WorkerId`) REFERENCES `worker` (`WorkerId`) ON DELETE CASCADE;
ALTER TABLE `incident_logs` ADD CONSTRAINT `fk_inc_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE SET NULL;
ALTER TABLE `incident_logs` ADD CONSTRAINT `fk_inc_user` FOREIGN KEY (`CreatedBy`) REFERENCES `users` (`UserId`);
ALTER TABLE `inventory_batches` ADD CONSTRAINT `fk_batch_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE CASCADE;
ALTER TABLE `inventory_movements` ADD CONSTRAINT `fk_mov_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE CASCADE;
ALTER TABLE `inventory_movements` ADD CONSTRAINT `fk_mov_location` FOREIGN KEY (`LocationId`) REFERENCES `locations` (`LocationId`) ON DELETE SET NULL;
ALTER TABLE `inventory_movements` ADD CONSTRAINT `fk_mov_stock` FOREIGN KEY (`StockId`) REFERENCES `inventory_stock` (`StockId`) ON DELETE SET NULL;
ALTER TABLE `inventory_movements` ADD CONSTRAINT `fk_mov_user` FOREIGN KEY (`CreatedBy`) REFERENCES `users` (`UserId`) ON DELETE SET NULL;
ALTER TABLE `inventory_stock` ADD CONSTRAINT `fk_stock_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE CASCADE;
ALTER TABLE `inventory_stock` ADD CONSTRAINT `fk_stock_location` FOREIGN KEY (`LocationId`) REFERENCES `locations` (`LocationId`);
ALTER TABLE `inventory_tags` ADD CONSTRAINT `fk_it_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE CASCADE;
ALTER TABLE `inventory_tags` ADD CONSTRAINT `fk_it_tag` FOREIGN KEY (`TagId`) REFERENCES `tags` (`TagId`) ON DELETE CASCADE;
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`UserId`) REFERENCES `users` (`UserId`) ON DELETE CASCADE;
ALTER TABLE `partsused` ADD CONSTRAINT `fk_parts_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE SET NULL;
ALTER TABLE `partsused` ADD CONSTRAINT `fk_parts_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE;
ALTER TABLE `partsused` ADD CONSTRAINT `fk_parts_stock` FOREIGN KEY (`StockId`) REFERENCES `inventory_stock` (`StockId`) ON DELETE SET NULL;
ALTER TABLE `payments` ADD CONSTRAINT `fk_payment_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE;
ALTER TABLE `purchaseitems` ADD CONSTRAINT `fk_pi_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`);
ALTER TABLE `purchaseitems` ADD CONSTRAINT `fk_pi_purchase` FOREIGN KEY (`PurchaseId`) REFERENCES `purchases` (`PurchaseId`) ON DELETE CASCADE;
ALTER TABLE `purchases` ADD CONSTRAINT `fk_purch_supplier` FOREIGN KEY (`SupplierId`) REFERENCES `suppliers` (`SupplierId`);
ALTER TABLE `purchases` ADD CONSTRAINT `fk_purch_user` FOREIGN KEY (`PurchasedBy`) REFERENCES `users` (`UserId`);
ALTER TABLE `quote_items` ADD CONSTRAINT `fk_qi_quote` FOREIGN KEY (`QuoteId`) REFERENCES `quotes` (`QuoteId`) ON DELETE CASCADE;
ALTER TABLE `quotes` ADD CONSTRAINT `fk_quote_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE;
ALTER TABLE `salarypayments` ADD CONSTRAINT `fk_salarypayment_worker` FOREIGN KEY (`workerId`) REFERENCES `worker` (`WorkerId`) ON DELETE CASCADE;
ALTER TABLE `servicerequest` ADD CONSTRAINT `fk_sr_asset` FOREIGN KEY (`AssetId`) REFERENCES `assets` (`AssetId`);
ALTER TABLE `servicerequest` ADD CONSTRAINT `fk_sr_customer` FOREIGN KEY (`CustomerId`) REFERENCES `customerdetails` (`CustomerId`);
ALTER TABLE `servicerequest` ADD CONSTRAINT `fk_sr_enquiry` FOREIGN KEY (`EnquiryId`) REFERENCES `enquiry` (`EnquiryId`) ON DELETE SET NULL;
ALTER TABLE `servicerequest_history` ADD CONSTRAINT `fk_history_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE;
ALTER TABLE `subtasks` ADD CONSTRAINT `fk_subtask_todo_1` FOREIGN KEY (`TodoId`) REFERENCES `todos` (`Id`) ON DELETE CASCADE;
ALTER TABLE `todos` ADD CONSTRAINT `fk_todo_job` FOREIGN KEY (`RelatedJobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE SET NULL;
ALTER TABLE `users` ADD CONSTRAINT `fk_user_customer` FOREIGN KEY (`CustomerId`) REFERENCES `customerdetails` (`CustomerId`) ON DELETE SET NULL;
ALTER TABLE `users` ADD CONSTRAINT `fk_user_worker` FOREIGN KEY (`WorkerId`) REFERENCES `worker` (`WorkerId`) ON DELETE SET NULL;
ALTER TABLE `warranty_claims` ADD CONSTRAINT `fk_warranty_sr` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE;
ALTER TABLE `windingdetails` ADD CONSTRAINT `fk_asset_id` FOREIGN KEY (`AssetId`) REFERENCES `assets` (`AssetId`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `worklog` ADD CONSTRAINT `fk_worklog_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE;
ALTER TABLE `worklog` ADD CONSTRAINT `fk_worklog_worker` FOREIGN KEY (`WorkerId`) REFERENCES `worker` (`WorkerId`) ON DELETE SET NULL;

-- =============================================================================
-- PHASE 4: Restore session settings
-- =============================================================================

SET FOREIGN_KEY_CHECKS = @OLD_FOREIGN_KEY_CHECKS;
SET SQL_MODE = @OLD_SQL_MODE;

-- =============================================================================
-- PHASE 5 (OPTIONAL CLEANUP): Run ONLY after verifying your app and row counts!
-- =============================================================================
-- SET FOREIGN_KEY_CHECKS = 0;
-- DROP TABLE IF EXISTS `assets_old`;
-- DROP TABLE IF EXISTS `attendance_old`;
-- DROP TABLE IF EXISTS `auditdetails_old`;
-- DROP TABLE IF EXISTS `catalog_compat_old`;
-- DROP TABLE IF EXISTS `catalog_documents_old`;
-- DROP TABLE IF EXISTS `catalog_models_old`;
-- DROP TABLE IF EXISTS `catalog_part_roles_old`;
-- DROP TABLE IF EXISTS `catalog_parts_old`;
-- DROP TABLE IF EXISTS `catalog_variants_old`;
-- DROP TABLE IF EXISTS `catalog_windings_old`;
-- DROP TABLE IF EXISTS `customerdetails_old`;
-- DROP TABLE IF EXISTS `customermobilenumbers_old`;
-- DROP TABLE IF EXISTS `documents_old`;
-- DROP TABLE IF EXISTS `enquiry_old`;
-- DROP TABLE IF EXISTS `free_of_cost_claims_old`;
-- DROP TABLE IF EXISTS `incident_log_workers_old`;
-- DROP TABLE IF EXISTS `incident_logs_old`;
-- DROP TABLE IF EXISTS `inventory_old`;
-- DROP TABLE IF EXISTS `inventory_batches_old`;
-- DROP TABLE IF EXISTS `inventory_movements_old`;
-- DROP TABLE IF EXISTS `inventory_stock_old`;
-- DROP TABLE IF EXISTS `inventory_tags_old`;
-- DROP TABLE IF EXISTS `leads_old`;
-- DROP TABLE IF EXISTS `locations_old`;
-- DROP TABLE IF EXISTS `notifications_old`;
-- DROP TABLE IF EXISTS `organizations_old`;
-- DROP TABLE IF EXISTS `partsused_old`;
-- DROP TABLE IF EXISTS `payments_old`;
-- DROP TABLE IF EXISTS `purchaseitems_old`;
-- DROP TABLE IF EXISTS `purchases_old`;
-- DROP TABLE IF EXISTS `quote_items_old`;
-- DROP TABLE IF EXISTS `quotes_old`;
-- DROP TABLE IF EXISTS `salarypayments_old`;
-- DROP TABLE IF EXISTS `sales_items_old`;
-- DROP TABLE IF EXISTS `servicerequest_old`;
-- DROP TABLE IF EXISTS `servicerequest_history_old`;
-- DROP TABLE IF EXISTS `services_old`;
-- DROP TABLE IF EXISTS `subtasks_old`;
-- DROP TABLE IF EXISTS `suppliers_old`;
-- DROP TABLE IF EXISTS `tags_old`;
-- DROP TABLE IF EXISTS `todos_old`;
-- DROP TABLE IF EXISTS `users_old`;
-- DROP TABLE IF EXISTS `warranty_claims_old`;
-- DROP TABLE IF EXISTS `windingdetails_old`;
-- DROP TABLE IF EXISTS `worker_old`;
-- DROP TABLE IF EXISTS `worklog_old`;
-- SET FOREIGN_KEY_CHECKS = 1;
