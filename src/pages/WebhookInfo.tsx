import { Copy, Check } from 'lucide-react';
import { useState } from 'react';

export function WebhookInfo() {
  const [copied, setCopied] = useState(false);

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const webhookUrl = `${supabaseUrl}/functions/v1/asaas_webhook`;

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-8">
          <h1 className="text-3xl font-bold text-white mb-6">
            Configuracao de Webhook Asaas
          </h1>

          <div className="space-y-8">
            <div className="bg-blue-500/10 border border-blue-500/20 p-6 rounded-lg">
              <h2 className="text-lg font-semibold text-blue-300 mb-3">
                URL do Webhook
              </h2>
              <div className="flex items-center gap-3 bg-slate-900 p-4 rounded-lg">
                <code className="text-green-400 font-mono text-sm flex-1 break-all">
                  {webhookUrl}
                </code>
                <button
                  onClick={copyToClipboard}
                  className="flex-shrink-0 p-2 hover:bg-slate-700 rounded transition"
                >
                  {copied ? (
                    <Check className="w-5 h-5 text-green-400" />
                  ) : (
                    <Copy className="w-5 h-5 text-slate-400" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-white">
                Instrucoes de Configuracao
              </h2>

              <ol className="space-y-4">
                <li className="flex gap-4">
                  <span className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-semibold">
                    1
                  </span>
                  <div>
                    <p className="text-white font-semibold">Acesse o painel do Asaas</p>
                    <p className="text-slate-400 text-sm mt-1">
                      Faca login em{' '}
                      <a
                        href="https://asaas.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300"
                      >
                        asaas.com
                      </a>
                    </p>
                  </div>
                </li>

                <li className="flex gap-4">
                  <span className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-semibold">
                    2
                  </span>
                  <div>
                    <p className="text-white font-semibold">Configuracoes → Integracoes → Webhooks</p>
                    <p className="text-slate-400 text-sm mt-1">
                      Procure pela secao de Webhooks ou Notificacoes
                    </p>
                  </div>
                </li>

                <li className="flex gap-4">
                  <span className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-semibold">
                    3
                  </span>
                  <div>
                    <p className="text-white font-semibold">Adicione um novo webhook</p>
                    <p className="text-slate-400 text-sm mt-1">Cole a URL acima</p>
                  </div>
                </li>

                <li className="flex gap-4">
                  <span className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-semibold">
                    4
                  </span>
                  <div>
                    <p className="text-white font-semibold">Selecione os eventos</p>
                    <p className="text-slate-400 text-sm mt-1 mb-2">Eventos de pagamento:</p>
                    <ul className="text-slate-400 text-sm ml-4 space-y-1">
                      <li>PAYMENT_CONFIRMED (Pagamento confirmado)</li>
                      <li>PAYMENT_RECEIVED (Pagamento recebido)</li>
                    </ul>
                    <p className="text-slate-400 text-sm mt-3 mb-2">Eventos de transferencia (saques):</p>
                    <ul className="text-slate-400 text-sm ml-4 space-y-1">
                      <li>TRANSFER_CONFIRMED (Transferencia confirmada)</li>
                      <li>TRANSFER_FAILED (Transferencia falhou)</li>
                      <li>TRANSFER_CANCELLED (Transferencia cancelada)</li>
                      <li>TRANSFER_CREDITED (Transferencia creditada)</li>
                    </ul>
                  </div>
                </li>

                <li className="flex gap-4">
                  <span className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-semibold">
                    5
                  </span>
                  <div>
                    <p className="text-white font-semibold">Salve as alteracoes</p>
                  </div>
                </li>
              </ol>
            </div>

            <div className="bg-green-500/10 border border-green-500/20 p-6 rounded-lg">
              <h2 className="text-lg font-semibold text-green-300 mb-3">
                O que acontece depois?
              </h2>
              <ul className="space-y-2 text-slate-300 text-sm">
                <li>Quando um pagamento PIX e confirmado, o Asaas envia webhook</li>
                <li>O sistema atualiza automaticamente o saldo do usuario</li>
                <li>A assinatura e ativada se aplicavel</li>
                <li>Quando uma transferencia (saque) muda de status, o webhook atualiza</li>
                <li>Se um saque falhar, o saldo e devolvido automaticamente</li>
              </ul>
            </div>

            <div className="bg-amber-500/10 border border-amber-500/20 p-6 rounded-lg">
              <h2 className="text-lg font-semibold text-amber-300 mb-3">
                Ambiente de Producao
              </h2>
              <p className="text-slate-300 text-sm">
                Certifique-se de usar suas credenciais de producao do Asaas.
                Use as credenciais de sandbox apenas para desenvolvimento.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
