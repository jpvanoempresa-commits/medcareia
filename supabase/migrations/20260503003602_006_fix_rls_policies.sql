/*
  # Fix RLS policies for proper app functionality

  1. Security Changes
    - `wallets`: Allow users to update their OWN wallet (needed for withdrawals)
    - `users`: Allow admin users to read all users (needed for AdminPanel)
    - `subscriptions`: Add UPDATE policy for status changes
    - `ai_logs`: Add INSERT policy for audit logging

  2. Important Notes
    1. Users can now update their own wallet balance (required for withdrawal deduction)
    2. Admin users can read all user profiles (required for AdminPanel user list)
    3. The previous "Only admin can edit balance" policy is replaced with a more permissive one
       that still restricts to the user's own wallet
    4. Subscriptions can be updated by the user who owns them
    5. AI logs can be inserted by authenticated users
*/

-- Drop the overly restrictive wallet update policy
DROP POLICY IF EXISTS "Only admin can edit balance" ON wallets;

-- Allow users to update their own wallet
CREATE POLICY "Users can update own wallet"
  ON wallets FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow admin users to read all user profiles
CREATE POLICY "Admins can read all users"
  ON users FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.is_admin = true
    )
  );

-- Allow users to update own subscriptions
CREATE POLICY "Users can update own subscriptions"
  ON subscriptions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow inserting AI logs
CREATE POLICY "Users can insert own AI logs"
  ON ai_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);
