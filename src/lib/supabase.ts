import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          user_type: 'doctor' | 'admin' | 'secretary' | 'nurse' | 'clinic';
          is_admin: boolean;
          crm: string | null;
          specialty: string | null;
          phone: string | null;
          cpf: string | null;
          pix_key: string | null;
          profile_photo_url: string | null;
          asaas_customer_id: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      wallets: {
        Row: {
          id: string;
          user_id: string;
          balance_available: number;
          balance_pending: number;
          total_earned: number;
          created_at: string;
          updated_at: string;
        };
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          plan_name: string;
          plan_type: 'individual' | 'clinic' | 'enterprise';
          price_monthly: number;
          status: 'active' | 'cancelled' | 'paused';
          billing_date: string | null;
          next_billing_date: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          subscription_id: string | null;
          amount: number;
          payment_method: string;
          status: 'pending' | 'completed' | 'failed' | 'expired';
          asaas_payment_id: string | null;
          qr_code: string | null;
          qr_code_url: string | null;
          customer_name: string | null;
          customer_email: string | null;
          customer_phone: string | null;
          customer_cpf: string | null;
          due_date: string | null;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      withdrawals: {
        Row: {
          id: string;
          user_id: string;
          amount: number;
          pix_key: string;
          status: 'pending' | 'processing' | 'completed' | 'failed';
          asaas_transfer_id: string | null;
          error_message: string | null;
          admin_notes: string | null;
          requested_at: string;
          processed_at: string | null;
          created_at: string;
          updated_at: string;
        };
      };
    };
  };
};
