/*
  # Create Core Healthcare SaaS Tables

  1. New Tables
    - `users`: Profiles de usuários (médicos, admin, secretárias)
    - `wallets`: Saldo e controle financeiro
    - `subscriptions`: Planos de assinatura
    - `patients`: CRM de pacientes
    - `documents`: Laudos, receitas, atestados
    - `payments`: Histórico de pagamentos
    - `withdrawals`: Histórico de saques
    - `ai_logs`: Auditoria de uso de IA

  2. Security
    - Enable RLS em todas as tabelas
    - Admin pode editar próprio saldo
    - Usuários normais acessam apenas seus dados
    - Audit trail completo

  3. Key Features
    - Wallets com saldo disponível e pendente
    - Subscriptions com status
    - Documents com versionamento
    - Payments com integração AbacatePay
    - Withdrawals com status de saque
*/

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  user_type text NOT NULL CHECK (user_type IN ('doctor', 'admin', 'secretary', 'nurse', 'clinic')),
  is_admin boolean DEFAULT false,
  crm text,
  specialty text,
  phone text,
  cpf text UNIQUE,
  pix_key text,
  profile_photo_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR is_admin = true);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Wallets table
CREATE TABLE IF NOT EXISTS wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  balance_available decimal(12, 2) DEFAULT 0,
  balance_pending decimal(12, 2) DEFAULT 0,
  total_earned decimal(12, 2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own wallet"
  ON wallets FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "Only admin can edit balance"
  ON wallets FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true AND id = user_id)
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true AND id = user_id)
  );

-- Subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_name text NOT NULL,
  plan_type text NOT NULL CHECK (plan_type IN ('individual', 'clinic', 'enterprise')),
  price_monthly decimal(12, 2) NOT NULL,
  status text NOT NULL CHECK (status IN ('active', 'cancelled', 'paused')) DEFAULT 'active',
  billing_date date,
  next_billing_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true));

-- Patients table
CREATE TABLE IF NOT EXISTS patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text,
  phone text,
  cpf text,
  date_of_birth date,
  gender text,
  address text,
  notes text,
  risk_flags text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view own patients"
  ON patients FOR SELECT
  TO authenticated
  USING (doctor_id = auth.uid() OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Doctors can insert patients"
  ON patients FOR INSERT
  TO authenticated
  WITH CHECK (doctor_id = auth.uid());

-- Documents table (Laudos, Receitas, Atestados)
CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  document_type text NOT NULL CHECK (document_type IN ('laudo', 'receita', 'atestado', 'encaminhamento')),
  title text NOT NULL,
  content text NOT NULL,
  ai_generated boolean DEFAULT false,
  ai_summary text,
  version integer DEFAULT 1,
  status text NOT NULL CHECK (status IN ('draft', 'signed', 'archived')) DEFAULT 'draft',
  signature_date timestamptz,
  signature_hash text,
  qr_code_url text,
  pdf_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view own documents"
  ON documents FOR SELECT
  TO authenticated
  USING (doctor_id = auth.uid() OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "Doctors can insert documents"
  ON documents FOR INSERT
  TO authenticated
  WITH CHECK (doctor_id = auth.uid());

-- Payments table (AbacatePay integration)
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES subscriptions(id),
  amount decimal(12, 2) NOT NULL,
  payment_method text NOT NULL DEFAULT 'pix',
  status text NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'expired')) DEFAULT 'pending',
  abacatepay_id text,
  qr_code text,
  qr_code_url text,
  customer_name text,
  customer_email text,
  customer_phone text,
  customer_cpf text,
  due_date date,
  paid_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own payments"
  ON payments FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true));

-- Withdrawals table (Sistema de saque)
CREATE TABLE IF NOT EXISTS withdrawals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount decimal(12, 2) NOT NULL,
  pix_key text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed')) DEFAULT 'pending',
  asaas_transfer_id text,
  error_message text,
  admin_notes text,
  requested_at timestamptz DEFAULT now(),
  processed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE withdrawals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own withdrawals"
  ON withdrawals FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true));

-- AI Logs table (Auditoria)
CREATE TABLE IF NOT EXISTS ai_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_id uuid REFERENCES documents(id),
  action text NOT NULL,
  ai_model text,
  prompt_tokens integer,
  completion_tokens integer,
  cost decimal(12, 4),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ai_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own AI logs"
  ON ai_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true));

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_admin ON users(is_admin);
CREATE INDEX IF NOT EXISTS idx_wallets_user ON wallets(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_patients_doctor ON patients(doctor_id);
CREATE INDEX IF NOT EXISTS idx_documents_doctor ON documents(doctor_id);
CREATE INDEX IF NOT EXISTS idx_documents_patient ON documents(patient_id);
CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_user ON withdrawals(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_logs_user ON ai_logs(user_id);
