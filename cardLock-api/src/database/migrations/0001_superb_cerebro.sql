ALTER TABLE "users" ALTER COLUMN "first_name" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "last_name" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "business_name" varchar(100);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "address" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "website" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "no_of_cards" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "current_suppliers" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "phone_call" varchar(20);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "contact_number" varchar(20);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "state_province" varchar(50);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "margin_cents_per_liter" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "signup_date" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "metadata" jsonb;