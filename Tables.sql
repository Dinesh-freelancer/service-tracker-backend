
-- -----------------------------------------------------
-- Table `settings`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `settings` (

  `SettingKey` varchar(100) NOT NULL,
  `SettingValue` text,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`SettingKey`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------
-- DATABASE RECONSTRUCTION SCRIPT
-- -----------------------------------------------------
SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0;
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;
SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO';

-- -----------------------------------------------------
-- LEVEL 0: INDEPENDENT TABLES
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS `organizations` (

  `OrganizationId` bigint NOT NULL AUTO_INCREMENT,
  `OrganizationName` varchar(255) NOT NULL,
  `Email` varchar(255) DEFAULT NULL,
  `PrimaryContact` varchar(20) DEFAULT NULL,
  `Address` text,
  `City` varchar(100) DEFAULT NULL,
  `State` varchar(100) DEFAULT NULL,
  `ZipCode` varchar(20) DEFAULT NULL,
  `GSTNumber` varchar(50) DEFAULT NULL,
  `OrganizationType` enum('Company','Apartments','Dealers','Electricals','Other') DEFAULT 'Company',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`OrganizationId`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `suppliers` (

  `SupplierId` bigint NOT NULL AUTO_INCREMENT,
  `SupplierName` varchar(255) NOT NULL,
  `ContactName` varchar(255) DEFAULT NULL,
  `ContactPhone` varchar(50) DEFAULT NULL,
  `ContactEmail` varchar(255) DEFAULT NULL,
  `Address` text,
  `Notes` text,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`SupplierId`),
  UNIQUE KEY `SupplierName` (`SupplierName`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `worker` (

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
  `Notes` text,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`WorkerId`),
  KEY `idx_worker_name` (`WorkerName`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `inventory` (

  `PartId` bigint NOT NULL AUTO_INCREMENT,
  `PartName` varchar(100) NOT NULL,
  `Make` varchar(100) NOT NULL DEFAULT '',
  `Size` varchar(100) NOT NULL DEFAULT '',
  `Attributes` json DEFAULT NULL,
  `Unit` varchar(10) DEFAULT 'Nos',
  `HSNCode` varchar(20) DEFAULT NULL,
  `DefaultCostPrice` decimal(10,2) DEFAULT NULL,
  `DefaultSellingPrice` decimal(10,2) DEFAULT NULL,
  `Supplier` varchar(100) DEFAULT NULL,
  `QuantityInStock` decimal(10,2) DEFAULT '0.00',
  `LowStockThreshold` decimal(10,2) DEFAULT '0.00',
  `Notes` text,
  `LastUpdated` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`PartId`),
  UNIQUE KEY `uq_part_make_size` (`PartName`, `Make`, `Size`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `tags` (

  `TagId` bigint NOT NULL AUTO_INCREMENT,
  `TagName` varchar(100) NOT NULL,
  PRIMARY KEY (`TagId`),
  UNIQUE KEY `uq_tag_name` (`TagName`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `inventory_tags` (

  `PartId` bigint NOT NULL,
  `TagId` bigint NOT NULL,
  PRIMARY KEY (`PartId`, `TagId`),
  KEY `idx_tag_part` (`TagId`, `PartId`),
  CONSTRAINT `fk_it_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE CASCADE,
  CONSTRAINT `fk_it_tag` FOREIGN KEY (`TagId`) REFERENCES `tags` (`TagId`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `locations` (

  `LocationId` bigint NOT NULL AUTO_INCREMENT,
  `Name` varchar(100) NOT NULL,
  `LocationType` enum('Warehouse','Zone','Aisle','Rack','Shelf','Bin') NOT NULL DEFAULT 'Bin',
  `ParentLocationId` bigint NOT NULL DEFAULT '0',
  `FullPath` varchar(500) NOT NULL DEFAULT '',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`LocationId`),
  UNIQUE KEY `uq_parent_name` (`ParentLocationId`, `Name`),
  KEY `idx_parent_location` (`ParentLocationId`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `inventory_stock` (

  `StockId` bigint NOT NULL AUTO_INCREMENT,
  `PartId` bigint NOT NULL,
  `LocationId` bigint NOT NULL,
  `PackType` varchar(50) NOT NULL DEFAULT 'Loose',
  `UnitsPerPack` decimal(10,2) NOT NULL DEFAULT '1.00',
  `Quantity` decimal(10,2) NOT NULL DEFAULT '0.00',
  `LastUpdated` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`StockId`),
  UNIQUE KEY `uq_part_loc_pack` (`PartId`, `LocationId`, `PackType`, `UnitsPerPack`),
  KEY `idx_stock_location` (`LocationId`),
  CONSTRAINT `fk_stock_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE CASCADE,
  CONSTRAINT `fk_stock_location` FOREIGN KEY (`LocationId`) REFERENCES `locations` (`LocationId`) ON DELETE RESTRICT

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `inventory_movements` (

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
  PRIMARY KEY (`MovementId`),
  KEY `idx_mov_part_date` (`PartId`, `CreatedAt`),
  KEY `idx_mov_location` (`LocationId`),
  CONSTRAINT `fk_mov_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE CASCADE,
  CONSTRAINT `fk_mov_stock` FOREIGN KEY (`StockId`) REFERENCES `inventory_stock` (`StockId`) ON DELETE SET NULL,
  CONSTRAINT `fk_mov_location` FOREIGN KEY (`LocationId`) REFERENCES `locations` (`LocationId`) ON DELETE SET NULL,
  CONSTRAINT `fk_mov_user` FOREIGN KEY (`CreatedBy`) REFERENCES `users` (`UserId`) ON DELETE SET NULL

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `services` (

  `ServiceId` bigint NOT NULL AUTO_INCREMENT,
  `ServiceName` varchar(255) NOT NULL,
  `SACCode` varchar(20) DEFAULT '998719',
  `DefaultRate` decimal(10,2) NOT NULL DEFAULT '0.00',
  `Description` text,
  `IsActive` tinyint(1) DEFAULT '1',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ServiceId`),
  UNIQUE KEY `ServiceName` (`ServiceName`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `enquiry` (

  `EnquiryId` bigint NOT NULL AUTO_INCREMENT,
  `EnquiryDate` date NOT NULL,
  `CustomerName` varchar(100) NOT NULL,
  `ContactNumber` varchar(20) DEFAULT NULL,
  `NatureOfQuery` varchar(255) DEFAULT NULL,
  `QueryDetails` text,
  `NextFollowUpDate` date DEFAULT NULL,
  `FollowUpNotes` text,
  `EnteredBy` varchar(100) DEFAULT NULL,
  `LinkedJobNumber` varchar(50) DEFAULT NULL,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `Status` varchar(50) DEFAULT 'New',
  PRIMARY KEY (`EnquiryId`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `leads` (

  `LeadId` bigint NOT NULL AUTO_INCREMENT,
  `Name` varchar(255) NOT NULL,
  `Phone` varchar(20) NOT NULL,
  `PumpType` varchar(100) DEFAULT NULL,
  `ApproxWeight` varchar(50) DEFAULT NULL,
  `Location` varchar(255) DEFAULT NULL,
  `Status` enum('New','Contacted','Converted','Closed') DEFAULT 'New',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`LeadId`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

-- -----------------------------------------------------
-- LEVEL 1: DIRECT DEPENDENCIES
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS `customerdetails` (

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
  `Notes` text,
  `OrganizationId` bigint DEFAULT NULL,
  `CustomerType` enum('Individual','OrganizationMember') DEFAULT 'Individual',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`CustomerId`),
  KEY `fk_customer_org` (`OrganizationId`),
  CONSTRAINT `fk_customer_org` FOREIGN KEY (`OrganizationId`) REFERENCES `organizations` (`OrganizationId`) ON DELETE SET NULL

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `assets` (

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
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `PumpType` varchar(100) DEFAULT NULL,
  `AssetDescription` text,
  `PowerUnit` enum('HP','KW') DEFAULT 'HP',
  PRIMARY KEY (`AssetId`),
  UNIQUE KEY `InternalTag` (`InternalTag`),
  KEY `idx_brand_serial` (`Brand`,`SerialNumber`),
  KEY `fk_asset_customer` (`CustomerId`),
  CONSTRAINT `fk_asset_customer` FOREIGN KEY (`CustomerId`) REFERENCES `customerdetails` (`CustomerId`) ON DELETE RESTRICT

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

-- -----------------------------------------------------
-- LEVEL 2: SECONDARY DEPENDENCIES
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS `users` (

  `UserId` bigint NOT NULL AUTO_INCREMENT,
  `Username` varchar(255) NOT NULL,
  `PasswordHash` varchar(255) NOT NULL,
  `Role` enum('Admin','Owner','Worker','Customer') NOT NULL,
  `WorkerId` bigint DEFAULT NULL,
  `CustomerId` bigint DEFAULT NULL,
  `IsActive` tinyint(1) DEFAULT '1',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`UserId`),
  UNIQUE KEY `Username` (`Username`),
  KEY `fk_user_worker` (`WorkerId`),
  KEY `fk_user_customer` (`CustomerId`),
  CONSTRAINT `fk_user_customer` FOREIGN KEY (`CustomerId`) REFERENCES `customerdetails` (`CustomerId`) ON DELETE SET NULL,
  CONSTRAINT `fk_user_worker` FOREIGN KEY (`WorkerId`) REFERENCES `worker` (`WorkerId`) ON DELETE SET NULL

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `customermobilenumbers` (

  `MobileId` bigint NOT NULL AUTO_INCREMENT,
  `CustomerId` bigint NOT NULL,
  `MobileNumber` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`MobileId`),
  KEY `fk_mobile_customer` (`CustomerId`),
  CONSTRAINT `fk_mobile_customer` FOREIGN KEY (`CustomerId`) REFERENCES `customerdetails` (`CustomerId`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `servicerequest` (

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
  `ResolutionNotes` text,
  `Notes` text,
  `EnquiryId` bigint DEFAULT NULL,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `FailureReason` varchar(255) DEFAULT NULL,
  `FailureDescription` text,
  `ServicesNeeded` json DEFAULT NULL,
  `IsWarranty` tinyint(1) NOT NULL DEFAULT '0',
  `BillingType` enum('Chargeable','Free of Cost','Split Bill') NOT NULL DEFAULT 'Chargeable',
  `FolderLink` varchar(512) DEFAULT NULL,
  PRIMARY KEY (`JobNumber`),
  KEY `fk_sr_asset` (`AssetId`),
  KEY `fk_sr_customer` (`CustomerId`),
  KEY `fk_sr_enquiry` (`EnquiryId`),
  CONSTRAINT `fk_sr_asset` FOREIGN KEY (`AssetId`) REFERENCES `assets` (`AssetId`),
  CONSTRAINT `fk_sr_customer` FOREIGN KEY (`CustomerId`) REFERENCES `customerdetails` (`CustomerId`),
  CONSTRAINT `fk_sr_enquiry` FOREIGN KEY (`EnquiryId`) REFERENCES `enquiry` (`EnquiryId`) ON DELETE SET NULL

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------
-- LEVEL 3: TRANSACTIONAL & LOGGING
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS `servicerequest_history` (

  `HistoryId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) NOT NULL,
  `StatusFrom` varchar(50) DEFAULT NULL,
  `StatusTo` varchar(50) NOT NULL,
  `ChangedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `ChangeComments` text,
  PRIMARY KEY (`HistoryId`),
  KEY `fk_history_job` (`JobNumber`),
  CONSTRAINT `fk_history_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `partsused` (

  `PartUsedId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) NOT NULL,
  `PartId` bigint DEFAULT NULL,
  `StockId` bigint DEFAULT NULL,
  `PartName` varchar(100) NOT NULL,
  `Qty` decimal(10,2) DEFAULT '1.00',
  `CostPrice` decimal(10,2) NOT NULL,
  `SellingPrice` decimal(10,2) DEFAULT NULL,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`PartUsedId`),
  KEY `fk_parts_job` (`JobNumber`),
  KEY `fk_parts_inventory` (`PartId`),
  KEY `fk_parts_stock` (`StockId`),
  CONSTRAINT `fk_parts_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE SET NULL,
  CONSTRAINT `fk_parts_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE,
  CONSTRAINT `fk_parts_stock` FOREIGN KEY (`StockId`) REFERENCES `inventory_stock` (`StockId`) ON DELETE SET NULL

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `documents` (

  `DocumentId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) DEFAULT NULL,
  `AssetId` bigint DEFAULT NULL,
  `CustomerId` bigint DEFAULT NULL,
  `DocumentType` enum('Quote','Invoice','Photo','Other') NOT NULL,
  `EmbedTag` text NOT NULL,
  `CreatedBy` bigint NOT NULL,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `IsCustomerVisible` tinyint(1) DEFAULT '1',
  `Description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`DocumentId`),
  KEY `fk_doc_job` (`JobNumber`),
  KEY `fk_doc_asset` (`AssetId`),
  KEY `fk_doc_user` (`CreatedBy`),
  CONSTRAINT `fk_doc_asset` FOREIGN KEY (`AssetId`) REFERENCES `assets` (`AssetId`) ON DELETE SET NULL,
  CONSTRAINT `fk_doc_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE SET NULL,
  CONSTRAINT `fk_doc_user` FOREIGN KEY (`CreatedBy`) REFERENCES `users` (`UserId`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `payments` (

  `PaymentId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) NOT NULL,
  `Amount` decimal(10,2) NOT NULL,
  `PaymentDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `PaymentType` enum('Advance','Final','Partial','Refund','Other') NOT NULL,
  `PaymentMode` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`PaymentId`),
  KEY `fk_payment_job` (`JobNumber`),
  CONSTRAINT `fk_payment_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `worklog` (

  `WorkLogId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) NOT NULL,
  `WorkerId` bigint DEFAULT NULL,
  `WorkDone` text,
  `StartTime` datetime DEFAULT NULL,
  `EndTime` datetime DEFAULT NULL,
  `WorkDate` date DEFAULT NULL,
  PRIMARY KEY (`WorkLogId`),
  KEY `fk_worklog_job` (`JobNumber`),
  KEY `fk_worklog_worker` (`WorkerId`),
  CONSTRAINT `fk_worklog_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE,
  CONSTRAINT `fk_worklog_worker` FOREIGN KEY (`WorkerId`) REFERENCES `worker` (`WorkerId`) ON DELETE SET NULL

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `purchases` (

  `PurchaseId` bigint NOT NULL AUTO_INCREMENT,
  `PurchaseDate` datetime NOT NULL,
  `SupplierId` bigint NOT NULL,
  `PurchasedBy` bigint NOT NULL,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `PaymentStatus` enum('Pending','Paid','Partial') DEFAULT 'Pending',
  `Notes` text,
  PRIMARY KEY (`PurchaseId`),
  KEY `fk_purch_supplier` (`SupplierId`),
  KEY `fk_purch_user` (`PurchasedBy`),
  CONSTRAINT `fk_purch_supplier` FOREIGN KEY (`SupplierId`) REFERENCES `suppliers` (`SupplierId`),
  CONSTRAINT `fk_purch_user` FOREIGN KEY (`PurchasedBy`) REFERENCES `users` (`UserId`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `attendance` (

  `AttendanceId` bigint NOT NULL AUTO_INCREMENT,
  `WorkerId` bigint NOT NULL,
  `AttendanceDate` date NOT NULL,
  `Status` enum('Present','Absent','Half Day','Field Work','On Leave','Week off','Holiday') NOT NULL DEFAULT 'Present',
  `CheckInTime` time DEFAULT NULL,
  `CheckOutTime` time DEFAULT NULL,
  PRIMARY KEY (`AttendanceId`),
  UNIQUE KEY `uq_worker_date` (`WorkerId`,`AttendanceDate`),
  CONSTRAINT `fk_att_worker` FOREIGN KEY (`WorkerId`) REFERENCES `worker` (`WorkerId`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `notifications` (

  `NotificationId` bigint NOT NULL AUTO_INCREMENT,
  `UserId` bigint NOT NULL,
  `Type` enum('JobUpdate','LowStock','Payment','System','JobAssignment') NOT NULL,
  `Title` varchar(255) NOT NULL,
  `Message` text,
  `ReferenceId` varchar(50) DEFAULT NULL,
  `IsRead` tinyint(1) DEFAULT '0',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`NotificationId`),
  KEY `idx_user` (`UserId`),
  KEY `idx_isread` (`IsRead`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`UserId`) REFERENCES `users` (`UserId`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `auditdetails` (

  `AuditId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) DEFAULT NULL,
  `ChangedDateTime` datetime DEFAULT CURRENT_TIMESTAMP,
  `ActionType` varchar(50) DEFAULT NULL,
  `ChangedBy` varchar(100) DEFAULT NULL,
  `Details` text,
  PRIMARY KEY (`AuditId`),
  KEY `idx_audit_job` (`JobNumber`),
  CONSTRAINT `auditdetails_ibfk_1` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

-- -----------------------------------------------------
-- LEVEL 4: FINAL CHILD TABLES
-- -----------------------------------------------------

CREATE TABLE IF NOT EXISTS `purchaseitems` (

  `PurchaseItemId` bigint NOT NULL AUTO_INCREMENT,
  `PurchaseId` bigint NOT NULL,
  `PartId` bigint NOT NULL,
  `Qty` decimal(10,2) NOT NULL DEFAULT '0.00',
  `UnitPrice` decimal(10,2) NOT NULL DEFAULT '0.00',
  `TotalPrice` decimal(10,2) GENERATED ALWAYS AS ((`Qty` * `UnitPrice`)) STORED,
  PRIMARY KEY (`PurchaseItemId`),
  KEY `fk_pi_purchase` (`PurchaseId`),
  KEY `fk_pi_inventory` (`PartId`),
  CONSTRAINT `fk_pi_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`),
  CONSTRAINT `fk_pi_purchase` FOREIGN KEY (`PurchaseId`) REFERENCES `purchases` (`PurchaseId`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

DROP TRIGGER IF EXISTS `trg_update_stock_on_part_used`;
DROP TRIGGER IF EXISTS `trg_restore_stock_on_part_delete`;
DROP TRIGGER IF EXISTS `trg_adjust_stock_on_part_update`;

CREATE TABLE IF NOT EXISTS `inventory_batches` (

  `BatchId` bigint NOT NULL AUTO_INCREMENT,
  `PartId` bigint NOT NULL,
  `CostPrice` decimal(10,2) NOT NULL,
  `OriginalQty` decimal(10,2) NOT NULL,
  `QuantityRemaining` decimal(10,2) NOT NULL,
  `SourceType` enum('Purchase','Adjustment','Return') DEFAULT 'Adjustment',
  `SourceId` bigint DEFAULT NULL,
  `ReceivedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`BatchId`),
  KEY `fk_batch_inventory` (`PartId`),
  CONSTRAINT `fk_batch_inventory` FOREIGN KEY (`PartId`) REFERENCES `inventory` (`PartId`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `windingdetails` (

  `id` bigint NOT NULL AUTO_INCREMENT,
  `AssetId` bigint NOT NULL,
  `hp` decimal(5,2) NOT NULL,
  `kw` decimal(5,2) DEFAULT NULL,
  `phase` enum('1-PHASE','3-PHASE') NOT NULL,
  `slots` int DEFAULT NULL,
  `connection_type` enum('STAR','DELTA','NONE') DEFAULT 'NONE',
  `swg_run` int DEFAULT NULL,
  `swg_start` int DEFAULT NULL,
  `swg_3phase` int DEFAULT NULL,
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
  `notes` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `weight` decimal(6,3) DEFAULT NULL,
  `weight_run` decimal(6,3) DEFAULT NULL,
  `weight_start` decimal(6,3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_winding_asset` (`AssetId`),
  CONSTRAINT `fk_asset_id` FOREIGN KEY (`AssetId`) REFERENCES `assets` (`AssetId`) ON DELETE CASCADE ON UPDATE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `spare_price_search` (

  `id` bigint NOT NULL AUTO_INCREMENT,
  `pump_category` varchar(50) NOT NULL,
  `pump_type` varchar(120) NOT NULL,
  `pump_size` varchar(50) NOT NULL,
  `spare_name` varchar(200) NOT NULL,
  `basic_material` varchar(150) NOT NULL,
  `part_no` varchar(100) DEFAULT NULL,
  `sap_material` varchar(100) DEFAULT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `uom` varchar(20) NOT NULL,
  `last_synced_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_spare` (`pump_category`,`pump_type`,`pump_size`,`spare_name`,`basic_material`),
  KEY `idx_spare_name` (`spare_name`),
  KEY `idx_part_no` (`part_no`),
  KEY `idx_pump` (`pump_category`,`pump_type`,`pump_size`),
  KEY `idx_price` (`unit_price`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;
CREATE TABLE IF NOT EXISTS `warranty_claims` (

  `ClaimId` bigint NOT NULL AUTO_INCREMENT,
  `JobNumber` varchar(50) NOT NULL,
  `OEMManufacturer` varchar(100) DEFAULT NULL,
  `WarrantyStatus` enum('Pending SR Completion','Claim Submitted','FOC Approved','FOC Annexure sent through Post') NOT NULL DEFAULT 'Pending SR Completion',
  `ClaimReferenceNumber` varchar(100) DEFAULT NULL,
  `PartReplacementDetails` json DEFAULT NULL,
  `OEMCreditNoteAmount` decimal(10,2) DEFAULT NULL,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ClaimId`),
  UNIQUE KEY `uk_job_number` (`JobNumber`),
  CONSTRAINT `fk_warranty_sr` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

-- -----------------------------------------------------
-- TRIGGERS
-- -----------------------------------------------------

DELIMITER //

-- Track Service Request Status Changes
CREATE TRIGGER `trg_after_status_update`
AFTER UPDATE ON `servicerequest`
FOR EACH ROW
BEGIN
    IF OLD.Status <> NEW.Status THEN
        INSERT INTO `servicerequest_history` (JobNumber, StatusFrom, StatusTo, ChangeComments)
        VALUES (NEW.JobNumber, OLD.Status, NEW.Status, CONCAT('Status updated from ', OLD.Status, ' to ', NEW.Status));
    END IF;
END //

-- Generate Readable Internal Tag for Assets
CREATE TRIGGER `trg_before_asset_insert`
BEFORE INSERT ON `assets`
FOR EACH ROW
BEGIN
    IF NEW.InternalTag IS NULL OR NEW.InternalTag = '' THEN
        SET NEW.InternalTag = CONCAT('PUMP-', DATE_FORMAT(NOW(), '%y%m'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));
    END IF;
END //

-- Automatically deduct inventory stock when parts are used
DELIMITER ;

SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS;
CREATE TABLE IF NOT EXISTS `sales_items` (

  `ItemId` bigint NOT NULL AUTO_INCREMENT,
  `Category` enum('Refurbished Motors','Motor Spares') NOT NULL,
  `Name` varchar(255) NOT NULL,
  `Status` enum('Available','Out of stock') NOT NULL DEFAULT 'Available',
  `Specs` json DEFAULT NULL,
  `Images` json DEFAULT NULL,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ItemId`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;


CREATE TABLE IF NOT EXISTS `todos` (
  `Id` bigint NOT NULL AUTO_INCREMENT,
  `Title` varchar(255) NOT NULL,
  `Description` text,
  `RelatedJobNumber` varchar(50) DEFAULT NULL,
  `Priority` enum('Low', 'Medium', 'High', 'Urgent') NOT NULL DEFAULT 'Medium',
  `Category` enum('Service Request', 'Billing and Payment', 'Administrative', 'Customer Communication', 'Sales and Leads', 'Other') NOT NULL DEFAULT 'Other',
  `Status` enum('Pending', 'In Progress', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  `DueDate` datetime DEFAULT NULL,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`Id`),
  KEY `idx_todo_job` (`RelatedJobNumber`),
  CONSTRAINT `fk_todo_job` FOREIGN KEY (`RelatedJobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `subtasks` (
  `Id` bigint NOT NULL AUTO_INCREMENT,
  `TodoId` bigint NOT NULL,
  `Title` varchar(255) NOT NULL,
  `IsCompleted` tinyint(1) DEFAULT '0',
  `DueDate` datetime DEFAULT NULL,
  `Status` enum('Pending', 'In Progress', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`Id`),
  KEY `fk_subtask_todo` (`TodoId`),
  CONSTRAINT `fk_subtask_todo_1` FOREIGN KEY (`TodoId`) REFERENCES `todos` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS annexure (
    AnnexNumber VARCHAR(100) PRIMARY KEY,
    InvoiceNumber VARCHAR(100),
    ClaimAmount DECIMAL(12, 2),
    PostService TEXT,
    ConsignmentNumber VARCHAR(255),
    PostDate DATE
);

CREATE TABLE IF NOT EXISTS free_of_cost_claims (
    Id BIGINT AUTO_INCREMENT PRIMARY KEY,
    JobNumber VARCHAR(50),
    SRNumber TEXT NOT NULL,
    SRDate TEXT NOT NULL,
    SRType ENUM('Repair', 'Site Visit'),
    ClaimStatus ENUM('Pending', 'On Hold', 'Submitted', 'Approved', 'Post Sent', 'False'),
    FOCNumber VARCHAR(15),
    ClaimAmount DECIMAL(10, 2),
    Notes TEXT,
    AnnexNumber VARCHAR(100) NULL,
    FOREIGN KEY (JobNumber) REFERENCES servicerequest(JobNumber) ON DELETE SET NULL,
    FOREIGN KEY (AnnexNumber) REFERENCES annexure(AnnexNumber) ON DELETE SET NULL
) AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `quotes` (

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
  `TermsAndConditions` text,
  `CreatedBy` bigint DEFAULT NULL,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`QuoteId`),
  UNIQUE KEY `uk_quote_number_rev` (`QuoteNumber`, `Revision`),
  KEY `fk_quote_job` (`JobNumber`),
  CONSTRAINT `fk_quote_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `quote_items` (

  `QuoteItemId` bigint NOT NULL AUTO_INCREMENT,
  `QuoteId` bigint NOT NULL,
  `ItemType` enum('Part','Service','Custom') NOT NULL DEFAULT 'Part',
  `ReferenceId` bigint DEFAULT NULL,
  `Description` varchar(255) NOT NULL,
  `HSNSAC` varchar(20) DEFAULT NULL,
  `Qty` decimal(10,2) NOT NULL DEFAULT '1.00',
  `UnitPrice` decimal(10,2) NOT NULL DEFAULT '0.00',
  `Amount` decimal(10,2) GENERATED ALWAYS AS ((`Qty` * `UnitPrice`)) STORED,
  PRIMARY KEY (`QuoteItemId`),
  KEY `fk_qi_quote` (`QuoteId`),
  CONSTRAINT `fk_qi_quote` FOREIGN KEY (`QuoteId`) REFERENCES `quotes` (`QuoteId`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `incident_logs` (

  `LogId` bigint NOT NULL AUTO_INCREMENT,
  `LogType` varchar(100) NOT NULL DEFAULT 'General',
  `LogDate` date NOT NULL,
  `Title` varchar(255) NOT NULL,
  `Description` text,
  `Severity` enum('Info','Minor','Major','Critical') NOT NULL DEFAULT 'Info',
  `JobNumber` varchar(50) DEFAULT NULL,
  `EmbedTag` text,
  `CreatedBy` bigint NOT NULL,
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`LogId`),
  KEY `fk_inc_job` (`JobNumber`),
  KEY `fk_inc_user` (`CreatedBy`),
  CONSTRAINT `fk_inc_job` FOREIGN KEY (`JobNumber`) REFERENCES `servicerequest` (`JobNumber`) ON DELETE SET NULL,
  CONSTRAINT `fk_inc_user` FOREIGN KEY (`CreatedBy`) REFERENCES `users` (`UserId`)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;

CREATE TABLE IF NOT EXISTS `incident_log_workers` (

  `LogId` bigint NOT NULL,
  `WorkerId` bigint NOT NULL,
  PRIMARY KEY (`LogId`, `WorkerId`),
  KEY `fk_ilw_worker` (`WorkerId`),
  CONSTRAINT `fk_ilw_log` FOREIGN KEY (`LogId`) REFERENCES `incident_logs` (`LogId`) ON DELETE CASCADE,
  CONSTRAINT `fk_ilw_worker` FOREIGN KEY (`WorkerId`) REFERENCES `worker` (`WorkerId`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `salarypayments` (

  `id` bigint NOT NULL AUTO_INCREMENT,
  `workerId` bigint NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `paymentType` enum('Salary','Advance','Overtime') NOT NULL DEFAULT 'Salary',
  `paymentMode` varchar(30) DEFAULT 'Cash',
  `notes` text,
  `createdtime` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_salarypayment_worker` (`workerId`),
  KEY `idx_salarypayment_createdtime` (`createdtime`),
  CONSTRAINT `fk_salarypayment_worker` FOREIGN KEY (`workerId`) REFERENCES `worker` (`WorkerId`) ON DELETE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci AUTO_ID_CACHE=1;
