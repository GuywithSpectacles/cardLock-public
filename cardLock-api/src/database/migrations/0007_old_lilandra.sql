ALTER TABLE "scheduled_reports" ALTER COLUMN "frequency" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "public"."scheduled_reports" ALTER COLUMN "frequency" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."schedule_frequency";--> statement-breakpoint
CREATE TYPE "public"."schedule_frequency" AS ENUM('daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly');--> statement-breakpoint
ALTER TABLE "public"."scheduled_reports" ALTER COLUMN "frequency" SET DATA TYPE "public"."schedule_frequency" USING "frequency"::"public"."schedule_frequency";