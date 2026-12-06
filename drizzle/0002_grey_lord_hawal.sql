CREATE TABLE `emergencyContactNotifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sosAlertId` int NOT NULL,
	`emergencyContactId` int NOT NULL,
	`channel` enum('email') NOT NULL DEFAULT 'email',
	`status` enum('configuration_required','sent','failed') NOT NULL DEFAULT 'configuration_required',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `emergencyContactNotifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `emergencyContactNotifications_sosAlertId_idx` ON `emergencyContactNotifications` (`sosAlertId`);