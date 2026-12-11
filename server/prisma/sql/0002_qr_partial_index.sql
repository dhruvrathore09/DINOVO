-- Enforce strictly ONE active QR token per table at the PostgreSQL database level.
CREATE UNIQUE INDEX IF NOT EXISTS "uq_active_qr_token_per_table"
ON "QrToken" ("restaurantId", "tableId")
WHERE "isActive" = true;
