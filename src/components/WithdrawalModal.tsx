import { useState } from 'react';
import { X, AlertCircle, Check, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface WithdrawalModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableBalance: number;
  onSuccess: () => void;
}

type PixKeyType = 'CPF' | 'CNPJ' | 'EMAIL' | 'PHONE' | 'EVP';

function detectPixKeyType(key: string): PixKeyType {
  const cleaned = key.replace(/\D/g, '');
  if (cleaned.length === 11 && /^\d{11}$/.test(cleaned)) return 'CPF';
  if (cleaned.length === 14 && /^\d{14}$/.test(cleaned)) return 'CNPJ';
  if (cleaned.length >= 10 && cleaned.length <= 11 && /^(\d{2})9?\d{8}$/.test(cleaned)) return 'PHONE';
  if (key.includes('@')) return 'EMAIL';
  return 'EVP';
}

function formatPixKeyType(type: PixKeyType): string {
  const labels: Record<PixKeyType, string> = {
    CPF: 'CPF',
    CNPJ: 'CNPJ',
    EMAIL: 'E-mail',
    PHONE: 'Telefone',
    EVP: 'Chave aleatoria',
  };
  return labels[type];
}

export function WithdrawalModal({
  isOpen,
  onClose,
  availableBalance,
  onSuccess,
}: WithdrawalModalProps) {
  const [step, setStep] = useState<'form' | 'confirm' | 'processing' | 'success' | 'error'>('form');
  const [amount, setAmount] = useState('');
  const [pixKey, setPixKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [withdrawalResult, setWithdrawalResult] = useState<any>(null);

  const detectedType = pixKey ? detectPixKeyType(pixKey) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const amountNum = parseFloat(amount);

    if (amountNum < 10) {
      setError('Valor minimo de saque e R$ 10,00');
      return;
    }

    if (amountNum > availableBalance) {
      setError('Saldo insuficiente');
      return;
    }

    if (!pixKey.trim()) {
      setError('Chave PIX e obrigatoria');
      return;
    }

    setStep('confirm');
  };

  const handleConfirm = async () => {
    setLoading(true);
    setError('');
    setStep('processing');

    try {
      const amountNum = parseFloat(amount);
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) throw new Error('Usuario nao autenticado');

      // 1. Deduct balance immediately (prevent double-spend)
      const { data: wallet } = await supabase
        .from('wallets')
        .select('balance_available')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (!wallet) throw new Error('Carteira nao encontrada');

      if (wallet.balance_available < amountNum) {
        throw new Error('Saldo insuficiente');
      }

      const { error: walletError } = await supabase
        .from('wallets')
        .update({
          balance_available: Math.max(0, wallet.balance_available - amountNum),
        })
        .eq('user_id', session.user.id);

      if (walletError) throw walletError;

      // 2. Create withdrawal record
      const { data: withdrawal, error: withdrawError } = await supabase
        .from('withdrawals')
        .insert({
          user_id: session.user.id,
          amount: amountNum,
          pix_key: pixKey,
          status: 'pending',
        })
        .select()
        .maybeSingle();

      if (withdrawError) {
        // Refund balance if withdrawal creation fails
        await supabase
          .from('wallets')
          .update({ balance_available: wallet.balance_available })
          .eq('user_id', session.user.id);
        throw withdrawError;
      }

      if (!withdrawal) throw new Error('Falha ao criar saque');

      // 3. Call edge function to process withdrawal via Asaas
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

      const response = await fetch(
        `${supabaseUrl}/functions/v1/process_withdrawal`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            withdrawalId: withdrawal.id,
          }),
        }
      );

      const data = await response.json();

      if (!data.success) {
        // The edge function already handles refund on failure
        throw new Error(data.error || 'Erro ao processar saque via Asaas');
      }

      setWithdrawalResult(data.data);
      setStep('success');

      setTimeout(() => {
        onSuccess();
        setStep('form');
        setAmount('');
        setPixKey('');
        setWithdrawalResult(null);
        onClose();
      }, 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar saque');
      setStep('error');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (step !== 'processing') {
      setStep('form');
      setAmount('');
      setPixKey('');
      setError('');
      setWithdrawalResult(null);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">
            {step === 'form' && 'Solicitar Saque'}
            {step === 'confirm' && 'Confirmar Saque'}
            {step === 'processing' && 'Processando Saque'}
            {step === 'success' && 'Saque Realizado'}
            {step === 'error' && 'Erro no Saque'}
          </h2>
          {step !== 'processing' && (
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-6">
          {step === 'form' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-xl">
                <p className="text-sm text-blue-700 mb-1">Saldo disponivel</p>
                <p className="text-3xl font-bold text-blue-900">
                  R$ {availableBalance.toFixed(2)}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Valor do saque (minimo R$ 10,00)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-500 font-semibold text-sm">
                    R$
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="10"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    placeholder="0,00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Chave PIX
                </label>
                <input
                  type="text"
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="CPF, CNPJ, email, telefone ou chave aleatoria"
                />
                {detectedType && (
                  <p className="mt-1 text-xs text-gray-500">
                    Tipo detectado: <span className="font-semibold text-blue-600">{formatPixKeyType(detectedType)}</span>
                  </p>
                )}
              </div>

              <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
                <p className="text-xs text-amber-800">
                  O saque sera processado via PIX pelo Asaas. A transferencia e instantanea para chaves PIX validas.
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition shadow-sm"
              >
                Continuar
              </button>
            </form>
          )}

          {step === 'confirm' && (
            <div className="space-y-4">
              <div className="bg-gray-50 p-5 rounded-xl space-y-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Valor</p>
                  <p className="text-3xl font-bold text-gray-900">
                    R$ {parseFloat(amount).toFixed(2)}
                  </p>
                </div>
                <div className="border-t border-gray-200 pt-3">
                  <p className="text-sm text-gray-500 mb-1">Chave PIX</p>
                  <p className="text-gray-900 font-mono break-all text-sm">{pixKey}</p>
                  {detectedType && (
                    <p className="text-xs text-gray-400 mt-1">
                      Tipo: {formatPixKeyType(detectedType)}
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex gap-2">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <p className="text-sm text-amber-800">
                  Ao confirmar, o valor sera deduzido do seu saldo e a transferencia PIX sera enviada via Asaas.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setStep('form');
                    setError('');
                  }}
                  disabled={loading}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-900 font-semibold rounded-lg transition disabled:opacity-50"
                >
                  Voltar
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={loading}
                  className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold rounded-lg transition disabled:cursor-not-allowed shadow-sm"
                >
                  Confirmar Saque
                </button>
              </div>
            </div>
          )}

          {step === 'processing' && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                Processando saque...
              </h3>
              <p className="text-gray-500 text-sm">
                Enviando transferencia PIX via Asaas. Aguarde.
              </p>
            </div>
          )}

          {step === 'success' && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                Saque realizado com sucesso!
              </h3>
              <p className="text-gray-500 text-sm mb-4">
                A transferencia PIX foi enviada via Asaas.
              </p>
              {withdrawalResult && (
                <div className="bg-green-50 p-3 rounded-lg text-left text-xs space-y-1">
                  <p className="text-green-800">
                    <span className="font-semibold">ID Asaas:</span> {withdrawalResult.asaas_transfer_id}
                  </p>
                  <p className="text-green-800">
                    <span className="font-semibold">Tipo PIX:</span> {withdrawalResult.pix_key_type}
                  </p>
                  <p className="text-green-800">
                    <span className="font-semibold">Valor:</span> R$ {withdrawalResult.amount?.toFixed(2)}
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 'error' && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                Erro ao processar saque
              </h3>
              <p className="text-gray-500 text-sm mb-4">{error}</p>
              <p className="text-gray-400 text-xs mb-4">
                Seu saldo foi restaurado. Tente novamente.
              </p>
              <button
                onClick={() => {
                  setStep('form');
                  setError('');
                }}
                className="px-6 py-2 bg-gray-100 hover:bg-gray-200 text-gray-900 font-semibold rounded-lg transition"
              >
                Tentar novamente
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
