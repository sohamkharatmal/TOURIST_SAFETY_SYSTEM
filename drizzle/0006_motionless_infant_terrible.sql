CREATE TABLE `incidentEvidence` (
	`id` int AUTO_INCREMENT NOT NULL,
	`incidentReportId` int NOT NULL,
	`storageUrl` text NOT NULL,
	`storageKey` varchar(320) NOT NULL,
	`fileName` varchar(160) NOT NULL,
	`mimeType` varchar(100) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `incidentEvidence_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `incidentEvidence_reportId_createdAt_idx` ON `incidentEvidence` (`incidentReportId`,`createdAt`);