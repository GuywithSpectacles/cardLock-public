CREATE TYPE "public"."report_status" AS ENUM('active', 'paused', 'failed', 'completed');--> statement-breakpoint
CREATE TYPE "public"."schedule_frequency" AS ENUM('daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly');--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "scheduled_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"report_name" varchar(255) NOT NULL,
	"schedule_enabled" boolean DEFAULT true NOT NULL,
	"frequency" "schedule_frequency" NOT NULL,
	"cron_expression" varchar(100) NOT NULL,
	"timezone" varchar(50) DEFAULT 'America/Chicago' NOT NULL,
	"weekly_days" jsonb,
	"monthly_day" integer,
	"quarterly_start_month" integer,
	"quarterly_start_day" integer,
	"yearly_month" integer,
	"yearly_day" integer,
	"email_address" varchar(255),
	"filters" jsonb,
	"columns" jsonb,
	"status" "report_status" DEFAULT 'active' NOT NULL,
	"last_run_at" timestamp with time zone,
	"next_run_at" timestamp with time zone,
	"last_success_at" timestamp with time zone,
	"last_error_message" text,
	"run_count" integer DEFAULT 0 NOT NULL,
	"last_report_s3_key" varchar(500),
	"last_report_s3_url" varchar(1000),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "scheduled_reports" ADD CONSTRAINT "scheduled_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scheduled_reports_user_id_idx" ON "scheduled_reports" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scheduled_reports_status_idx" ON "scheduled_reports" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scheduled_reports_next_run_idx" ON "scheduled_reports" USING btree ("next_run_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scheduled_reports_enabled_idx" ON "scheduled_reports" USING btree ("schedule_enabled");