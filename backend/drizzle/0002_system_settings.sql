CREATE TABLE IF NOT EXISTS "app_config" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"measurement_prefix" varchar(20) DEFAULT 'HV' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "app_config_single_row" CHECK ("id" = 1)
);

INSERT INTO "app_config" ("id", "measurement_prefix")
VALUES (1, 'HV')
ON CONFLICT ("id") DO NOTHING;

ALTER TABLE "users" DROP COLUMN IF EXISTS "measurement_prefix";
