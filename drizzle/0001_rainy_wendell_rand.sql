CREATE TABLE `appNotifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recipientUserId` int NOT NULL,
	`kind` enum('sos','geofence','risk','dispatch','system') NOT NULL,
	`title` varchar(180) NOT NULL,
	`content` text NOT NULL,
	`linkedSosAlertId` int,
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `appNotifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `emergencyContacts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`relationship` varchar(80) NOT NULL,
	`phone` varchar(32) NOT NULL,
	`email` varchar(320),
	`isPrimary` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `emergencyContacts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `geofenceEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`geofenceId` int NOT NULL,
	`eventType` enum('entered','exited') NOT NULL,
	`latitude` double NOT NULL,
	`longitude` double NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `geofenceEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `geofences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`type` enum('safe','red','restricted') NOT NULL,
	`description` text,
	`latitude` double NOT NULL,
	`longitude` double NOT NULL,
	`radiusMeters` int NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	`createdById` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `geofences_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `gpsLocations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`latitude` double NOT NULL,
	`longitude` double NOT NULL,
	`accuracyMeters` double,
	`capturedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `gpsLocations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `identityLedger` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`eventType` enum('identity_created','visit_recorded') NOT NULL,
	`reference` varchar(160) NOT NULL,
	`previousHash` varchar(128),
	`recordHash` varchar(128) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `identityLedger_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `incidentReports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`description` text NOT NULL,
	`latitude` double,
	`longitude` double,
	`status` enum('submitted','under_review','closed') NOT NULL DEFAULT 'submitted',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `incidentReports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `journeys` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`startLabel` varchar(160) NOT NULL,
	`destinationLabel` varchar(160) NOT NULL,
	`destinationLatitude` double NOT NULL,
	`destinationLongitude` double NOT NULL,
	`plannedStartAt` timestamp NOT NULL,
	`plannedEndAt` timestamp,
	`status` enum('planned','active','complete','cancelled') NOT NULL DEFAULT 'planned',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `journeys_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rescueDispatches` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sosAlertId` int NOT NULL,
	`authorityId` int NOT NULL,
	`teamName` varchar(120) NOT NULL,
	`etaMinutes` int,
	`notes` text,
	`status` enum('approved','en_route','arrived','closed') NOT NULL DEFAULT 'approved',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rescueDispatches_id` PRIMARY KEY(`id`),
	CONSTRAINT `rescueDispatches_sosAlertId_unique` UNIQUE(`sosAlertId`)
);
--> statement-breakpoint
CREATE TABLE `riskAssessments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`latitude` double NOT NULL,
	`longitude` double NOT NULL,
	`safetyScore` int NOT NULL,
	`threatLevel` enum('low','moderate','elevated','high') NOT NULL,
	`weatherRisk` varchar(80) NOT NULL,
	`crowdRisk` varchar(80) NOT NULL,
	`advisory` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `riskAssessments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sosAlerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`latitude` double NOT NULL,
	`longitude` double NOT NULL,
	`message` text,
	`status` enum('new','acknowledged','dispatched','resolved') NOT NULL DEFAULT 'new',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sosAlerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `touristProfiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`phone` varchar(32),
	`nationality` varchar(80),
	`bloodGroup` varchar(12),
	`medicalNotes` text,
	`allergies` text,
	`language` varchar(20) NOT NULL DEFAULT 'English',
	`photoUrl` text,
	`blockchainId` varchar(96) NOT NULL,
	`verificationHash` varchar(128) NOT NULL,
	`verifiedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `touristProfiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `touristProfiles_userId_unique` UNIQUE(`userId`),
	CONSTRAINT `touristProfiles_blockchainId_unique` UNIQUE(`blockchainId`)
);
--> statement-breakpoint
CREATE INDEX `appNotifications_recipient_createdAt_idx` ON `appNotifications` (`recipientUserId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `emergencyContacts_userId_idx` ON `emergencyContacts` (`userId`);--> statement-breakpoint
CREATE INDEX `geofenceEvents_userId_createdAt_idx` ON `geofenceEvents` (`userId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `geofences_active_idx` ON `geofences` (`active`);--> statement-breakpoint
CREATE INDEX `gpsLocations_userId_capturedAt_idx` ON `gpsLocations` (`userId`,`capturedAt`);--> statement-breakpoint
CREATE INDEX `identityLedger_userId_createdAt_idx` ON `identityLedger` (`userId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `incidentReports_status_createdAt_idx` ON `incidentReports` (`status`,`createdAt`);--> statement-breakpoint
CREATE INDEX `journeys_userId_status_idx` ON `journeys` (`userId`,`status`);--> statement-breakpoint
CREATE INDEX `riskAssessments_userId_createdAt_idx` ON `riskAssessments` (`userId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `sosAlerts_status_createdAt_idx` ON `sosAlerts` (`status`,`createdAt`);