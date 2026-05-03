/*
  # Add Asaas payment ID to payments table

  1. Modified Tables
    - `payments`: Added `asaas_payment_id` column (text, nullable)
      - Stores the Asaas payment ID for PIX charges
      - Used alongside existing abacatepay_id for backward compatibility

  2. Notes
    - Keeping abacatepay_id column for backward compatibility with existing records
    - New payments will use asaas_payment_id
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payments' AND column_name = 'asaas_payment_id'
  ) THEN
    ALTER TABLE payments ADD COLUMN asaas_payment_id text;
  END IF;
END $$;
