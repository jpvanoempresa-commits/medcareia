import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { PaymentModal } from '../components/PaymentModal';
import { WithdrawalModal } from '../components/WithdrawalModal';
import {
  LogOut,
  Wallet,
  Download,
  Plus,
  CreditCard,
  FileText,
  Users,
  Settings,
  RefreshCw,
  ArrowUpRight,
  Shield,
  TrendingUp,
} from 'lucide-react';

interface Wallet {
  balance_available: number;
  balance_pending: number;
  total_earned: number;
}

interface Subscription {
  id: string;
  plan_name: string;
  plan_type: string;
  price_monthly: number;
  status: string;
  next_billing_date: string | null;
}

interface Withdrawal {
  id: string;
  amount: number;
  status: string;
  pix_key: string;
  asaas_transfer_id: string | null;
  requested_at: string;
  processed_at: string | null;
}

export function Dashboard() {
  const { user, signOut } = useAuth();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'subscriptions' | 'withdrawals' | 'admin'>('overview');

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const loadData = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);

      const { data: walletData } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (walletData) setWallet(walletData as Wallet);

      const { data: subData } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id);

      if (subData) setSubscriptions(subData as Subscription[]);

      const { data: withdrawData } = await supabase
        .from('withdrawals')
        .select('*')
        .eq('user_id', user.id)
        .order('requested_at', { ascending: false });

      if (withdrawData) setWithdrawals(withdrawData as Withdrawal[]);
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
  };

  const formatStatus = (status: string) => {
    const map: Record<string, { label: string; color: string }> = {
      pending: { label: 'Pendente', color: 'bg-yellow-500/20 text-yellow-400' },
      processing: { label: 'Processando', color: 'bg-blue-500/20 text-blue-400' },
      completed: { label: 'Concluido', color: 'bg-green-500/20 text-green-400' },
      failed: { label: 'Falhou', color: 'bg-red-500/20 text-red-400' },
      active: { label: 'Ativa', color: 'bg-green-500/20 text-green-400' },
      cancelled: { label: 'Cancelada', color: 'bg-red-500/20 text-red-400' },
      paused: { label: 'Pausada', color: 'bg-yellow-500/20 text-yellow-400' },
    };
    return map[status] || { label: status, color: 'bg-gray-500/20 text-gray-400' };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="bg-slate-800/50 backdrop-blur-xl border-b border-slate-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">MediCare AI</h1>
              <p className="text-slate-400 text-xs">{user?.full_name} {user?.is_admin && '(Admin)'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => loadData()}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-red-600/10 hover:bg-red-600/20 text-red-400 rounded-lg transition border border-red-500/20 text-sm"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex gap-1 mb-8 bg-slate-800/50 p-1 rounded-xl border border-slate-700">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex-1 px-4 py-2.5 font-medium text-sm rounded-lg transition flex items-center justify-center gap-2 ${
              activeTab === 'overview'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Wallet className="w-4 h-4" />
            Carteira
          </button>
          <button
            onClick={() => setActiveTab('subscriptions')}
            className={`flex-1 px-4 py-2.5 font-medium text-sm rounded-lg transition flex items-center justify-center gap-2 ${
              activeTab === 'subscriptions'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            Assinaturas
          </button>
          <button
            onClick={() => setActiveTab('withdrawals')}
            className={`flex-1 px-4 py-2.5 font-medium text-sm rounded-lg transition flex items-center justify-center gap-2 ${
              activeTab === 'withdrawals'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Download className="w-4 h-4" />
            Saques
          </button>
          {user?.is_admin && (
            <button
              onClick={() => setActiveTab('admin')}
              className={`flex-1 px-4 py-2.5 font-medium text-sm rounded-lg transition flex items-center justify-center gap-2 ${
                activeTab === 'admin'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Settings className="w-4 h-4" />
              Admin
            </button>
          )}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Wallet Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl p-6 text-white shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-6 translate-x-6"></div>
                <p className="text-sm opacity-90 mb-1">Saldo disponivel</p>
                <p className="text-3xl font-bold mb-4">
                  R$ {wallet?.balance_available?.toFixed(2) || '0.00'}
                </p>
                <button
                  onClick={() => setShowWithdrawalModal(true)}
                  className="w-full px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg font-semibold transition text-sm flex items-center justify-center gap-2"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  Sacar via PIX
                </button>
              </div>

              <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-6 text-white shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-6 translate-x-6"></div>
                <p className="text-sm opacity-90 mb-1">Saldo pendente</p>
                <p className="text-3xl font-bold">
                  R$ {wallet?.balance_pending?.toFixed(2) || '0.00'}
                </p>
                <p className="text-xs opacity-75 mt-4">Sera liberado em breve</p>
              </div>

              <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-xl p-6 text-white shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-6 translate-x-6"></div>
                <p className="text-sm opacity-90 mb-1">Total ganho</p>
                <p className="text-3xl font-bold">
                  R$ {wallet?.total_earned?.toFixed(2) || '0.00'}
                </p>
                <p className="text-xs opacity-75 mt-4 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  Historico completo
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => setShowPaymentModal(true)}
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl p-5 text-left transition group"
              >
                <Plus className="w-7 h-7 text-blue-400 mb-3 group-hover:scale-110 transition" />
                <h3 className="text-white font-semibold mb-1 text-sm">Novo pagamento</h3>
                <p className="text-slate-400 text-xs">Adicionar creditos via PIX</p>
              </button>

              <button
                onClick={() => setShowWithdrawalModal(true)}
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl p-5 text-left transition group"
              >
                <ArrowUpRight className="w-7 h-7 text-green-400 mb-3 group-hover:scale-110 transition" />
                <h3 className="text-white font-semibold mb-1 text-sm">Sacar saldo</h3>
                <p className="text-slate-400 text-xs">Transferencia PIX via Asaas</p>
              </button>

              <button className="bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl p-5 text-left transition group">
                <FileText className="w-7 h-7 text-amber-400 mb-3 group-hover:scale-110 transition" />
                <h3 className="text-white font-semibold mb-1 text-sm">Meus documentos</h3>
                <p className="text-slate-400 text-xs">Laudos, receitas e atestados</p>
              </button>
            </div>

            {/* Recent Withdrawals */}
            {withdrawals.length > 0 && (
              <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
                <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                  <Download className="w-4 h-4 text-blue-400" />
                  Saques recentes
                </h3>
                <div className="space-y-2">
                  {withdrawals.slice(0, 3).map((w) => {
                    const st = formatStatus(w.status);
                    return (
                      <div key={w.id} className="flex items-center justify-between py-2 border-b border-slate-700/50 last:border-0">
                        <div>
                          <p className="text-white text-sm font-semibold">R$ {w.amount.toFixed(2)}</p>
                          <p className="text-slate-500 text-xs">{new Date(w.requested_at).toLocaleDateString('pt-BR')}</p>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${st.color}`}>
                          {st.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Subscriptions Tab */}
        {activeTab === 'subscriptions' && (
          <div className="space-y-4">
            {subscriptions.length === 0 ? (
              <div className="bg-slate-800 rounded-xl p-8 text-center border border-slate-700">
                <CreditCard className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400 mb-4">Nenhuma assinatura ativa</p>
                <button
                  onClick={() => setShowPaymentModal(true)}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition"
                >
                  Contratar plano
                </button>
              </div>
            ) : (
              subscriptions.map((sub) => {
                const st = formatStatus(sub.status);
                return (
                  <div
                    key={sub.id}
                    className="bg-slate-800 rounded-xl p-6 border border-slate-700 flex items-center justify-between"
                  >
                    <div>
                      <h3 className="text-white font-semibold mb-1">{sub.plan_name}</h3>
                      <p className="text-slate-400 text-sm">
                        R$ {sub.price_monthly.toFixed(2)}/mes
                      </p>
                      {sub.next_billing_date && (
                        <p className="text-slate-500 text-xs mt-2">
                          Proximo pagamento: {new Date(sub.next_billing_date).toLocaleDateString('pt-BR')}
                        </p>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${st.color}`}>
                      {st.label}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Withdrawals Tab */}
        {activeTab === 'withdrawals' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Historico de saques</h2>
              <button
                onClick={() => setShowWithdrawalModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition text-sm flex items-center gap-2"
              >
                <ArrowUpRight className="w-4 h-4" />
                Novo saque
              </button>
            </div>

            {withdrawals.length === 0 ? (
              <div className="bg-slate-800 rounded-xl p-8 text-center border border-slate-700">
                <Download className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400 mb-4">Nenhum saque realizado</p>
                <p className="text-slate-500 text-sm mb-4">
                  Saques sao processados via PIX pelo Asaas
                </p>
                <button
                  onClick={() => setShowWithdrawalModal(true)}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition"
                >
                  Solicitar saque
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {withdrawals.map((w) => {
                  const st = formatStatus(w.status);
                  return (
                    <div
                      key={w.id}
                      className="bg-slate-800 rounded-xl p-5 border border-slate-700"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-white font-bold text-lg">
                          R$ {w.amount.toFixed(2)}
                        </p>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${st.color}`}>
                          {st.label}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <div>
                          <p>Chave PIX: <span className="text-slate-400 font-mono">{w.pix_key}</span></p>
                          <p className="mt-1">
                            Solicitado: {new Date(w.requested_at).toLocaleDateString('pt-BR')} {new Date(w.requested_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <div className="text-right">
                          {w.asaas_transfer_id && (
                            <p className="text-blue-400">
                              Asaas: {w.asaas_transfer_id.substring(0, 12)}...
                            </p>
                          )}
                          {w.processed_at && (
                            <p className="mt-1">
                              Processado: {new Date(w.processed_at).toLocaleDateString('pt-BR')}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Admin Tab */}
        {activeTab === 'admin' && user?.is_admin && (
          <AdminPanel user={user} />
        )}
      </main>

      {/* Modals */}
      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        amount={99.99}
        onSuccess={() => {
          setShowPaymentModal(false);
          loadData();
        }}
      />

      <WithdrawalModal
        isOpen={showWithdrawalModal}
        onClose={() => setShowWithdrawalModal(false)}
        availableBalance={wallet?.balance_available || 0}
        onSuccess={() => {
          setShowWithdrawalModal(false);
          loadData();
        }}
      />
    </div>
  );
}

function AdminPanel({ user: _user }: { user: any }) {
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [newBalance, setNewBalance] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const { data } = await supabase.from('users').select('*').order('created_at', { ascending: false });
      setUsers(data || []);
    } catch (err) {
      console.error('Erro ao carregar usuarios:', err);
    }
  };

  const handleUpdateBalance = async () => {
    if (!selectedUser || !newBalance) return;

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      // RLS policy ensures only admin can update wallets
      const { error } = await supabase
        .from('wallets')
        .update({ balance_available: parseFloat(newBalance) })
        .eq('user_id', selectedUser);

      if (error) {
        // RLS will block non-admin users
        if (error.code === '42501') {
          throw new Error('Permissao negada. Apenas admin pode editar saldo.');
        }
        throw error;
      }

      setNewBalance('');
      setSelectedUser(null);
      setSuccessMsg('Saldo atualizado com sucesso!');
      loadUsers();

      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao atualizar saldo');
      setTimeout(() => setErrorMsg(''), 5000);
    } finally {
      setLoading(false);
    }
  };

  const selectedUserData = users.find((u) => u.id === selectedUser);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <Shield className="w-6 h-6 text-blue-400" />
        <h2 className="text-2xl font-bold text-white">Painel Administrativo</h2>
      </div>
      <p className="text-slate-400 text-sm mb-6">
        Apenas administradores podem editar o saldo de usuarios. Alteracoes sao registradas em audit log.
      </p>

      {/* Edit Balance */}
      <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Wallet className="w-5 h-5 text-blue-400" />
          Editar saldo de usuario
        </h3>

        {successMsg && (
          <div className="mb-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm">
            {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
            {errorMsg}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-slate-400 text-sm mb-2">Selecione o usuario</label>
            <select
              value={selectedUser || ''}
              onChange={(e) => setSelectedUser(e.target.value || null)}
              className="w-full px-4 py-2.5 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500 transition"
            >
              <option value="">-- Selecione --</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.email}) {u.is_admin ? '[ADMIN]' : ''}
                </option>
              ))}
            </select>
          </div>

          {selectedUserData && (
            <div className="bg-slate-700/50 p-4 rounded-lg">
              <p className="text-slate-400 text-xs mb-1">Usuario selecionado</p>
              <p className="text-white font-semibold">{selectedUserData.full_name}</p>
              <p className="text-slate-400 text-xs">{selectedUserData.email}</p>
              {selectedUserData.is_admin && (
                <span className="inline-block mt-1 px-2 py-0.5 bg-blue-500/20 text-blue-400 text-xs rounded-full font-semibold">
                  Admin
                </span>
              )}
            </div>
          )}

          {selectedUser && (
            <div>
              <label className="block text-slate-400 text-sm mb-2">Novo saldo (R$)</label>
              <input
                type="number"
                step="0.01"
                value={newBalance}
                onChange={(e) => setNewBalance(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500 transition"
                placeholder="0.00"
              />
            </div>
          )}

          <button
            onClick={handleUpdateBalance}
            disabled={!selectedUser || !newBalance || loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 text-white font-semibold rounded-lg transition disabled:cursor-not-allowed"
          >
            {loading ? 'Atualizando...' : 'Atualizar saldo'}
          </button>
        </div>
      </div>

      {/* Users List */}
      <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-400" />
          Usuarios cadastrados ({users.length})
        </h3>

        <div className="space-y-2 max-h-80 overflow-y-auto">
          {users.map((u) => (
            <div
              key={u.id}
              className="bg-slate-700/30 border border-slate-700/50 rounded-lg p-3 flex items-center justify-between"
            >
              <div>
                <p className="text-white text-sm font-semibold">{u.full_name}</p>
                <p className="text-slate-500 text-xs">{u.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-slate-600 text-slate-300 text-xs rounded-full">
                  {u.user_type}
                </span>
                {u.is_admin && (
                  <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-xs rounded-full font-semibold">
                    Admin
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
