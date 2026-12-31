ALTER TABLE "maintenance_records" ALTER COLUMN "type_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD COLUMN "custom_name" text;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_record_item_valid" CHECK ((
    ("maintenance_records"."type_id" is not null and "maintenance_records"."custom_name" is null)
    or ("maintenance_records"."type_id" is null and "maintenance_records"."custom_name" is not null and char_length(btrim("maintenance_records"."custom_name")) between 1 and 120)
  ));