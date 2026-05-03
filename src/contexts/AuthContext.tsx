import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface User {
  id: string;
  email: string;
  full_name: string;
  user_type: 'doctor' | 'admin' | 'secretary' | 'nurse' | 'clinic';
  is_admin: boolean;
  crm?: string;
  specialty?: string;
  phone?: string;
  cpf?: string;
  pix_key?: string;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, userType: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const initialLoadDone = useRef(false);

  const fetchUserProfile = async (userId: string): Promise<User | null> => {
    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    return userData as User | null;
  };

  useEffect(() => {
    let mounted = true;

    // Use onAuthStateChange as the single source of truth
    // It fires INITIAL_SESSION on first load, which replaces getSession()
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!mounted) return;

        setSession(newSession);

        if (newSession) {
          (async () => {
            const profile = await fetchUserProfile(newSession.user.id);
            if (mounted && profile) {
              setUser(profile);
            }
          })();
        } else {
          setUser(null);
        }

        // Mark initial load as done after first event
        if (!initialLoadDone.current) {
          initialLoadDone.current = true;
          if (mounted) setLoading(false);
        }
      }
    );

    return () => {
      mounted = false;
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string, userType: string) => {
    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (signUpError) throw signUpError;
    if (!authData.user) throw new Error('Falha ao criar usuario');

    const { error: profileError } = await supabase.from('users').insert({
      id: authData.user.id,
      email,
      full_name: fullName,
      user_type: userType,
      is_admin: false,
    });

    if (profileError) throw profileError;

    await supabase.from('wallets').insert({
      user_id: authData.user.id,
      balance_available: 0,
      balance_pending: 0,
      total_earned: 0,
    });
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    setSession(null);
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!user) throw new Error('Nenhum usuario autenticado');

    const { error } = await supabase
      .from('users')
      .update(data)
      .eq('id', user.id);

    if (error) throw error;

    setUser({ ...user, ...data });
  };

  return (
    <AuthContext.Provider value={{ session, user, loading, signUp, signIn, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return context;
}
