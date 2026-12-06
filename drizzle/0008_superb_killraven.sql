CREATE TABLE `touristIdentityDocuments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`photoUrl` text,
	`photoKey` varchar(320),
	`photoFileName` varchar(160),
	`photoMimeType` varchar(100),
	`proofType` enum('aadhaar','pan','passport'),
	`proofUrl` text,
	`proofKey` varchar(320),
	`proofFileName` varchar(160),
	`proofMimeType` varchar(100),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `touristIdentityDocuments_id` PRIMARY KEY(`id`),
	CONSTRAINT `touristIdentityDocuments_userId_unique` UNIQUE(`userId`)
);
