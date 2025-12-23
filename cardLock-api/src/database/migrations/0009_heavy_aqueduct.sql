CREATE TABLE IF NOT EXISTS "card_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"card_number" varchar(50) NOT NULL,
	"previous_status" varchar(20) NOT NULL,
	"current_status" varchar(20) NOT NULL,
	"updated_on" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"user_name" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "card_status_history" ADD CONSTRAINT "card_status_history_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "card_number_idx" ON "card_status_history" USING btree ("card_number");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "updated_on_idx" ON "card_status_history" USING btree ("updated_on");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_id_idx" ON "card_status_history" USING btree ("updated_by");