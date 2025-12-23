ALTER TABLE "scheduled_reports" ALTER COLUMN "frequency" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "scheduled_reports" ALTER COLUMN "cron_expression" DROP NOT NULL;