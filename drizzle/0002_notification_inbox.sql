CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"source" text NOT NULL,
	"source_id" uuid NOT NULL,
	"label_en" text NOT NULL,
	"label_fa" text NOT NULL,
	"status" text NOT NULL,
	"due_on" date,
	"due_mileage" integer,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notifications_userId_source_sourceId_unique" UNIQUE("user_id","source","source_id"),
	CONSTRAINT "notifications_source_valid" CHECK ("notifications"."source" in ('service', 'document', 'part')),
	CONSTRAINT "notifications_status_valid" CHECK ("notifications"."status" in ('upcoming', 'overdue'))
);
--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "notify_service" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "notify_documents" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "notify_parts" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_vehicle_owner_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notifications_user_id_read_at_index" ON "notifications" USING btree ("user_id","read_at");