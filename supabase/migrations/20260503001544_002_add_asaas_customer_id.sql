/*
  # Add Asaas customer ID to users table

  1. Modified Tables
    - `users`: Added `asaas_customer_id` column (text, nullable)
      - Stores the Asaas customer ID for each user
      - Used to link users to their Asaas account for transfers and payments

  2. Security
    - No RLS changes needed (column is read/write by same policies)
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'asaas_customer_id'
  ) THEN
    ALTER TABLE users ADD COLUMN asaas_customer_id text;
  END IF;
END $$;
