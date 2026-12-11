-- Custom PostgreSQL partial unique index for nullable Owner.mobile.
-- Append to the initial migration after generating it with `prisma migrate dev --create-only`.
CREATE UNIQUE INDEX IF NOT EXISTS "uq_owner_mobile_not_null"
ON "Owner" ("mobile")
WHERE "mobile" IS NOT NULL;
