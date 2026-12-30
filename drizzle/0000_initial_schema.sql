CREATE TYPE "public"."document_kind" AS ENUM('insurance', 'registration', 'inspection', 'purchase', 'repair_invoice', 'other');--> statement-breakpoint
CREATE TYPE "public"."expense_category" AS ENUM('repairs', 'maintenance', 'spare_parts', 'fuel', 'insurance', 'inspection', 'washing', 'taxes_and_fees', 'other');--> statement-breakpoint
CREATE TYPE "public"."repair_status" AS ENUM('new', 'in_progress', 'waiting_for_parts', 'completed', 'cancelled');--> statement-breakpoint
CREATE TABLE "attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"repair_order_id" uuid,
	"vehicle_document_id" uuid,
	"storage_key" text NOT NULL,
	"file_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"kind" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attachments_storageKey_unique" UNIQUE("storage_key"),
	CONSTRAINT "attachment_one_parent" CHECK (num_nonnulls("attachments"."repair_order_id", "attachments"."vehicle_document_id") = 1),
	CONSTRAINT "attachment_size_positive" CHECK ("attachments"."size_bytes" > 0)
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"action" text NOT NULL,
	"resource_type" text NOT NULL,
	"resource_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "diagnostic_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"recorded_on" date NOT NULL,
	"code" text,
	"notes" text NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid,
	"repair_order_id" uuid,
	"category" "expense_category" NOT NULL,
	"amount_rials" bigint NOT NULL,
	"occurred_on" date NOT NULL,
	"notes" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "expense_amount_nonnegative" CHECK ("expenses"."amount_rials" >= 0),
	CONSTRAINT "expense_repair_needs_vehicle" CHECK ("expenses"."repair_order_id" is null or "expenses"."vehicle_id" is not null)
);
--> statement-breakpoint
CREATE TABLE "maintenance_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"type_id" uuid NOT NULL,
	"performed_on" date NOT NULL,
	"mileage" integer,
	"notes" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maintenance_schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"type_id" uuid NOT NULL,
	"interval_days" integer,
	"interval_km" integer,
	"due_on" date,
	"due_mileage" integer,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "maintenance_schedules_userId_id_unique" UNIQUE("user_id","id"),
	CONSTRAINT "maintenance_interval_valid" CHECK (("maintenance_schedules"."interval_days" is not null or "maintenance_schedules"."interval_km" is not null) and ("maintenance_schedules"."interval_days" is null or "maintenance_schedules"."interval_days" > 0) and ("maintenance_schedules"."interval_km" is null or "maintenance_schedules"."interval_km" > 0))
);
--> statement-breakpoint
CREATE TABLE "maintenance_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name_en" text NOT NULL,
	"name_fa" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "maintenance_types_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "mechanic_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"mechanic_id" uuid NOT NULL,
	"address" text,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mechanic_latitude_range" CHECK ("mechanic_locations"."latitude" between -90 and 90),
	CONSTRAINT "mechanic_longitude_range" CHECK ("mechanic_locations"."longitude" between -180 and 180)
);
--> statement-breakpoint
CREATE TABLE "mechanic_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"mechanic_id" uuid NOT NULL,
	"rating" integer NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mechanic_rating_range" CHECK ("mechanic_reviews"."rating" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "mechanic_specialties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"mechanic_id" uuid NOT NULL,
	"specialty_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mechanic_specialties_mechanicId_specialtyId_unique" UNIQUE("mechanic_id","specialty_id")
);
--> statement-breakpoint
CREATE TABLE "mechanics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"whatsapp" text,
	"favorite" boolean DEFAULT false NOT NULL,
	"notes" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mechanics_userId_id_unique" UNIQUE("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "repair_details" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"repair_order_id" uuid NOT NULL,
	"description" text NOT NULL,
	"amount_rials" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "repair_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"mechanic_id" uuid,
	"title" text NOT NULL,
	"status" "repair_status" DEFAULT 'new' NOT NULL,
	"opened_on" date NOT NULL,
	"completed_on" date,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "repair_orders_userId_id_unique" UNIQUE("user_id","id"),
	CONSTRAINT "repair_orders_userId_vehicleId_id_unique" UNIQUE("user_id","vehicle_id","id")
);
--> statement-breakpoint
CREATE TABLE "service_reminders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"maintenance_schedule_id" uuid NOT NULL,
	"due_on" date,
	"due_mileage" integer,
	"dismissed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_tokenHash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "spare_parts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"part_number" text,
	"brand" text,
	"notes" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "spare_parts_userId_id_unique" UNIQUE("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "specialties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name_en" text NOT NULL,
	"name_fa" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "specialties_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"locale" text DEFAULT 'fa' NOT NULL,
	"calendar" text DEFAULT 'jalali' NOT NULL,
	"currency_display" text DEFAULT 'toman' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_settings_userId_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "vehicle_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"title" text NOT NULL,
	"kind" "document_kind" NOT NULL,
	"expires_on" date,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicle_documents_userId_id_unique" UNIQUE("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "vehicle_odometer_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"mileage" integer NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "odometer_mileage_nonnegative" CHECK ("vehicle_odometer_logs"."mileage" >= 0)
);
--> statement-breakpoint
CREATE TABLE "vehicle_parts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"spare_part_id" uuid NOT NULL,
	"repair_order_id" uuid,
	"installed_on" date,
	"replacement_on" date,
	"replacement_mileage" integer,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicle_specs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"fuel_type" text,
	"transmission" text,
	"engine" text,
	"color" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicle_specs_vehicleId_unique" UNIQUE("vehicle_id")
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"make" text NOT NULL,
	"model" text NOT NULL,
	"model_year" integer,
	"plate" text,
	"vin" text,
	"current_mileage" integer DEFAULT 0 NOT NULL,
	"photo_key" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_userId_id_unique" UNIQUE("user_id","id"),
	CONSTRAINT "vehicles_mileage_nonnegative" CHECK ("vehicles"."current_mileage" >= 0)
);
--> statement-breakpoint
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_repair_order_id_owner_fk" FOREIGN KEY ("user_id","repair_order_id") REFERENCES "public"."repair_orders"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_vehicle_document_id_owner_fk" FOREIGN KEY ("user_id","vehicle_document_id") REFERENCES "public"."vehicle_documents"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnostic_records" ADD CONSTRAINT "diagnostic_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnostic_records" ADD CONSTRAINT "diagnostic_records_vehicle_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_vehicle_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_repair_order_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id","repair_order_id") REFERENCES "public"."repair_orders"("user_id","vehicle_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_type_id_maintenance_types_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."maintenance_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_vehicle_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_schedules" ADD CONSTRAINT "maintenance_schedules_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_schedules" ADD CONSTRAINT "maintenance_schedules_type_id_maintenance_types_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."maintenance_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_schedules" ADD CONSTRAINT "maintenance_schedules_vehicle_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mechanic_locations" ADD CONSTRAINT "mechanic_locations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mechanic_locations" ADD CONSTRAINT "mechanic_locations_mechanic_id_owner_fk" FOREIGN KEY ("user_id","mechanic_id") REFERENCES "public"."mechanics"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mechanic_reviews" ADD CONSTRAINT "mechanic_reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mechanic_reviews" ADD CONSTRAINT "mechanic_reviews_mechanic_id_owner_fk" FOREIGN KEY ("user_id","mechanic_id") REFERENCES "public"."mechanics"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mechanic_specialties" ADD CONSTRAINT "mechanic_specialties_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mechanic_specialties" ADD CONSTRAINT "mechanic_specialties_specialty_id_specialties_id_fk" FOREIGN KEY ("specialty_id") REFERENCES "public"."specialties"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mechanic_specialties" ADD CONSTRAINT "mechanic_specialties_mechanic_id_owner_fk" FOREIGN KEY ("user_id","mechanic_id") REFERENCES "public"."mechanics"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mechanics" ADD CONSTRAINT "mechanics_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair_details" ADD CONSTRAINT "repair_details_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair_details" ADD CONSTRAINT "repair_details_repair_order_id_owner_fk" FOREIGN KEY ("user_id","repair_order_id") REFERENCES "public"."repair_orders"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair_orders" ADD CONSTRAINT "repair_orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair_orders" ADD CONSTRAINT "repair_orders_vehicle_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair_orders" ADD CONSTRAINT "repair_orders_mechanic_id_owner_fk" FOREIGN KEY ("user_id","mechanic_id") REFERENCES "public"."mechanics"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_reminders" ADD CONSTRAINT "service_reminders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_reminders" ADD CONSTRAINT "service_reminders_maintenance_schedule_id_owner_fk" FOREIGN KEY ("user_id","maintenance_schedule_id") REFERENCES "public"."maintenance_schedules"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spare_parts" ADD CONSTRAINT "spare_parts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_documents" ADD CONSTRAINT "vehicle_documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_documents" ADD CONSTRAINT "vehicle_documents_vehicle_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_odometer_logs" ADD CONSTRAINT "vehicle_odometer_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_odometer_logs" ADD CONSTRAINT "vehicle_odometer_logs_vehicle_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_parts" ADD CONSTRAINT "vehicle_parts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_parts" ADD CONSTRAINT "vehicle_parts_vehicle_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_parts" ADD CONSTRAINT "vehicle_parts_spare_part_id_owner_fk" FOREIGN KEY ("user_id","spare_part_id") REFERENCES "public"."spare_parts"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_parts" ADD CONSTRAINT "vehicle_parts_repair_order_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id","repair_order_id") REFERENCES "public"."repair_orders"("user_id","vehicle_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_specs" ADD CONSTRAINT "vehicle_specs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_specs" ADD CONSTRAINT "vehicle_specs_vehicle_id_owner_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attachments_user_id_index" ON "attachments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "attachments_user_id_repair_order_id_index" ON "attachments" USING btree ("user_id","repair_order_id");--> statement-breakpoint
CREATE INDEX "attachments_user_id_vehicle_document_id_index" ON "attachments" USING btree ("user_id","vehicle_document_id");--> statement-breakpoint
CREATE INDEX "audit_logs_user_id_index" ON "audit_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "audit_logs_user_id_created_at_index" ON "audit_logs" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "diagnostic_records_user_id_index" ON "diagnostic_records" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "diagnostic_records_user_id_vehicle_id_index" ON "diagnostic_records" USING btree ("user_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "expenses_user_id_index" ON "expenses" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "expenses_user_id_vehicle_id_index" ON "expenses" USING btree ("user_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "expenses_user_id_repair_order_id_index" ON "expenses" USING btree ("user_id","repair_order_id");--> statement-breakpoint
CREATE INDEX "expenses_user_id_occurred_on_index" ON "expenses" USING btree ("user_id","occurred_on");--> statement-breakpoint
CREATE INDEX "maintenance_records_user_id_index" ON "maintenance_records" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "maintenance_records_user_id_vehicle_id_index" ON "maintenance_records" USING btree ("user_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "maintenance_schedules_user_id_index" ON "maintenance_schedules" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "maintenance_schedules_user_id_vehicle_id_index" ON "maintenance_schedules" USING btree ("user_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "mechanic_locations_user_id_index" ON "mechanic_locations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "mechanic_locations_user_id_mechanic_id_index" ON "mechanic_locations" USING btree ("user_id","mechanic_id");--> statement-breakpoint
CREATE INDEX "mechanic_reviews_user_id_index" ON "mechanic_reviews" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "mechanic_reviews_user_id_mechanic_id_index" ON "mechanic_reviews" USING btree ("user_id","mechanic_id");--> statement-breakpoint
CREATE INDEX "mechanic_specialties_user_id_index" ON "mechanic_specialties" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "mechanic_specialties_user_id_mechanic_id_index" ON "mechanic_specialties" USING btree ("user_id","mechanic_id");--> statement-breakpoint
CREATE INDEX "mechanics_user_id_index" ON "mechanics" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "repair_details_user_id_index" ON "repair_details" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "repair_details_user_id_repair_order_id_index" ON "repair_details" USING btree ("user_id","repair_order_id");--> statement-breakpoint
CREATE INDEX "repair_orders_user_id_index" ON "repair_orders" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "repair_orders_user_id_vehicle_id_index" ON "repair_orders" USING btree ("user_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "repair_orders_user_id_mechanic_id_index" ON "repair_orders" USING btree ("user_id","mechanic_id");--> statement-breakpoint
CREATE INDEX "service_reminders_user_id_index" ON "service_reminders" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "service_reminders_user_id_maintenance_schedule_id_index" ON "service_reminders" USING btree ("user_id","maintenance_schedule_id");--> statement-breakpoint
CREATE INDEX "sessions_user_id_index" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_expires_at_index" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "spare_parts_user_id_index" ON "spare_parts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_settings_user_id_index" ON "user_settings" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "vehicle_documents_user_id_index" ON "vehicle_documents" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "vehicle_documents_user_id_vehicle_id_index" ON "vehicle_documents" USING btree ("user_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "vehicle_documents_user_id_expires_on_index" ON "vehicle_documents" USING btree ("user_id","expires_on");--> statement-breakpoint
CREATE INDEX "vehicle_odometer_logs_user_id_index" ON "vehicle_odometer_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "vehicle_odometer_logs_user_id_vehicle_id_index" ON "vehicle_odometer_logs" USING btree ("user_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "vehicle_odometer_logs_user_id_vehicle_id_recorded_at_index" ON "vehicle_odometer_logs" USING btree ("user_id","vehicle_id","recorded_at");--> statement-breakpoint
CREATE INDEX "vehicle_parts_user_id_index" ON "vehicle_parts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "vehicle_parts_user_id_vehicle_id_index" ON "vehicle_parts" USING btree ("user_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "vehicle_parts_user_id_spare_part_id_index" ON "vehicle_parts" USING btree ("user_id","spare_part_id");--> statement-breakpoint
CREATE INDEX "vehicle_parts_user_id_repair_order_id_index" ON "vehicle_parts" USING btree ("user_id","repair_order_id");--> statement-breakpoint
CREATE INDEX "vehicle_specs_user_id_index" ON "vehicle_specs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "vehicle_specs_user_id_vehicle_id_index" ON "vehicle_specs" USING btree ("user_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "vehicles_user_id_index" ON "vehicles" USING btree ("user_id");