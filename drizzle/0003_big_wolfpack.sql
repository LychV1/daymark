CREATE TABLE `task_subtasks` (
	`id` varchar(36) NOT NULL,
	`taskId` varchar(36) NOT NULL,
	`title` varchar(180) NOT NULL,
	`completed` boolean NOT NULL DEFAULT false,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `task_subtasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `tasks` ADD `dueDate` timestamp;--> statement-breakpoint
ALTER TABLE `tasks` ADD `priority` enum('high','medium','low') DEFAULT 'medium' NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `tags` varchar(1024) DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `note` text;--> statement-breakpoint
ALTER TABLE `tasks` ADD `repeatRule` varchar(32);--> statement-breakpoint
ALTER TABLE `tasks` ADD `sortOrder` int DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX `task_subtasks_task_idx` ON `task_subtasks` (`taskId`,`sortOrder`,`createdAt`);--> statement-breakpoint
CREATE INDEX `tasks_installation_query_idx` ON `tasks` (`installationId`,`completed`,`dueDate`,`priority`,`sortOrder`);