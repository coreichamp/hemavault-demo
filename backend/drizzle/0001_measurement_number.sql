ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "measurement_prefix" varchar(20) DEFAULT 'HV' NOT NULL;

ALTER TABLE "measurements" ADD COLUMN IF NOT EXISTS "sequence_no" integer;

-- Backfill sequence_no for existing measurements (ordered by created_at per user)
WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at) AS rn
  FROM measurements
)
UPDATE measurements SET sequence_no = numbered.rn
FROM numbered WHERE measurements.id = numbered.id;

ALTER TABLE "measurements" ALTER COLUMN "sequence_no" SET NOT NULL;
