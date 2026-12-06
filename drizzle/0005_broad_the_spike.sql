CREATE TABLE `incidentResponseUpdates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`incidentReportId` int NOT NULL,
	`authorityId` int NOT NULL,
	`stage` enum('triaged','assigned','mitigating','resolved') NOT NULL,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `incidentResponseUpdates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `incidentReports` ADD `category` enum('roadblock','broken_bridge','landslide','flood','unsafe_route','medical','other') DEFAULT 'other' NOT NULL;--> statement-breakpoint
ALTER TABLE `incidentReports` ADD `severity` enum('low','moderate','high','critical') DEFAULT 'moderate' NOT NULL;--> statement-breakpoint
ALTER TABLE `incidentReports` ADD `locationLabel` varchar(240);--> statement-breakpoint
ALTER TABLE `incidentReports` ADD `evidenceImageUrl` text;--> statement-breakpoint
ALTER TABLE `incidentReports` ADD `evidenceImageKey` varchar(320);--> statement-breakpoint
ALTER TABLE `incidentReports` ADD `responseStage` enum('reported','triaged','assigned','mitigating','resolved') DEFAULT 'reported' NOT NULL;--> statement-breakpoint
ALTER TABLE `incidentReports` ADD `responderTeam` varchar(120);--> statement-breakpoint
ALTER TABLE `incidentReports` ADD `responseNotes` text;--> statement-breakpoint
ALTER TABLE `incidentReports` ADD `assignedAt` timestamp;--> statement-breakpoint
ALTER TABLE `incidentReports` ADD `resolvedAt` timestamp;--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `dateOfBirth` varchar(10);--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `gender` varchar(40);--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `medicalConditions` text;--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `currentMedications` text;--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `mobilityNeeds` text;--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `emergencyMedicalInstructions` text;--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `insuranceProvider` varchar(120);--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `insurancePolicyNumber` varchar(100);--> statement-breakpoint
CREATE INDEX `incidentResponseUpdates_incident_createdAt_idx` ON `incidentResponseUpdates` (`incidentReportId`,`createdAt`);