CREATE TABLE IF NOT EXISTS "daily_pricing" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"filename" varchar(255) NOT NULL,
	"s3_key" varchar(500) NOT NULL,
	"s3_url" varchar(1000) NOT NULL,
	"day_of_upload" varchar(20) NOT NULL,
	"date_of_upload" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "daily_pricing" ADD CONSTRAINT "daily_pricing_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "daily_pricing_created_by_idx" ON "daily_pricing" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "daily_pricing_date_of_upload_idx" ON "daily_pricing" USING btree ("date_of_upload");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "daily_pricing_created_at_idx" ON "daily_pricing" USING btree ("created_at");