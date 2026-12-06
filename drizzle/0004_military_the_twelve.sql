ALTER TABLE `touristProfiles` ADD `displayName` varchar(120);--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `travelerHandle` varchar(40);--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `address` text;--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `phoneVerifiedAt` timestamp;--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD `registrationCompletedAt` timestamp;--> statement-breakpoint
ALTER TABLE `touristProfiles` ADD CONSTRAINT `touristProfiles_travelerHandle_unique` UNIQUE(`travelerHandle`);