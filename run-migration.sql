-- Run this SQL command on your PostgreSQL database to add the missing column
-- This will be applied automatically when the server restarts, but you can run it manually now

ALTER TABLE "custom_flow_template" 
ADD COLUMN IF NOT EXISTS "oneTimePurchasePrice" numeric(10,2);

