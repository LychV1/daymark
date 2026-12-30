CREATE TABLE `tasks` (
	`id` varchar(36) NOT NULL,
	`installationId` varchar(64) NOT NULL,
	`title` varchar(280) NOT NULL,
	`completed` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `tasks_installation_created_idx` ON `tasks` (`installationId`,`createdAt`);