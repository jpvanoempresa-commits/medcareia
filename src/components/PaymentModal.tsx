import { useState } from 'react';
import { X, AlertCircle, Check, Copy, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  subscriptionId?: string;
  onSuccess: () => void;
}

export function PaymentModal({
  isOpen,
  onClose,
  amount,
  subscriptionId,
  onSuccess,
}: PaymentModalProps) {
  const [step, setStep] = useState<'form' | 'qrcode' | 'success'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [qrCodeImage, setQrCodeImage] = useState('');
  const [qrCodePayload, setQrCodePayload] = useState('');
  const [copied, setCopied] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    cpf: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Client-side validation
    if (!formData.name.trim() || formData.name.trim().length < 3) {
      setError('Nome completo e obrigatorio (minimo 3 caracteres)');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Email invalido');
      return;
    }

    const cpf = formData.cpf.replace(/\D/g, '');
    if (cpf.length !== 11) {
      setError('CPF deve ter 11 digitos');
      return;
    }

    const phone = formData.phone.replace(/\D/g, '');
    if (phone.length < 10) {
      setError('Telefone invalido (DDD + numero)');
      return;
    }

    setLoading(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) throw new Error('Usuario nao autenticado');

      // Call edge function to create PIX payment via Asaas
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

      const response = await fetch(
        `${supabaseUrl}/functions/v1/create_pix_payment`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount,
            customer_name: formData.name,
            customer_email: formData.email,
            customer_phone: phone,
            customer_cpf: cpf,
            subscription_id: subscriptionId,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Falha ao gerar QR code');
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Erro ao processar pagamento');
      }

      // Save payment to database
      const { error: dbError } = await supabase.from('payments').insert({
        user_id: session.user.id,
        subscription_id: subscriptionId,
        amount,
        payment_method: 'pix',
        status: 'pending',
        asaas_payment_id: data.data.asaas_payment_id,
        qr_code: data.data.qr_code_payload,
        qr_code_url: data.data.qr_code_image,
        customer_name: formData.name,
        customer_email: formData.email,
        customer_phone: phone,
        customer_cpf: cpf,
      });

      if (dbError) throw dbError;

      setQrCodeImage(data.data.qr_code_image);
      setQrCodePayload(data.data.qr_code_payload);
      setStep('qrcode');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar pagamento');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(qrCodePayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleSuccess = () => {
    setStep('success');
    setTimeout(() => {
      onSuccess();
      onClose();
      setStep('form');
      setFormData({ name: '', email: '', phone: '', cpf: '' });
    }, 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">
            {step === 'form' && 'Dados de Pagamento'}
            {step === 'qrcode' && 'QR Code PIX'}
            {step === 'success' && 'Pagamento Realizado'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome completo
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="Joao Silva"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="joao@email.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Telefone
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  placeholder="(11) 99999-9999"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  CPF
                </label>
                <input
                  type="text"
                  name="cpf"
                  value={formData.cpf}
                  onChange={handleChange}
                  required
                  placeholder="123.456.789-00"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>

              <div className="pt-2">
                <div className="bg-blue-50 p-4 rounded-lg mb-4">
                  <p className="text-sm text-blue-700 mb-1">Valor do pagamento</p>
                  <p className="text-2xl font-bold text-blue-900">
                    R$ {amount.toFixed(2)}
                  </p>
                  <p className="text-xs text-blue-600 mt-1">Processado via Asaas</p>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition disabled:cursor-not-allowed shadow-sm"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Gerando QR Code...
                    </span>
                  ) : (
                    'Gerar QR Code PIX'
                  )}
                </button>
              </div>
            </form>
          )}

          {step === 'qrcode' && (
            <div className="space-y-4">
              <div className="bg-gray-50 p-6 rounded-lg text-center">
                <p className="text-sm text-gray-600 mb-4">
                  Escaneie o QR Code ou copie o codigo PIX abaixo:
                </p>

                {qrCodeImage ? (
                  <div className="bg-white p-4 rounded-lg border border-gray-200 mb-4 inline-block">
                    <img
                      src={`data:image/png;base64,${qrCodeImage}`}
                      alt="QR Code PIX"
                      className="w-48 h-48 mx-auto"
                    />
                  </div>
                ) : (
                  <div className="bg-white p-6 rounded-lg border border-gray-200 mb-4">
                    <p className="text-gray-500 text-sm">QR Code gerado</p>
                  </div>
                )}

                {qrCodePayload && (
                  <div className="bg-white p-3 rounded-lg border border-gray-200 mt-3">
                    <p className="text-xs text-gray-500 mb-1">Codigo copia e cola:</p>
                    <p className="text-xs text-gray-700 font-mono break-all select-all">
                      {qrCodePayload.substring(0, 60)}...
                    </p>
                  </div>
                )}
              </div>

              {qrCodePayload && (
                <button
                  onClick={copyToClipboard}
                  className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-900 font-semibold rounded-lg transition flex items-center justify-center gap-2"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-green-600" />
                      <span className="text-green-600">Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copiar codigo PIX
                    </>
                  )}
                </button>
              )}

              <button
                onClick={handleSuccess}
                className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition shadow-sm"
              >
                Ja realizei o pagamento
              </button>
            </div>
          )}

          {step === 'success' && (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                Pagamento confirmado!
              </h3>
              <p className="text-gray-600">
                Sua assinatura foi ativada com sucesso.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
