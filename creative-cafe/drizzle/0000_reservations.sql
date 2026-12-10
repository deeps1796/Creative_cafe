CREATE TABLE `reservations` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`mobile` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`guests` integer NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`occasion` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'Pending' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "valid_guests" CHECK("reservations"."guests" BETWEEN 1 AND 999),
	CONSTRAINT "valid_status" CHECK("reservations"."status" IN ('Pending','Confirmed','Completed','Cancelled'))
);
--> statement-breakpoint
CREATE INDEX `reservations_date_time` ON `reservations` (`date`,`time`);