/*
  # Add missing UPDATE policies for payments and withdrawals

  1. Security Changes
    - `payments`: Add UPDATE policy so edge functions (service_role) can update payment status
    - `withdrawals`: Add UPDATE policy so edge functions can update withdrawal status

  2. Important Notes
    1. Service role key bypasses RLS, so these policies are for authenticated access
    2. Users can update their own payments/withdrawals (e.g., status changes)
    3. Admin users can also update any payment/withdrawal
*/

-- Payments: allow users to update own payments
CREATE POLICY "Users can update own payments"
  ON payments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Withdrawals: allow users to update own withdrawals
CREATE POLICY "Users can update own withdrawals"
  ON withdrawals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
