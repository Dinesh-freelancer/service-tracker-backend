-- Migration 017: Performance charts for combined pumpsets (VariantId) and pump-motor pairings (CompatId)

CREATE TABLE IF NOT EXISTS `catalog_performance` (
  `PerformanceId` int NOT NULL AUTO_INCREMENT,
  `VariantId` int DEFAULT NULL,
  `CompatId` int DEFAULT NULL,
  `RatedCurrent` decimal(6,2) DEFAULT NULL,
  `MaxCurrent` decimal(6,2) DEFAULT NULL,
  `CableSize` varchar(50) DEFAULT NULL,
  `StartingMethod` varchar(50) DEFAULT NULL,
  `SellingPrice` decimal(10,2) DEFAULT NULL,
  `CurvePoints` json DEFAULT NULL,
  `MinHeadM` decimal(8,2) DEFAULT NULL,
  `MaxHeadM` decimal(8,2) DEFAULT NULL,
  `MaxDischargeLpm` decimal(8,2) DEFAULT NULL,
  `Notes` text,
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`PerformanceId`),
  UNIQUE KEY `uq_perf_variant` (`VariantId`),
  UNIQUE KEY `uq_perf_compat` (`CompatId`),
  CONSTRAINT `fk_cp_perf_variant` FOREIGN KEY (`VariantId`) REFERENCES `catalog_variants` (`VariantId`) ON DELETE CASCADE,
  CONSTRAINT `fk_cp_perf_compat` FOREIGN KEY (`CompatId`) REFERENCES `catalog_compat` (`CompatId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
