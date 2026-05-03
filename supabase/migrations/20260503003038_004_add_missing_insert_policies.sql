/*
  # Add missing INSERT policies for signup flow

  1. Security Changes
    - `users`: Add INSERT policy so users can create their own profile on signup
    - `wallets`: Add INSERT policy so users can create their own wallet on signup
    - `payments`: Add INSERT policy so users can create their own payments
    - `withdrawals`: Add INSERT policy so users can create their own withdrawals

  2. Important Notes
    1. Users can only INSERT their own row (auth.uid() = id)
    2. Wallets can only be created for the authenticated user
    3. Payments can only be created by the user themselves
    4. Withdrawals can only be created by the user themselves
    5. These policies are required for the signup flow to work
*/

-- Users: allow inserting own profile on signup
CREATE POLICY "Users can insert own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Also allow unauthenticated inserts via service role (for edge functions)
-- Note: service_role key bypasses RLS, so this is mainly for client-side signup

-- Wallets: allow inserting own wallet on signup
CREATE POLICY "Users can insert own wallet"
  ON wallets FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Payments: allow inserting own payments
CREATE POLICY "Users can insert own payments"
  ON payments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Withdrawals: allow inserting own withdrawals
CREATE POLICY "Users can insert own withdrawals"
  ON withdrawals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);
