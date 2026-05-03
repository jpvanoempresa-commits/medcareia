import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Mail, Lock, User, AlertCircle, Eye, EyeOff, Phone, CreditCard } from 'lucide-react';

function validateCPF(cpf: string): boolean {
  const cleaned = cpf.replace(/\D/g, '');
  if (cleaned.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cleaned)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(cleaned[i]) * (10 - i);
  let remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== parseInt(cleaned[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(cleaned[i]) * (11 - i);
  remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== parseInt(cleaned[10])) return false;

  return true;
}

function validatePhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length >= 10 && cleaned.length <= 11;
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (password.length < 8) errors.push('Minimo 8 caracteres');
  if (!/[A-Z]/.test(password)) errors.push('Pelo menos 1 letra maiuscula');
  if (!/[a-z]/.test(password)) errors.push('Pelo menos 1 letra minuscula');
  if (!/[0-9]/.test(password)) errors.push('Pelo menos 1 numero');
  return { valid: errors.length === 0, errors };
}

function formatCPF(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [userType, setUserType] = useState('doctor');
  const [phone, setPhone] = useState('');
  const [cpf, setCpf] = useState('');
  const [crm, setCrm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const { signIn, signUp } = useAuth();

  const passwordValidation = validatePassword(password);

  const validateForm = (): string | null => {
    if (!validateEmail(email)) return 'Email invalido';

    if (!isLogin) {
      if (!fullName.trim() || fullName.trim().length < 3) return 'Nome completo e obrigatorio (minimo 3 caracteres)';
      if (!validateCPF(cpf)) return 'CPF invalido';
      if (!validatePhone(phone)) return 'Telefone invalido (DDD + numero)';
      if (!passwordValidation.valid) return 'Senha nao atende aos requisitos';
      if ((userType === 'doctor' || userType === 'nurse') && !crm.trim()) return 'CRM/Coren e obrigatorio para medicos e enfermeiros';
    }

    if (!password) return 'Senha e obrigatoria';
    if (password.length < 6) return 'Senha deve ter no minimo 6 caracteres';

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        await signIn(email, password);
        // AuthContext + App.tsx handle redirect automatically
      } else {
        await signUp(email, password, fullName, userType);
        // Update profile with additional data
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('users').update({
            phone: phone.replace(/\D/g, ''),
            cpf: cpf.replace(/\D/g, ''),
            crm: crm || null,
          }).eq('id', session.user.id);
        }
        // AuthContext + App.tsx handle redirect automatically
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao autenticar';
      if (msg.includes('Invalid login')) setError('Email ou senha incorretos');
      else if (msg.includes('already registered')) setError('Este email ja esta cadastrado');
      else if (msg.includes('Password should be')) setError('Senha deve ter pelo menos 6 caracteres');
      else if (msg.includes('rate limit')) setError('Muitas tentativas. Aguarde um momento.');
      else setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 overflow-hidden">
          {/* Header */}
          <div className="text-center pt-8 pb-6 px-8 bg-gradient-to-b from-slate-800 to-slate-800/50">
            <div className="w-14 h-14 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">M</span>
            </div>
            <h1 className="text-2xl font-bold text-white mb-1">MediCare AI</h1>
            <p className="text-slate-400 text-sm">{isLogin ? 'Acesse sua conta' : 'Crie sua conta'}</p>
          </div>

          <div className="p-8 pt-4">
            {error && (
              <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex gap-3">
                <AlertCircle className="text-red-500 flex-shrink-0 w-5 h-5 mt-0.5" />
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      Nome completo
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        onBlur={() => markTouched('fullName')}
                        className={`w-full pl-10 pr-4 py-2 bg-slate-700 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
                          touched.fullName && fullName.trim().length < 3 ? 'border-red-500' : 'border-slate-600'
                        }`}
                        placeholder="Seu nome completo"
                      />
                    </div>
                    {touched.fullName && fullName.trim().length < 3 && fullName.length > 0 && (
                      <p className="text-red-400 text-xs mt-1">Minimo 3 caracteres</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      CPF
                    </label>
                    <div className="relative">
                      <CreditCard className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        value={cpf}
                        onChange={(e) => setCpf(formatCPF(e.target.value))}
                        onBlur={() => markTouched('cpf')}
                        className={`w-full pl-10 pr-4 py-2 bg-slate-700 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
                          touched.cpf && cpf.replace(/\D/g, '').length === 11 && !validateCPF(cpf) ? 'border-red-500' : 'border-slate-600'
                        }`}
                        placeholder="000.000.000-00"
                        maxLength={14}
                      />
                    </div>
                    {touched.cpf && cpf.replace(/\D/g, '').length === 11 && !validateCPF(cpf) && (
                      <p className="text-red-400 text-xs mt-1">CPF invalido</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      Telefone
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(formatPhone(e.target.value))}
                        onBlur={() => markTouched('phone')}
                        className={`w-full pl-10 pr-4 py-2 bg-slate-700 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
                          touched.phone && phone.replace(/\D/g, '').length >= 1 && !validatePhone(phone) ? 'border-red-500' : 'border-slate-600'
                        }`}
                        placeholder="(11) 99999-9999"
                        maxLength={15}
                      />
                    </div>
                    {touched.phone && phone.replace(/\D/g, '').length >= 1 && !validatePhone(phone) && (
                      <p className="text-red-400 text-xs mt-1">Telefone invalido</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      Tipo de usuario
                    </label>
                    <select
                      value={userType}
                      onChange={(e) => setUserType(e.target.value)}
                      className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    >
                      <option value="doctor">Medico</option>
                      <option value="secretary">Secretaria</option>
                      <option value="nurse">Enfermeira</option>
                      <option value="clinic">Clinica</option>
                    </select>
                  </div>

                  {(userType === 'doctor' || userType === 'nurse') && (
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1.5">
                        {userType === 'doctor' ? 'CRM' : 'Coren'}
                      </label>
                      <input
                        type="text"
                        value={crm}
                        onChange={(e) => setCrm(e.target.value)}
                        onBlur={() => markTouched('crm')}
                        className={`w-full px-4 py-2 bg-slate-700 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
                          touched.crm && !crm.trim() ? 'border-red-500' : 'border-slate-600'
                        }`}
                        placeholder={userType === 'doctor' ? 'CRM-SP 123456' : 'Coren-SP 123456'}
                      />
                      {touched.crm && !crm.trim() && (
                        <p className="text-red-400 text-xs mt-1">
                          {userType === 'doctor' ? 'CRM' : 'Coren'} e obrigatorio
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => markTouched('email')}
                    className={`w-full pl-10 pr-4 py-2 bg-slate-700 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
                      touched.email && email && !validateEmail(email) ? 'border-red-500' : 'border-slate-600'
                    }`}
                    placeholder="seu@email.com"
                  />
                </div>
                {touched.email && email && !validateEmail(email) && (
                  <p className="text-red-400 text-xs mt-1">Email invalido</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => markTouched('password')}
                    className={`w-full pl-10 pr-10 py-2 bg-slate-700 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
                      touched.password && password && !validatePassword(password).valid && !isLogin ? 'border-red-500' : 'border-slate-600'
                    }`}
                    placeholder="Sua senha"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {!isLogin && password && (
                  <div className="mt-2 space-y-1">
                    {[
                      { check: password.length >= 8, label: 'Minimo 8 caracteres' },
                      { check: /[A-Z]/.test(password), label: '1 letra maiuscula' },
                      { check: /[a-z]/.test(password), label: '1 letra minuscula' },
                      { check: /[0-9]/.test(password), label: '1 numero' },
                    ].map((req) => (
                      <p key={req.label} className={`text-xs flex items-center gap-1.5 ${req.check ? 'text-green-400' : 'text-slate-500'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${req.check ? 'bg-green-400' : 'bg-slate-600'}`}></span>
                        {req.label}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white font-semibold rounded-lg transition disabled:cursor-not-allowed shadow-lg shadow-blue-600/20"
              >
                {loading ? 'Processando...' : isLogin ? 'Entrar' : 'Criar conta'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-slate-400 text-sm">
                {isLogin ? 'Nao tem conta? ' : 'Ja tem conta? '}
                <button
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setError('');
                    setTouched({});
                  }}
                  className="text-blue-400 hover:text-blue-300 font-semibold transition"
                >
                  {isLogin ? 'Criar uma' : 'Fazer login'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
