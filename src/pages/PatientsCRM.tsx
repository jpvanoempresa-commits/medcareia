import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Plus, FileText, Trash2, CreditCard as Edit2 } from 'lucide-react';

interface Patient {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  cpf: string;
  date_of_birth: string;
  gender: string;
  address: string;
  created_at: string;
}

interface Document {
  id: string;
  document_type: string;
  title: string;
  status: string;
  created_at: string;
}

export function PatientsCRM() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showNewPatientModal, setShowNewPatientModal] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const [newPatient, setNewPatient] = useState({
    full_name: '',
    email: '',
    phone: '',
    cpf: '',
    date_of_birth: '',
    gender: 'M',
    address: '',
  });

  const [newDocument, setNewDocument] = useState({
    document_type: 'laudo',
    title: '',
    content: '',
  });

  useEffect(() => {
    loadPatients();
  }, [user?.id]);

  const loadPatients = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      const { data } = await supabase
        .from('patients')
        .select('*')
        .eq('doctor_id', user.id)
        .order('created_at', { ascending: false });

      setPatients((data as Patient[]) || []);
    } catch (err) {
      console.error('Erro ao carregar pacientes:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadPatientDocuments = async (patientId: string) => {
    try {
      const { data } = await supabase
        .from('documents')
        .select('*')
        .eq('patient_id', patientId)
        .order('created_at', { ascending: false });

      setDocuments((data as Document[]) || []);
    } catch (err) {
      console.error('Erro ao carregar documentos:', err);
    }
  };

  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { error } = await supabase.from('patients').insert({
        doctor_id: user.id,
        ...newPatient,
      });

      if (error) throw error;

      setNewPatient({
        full_name: '',
        email: '',
        phone: '',
        cpf: '',
        date_of_birth: '',
        gender: 'M',
        address: '',
      });
      setShowNewPatientModal(false);
      loadPatients();
    } catch (err) {
      console.error('Erro ao adicionar paciente:', err);
    }
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedPatient) return;

    try {
      const { error } = await supabase.from('documents').insert({
        doctor_id: user.id,
        patient_id: selectedPatient.id,
        ...newDocument,
        status: 'draft',
      });

      if (error) throw error;

      setNewDocument({ document_type: 'laudo', title: '', content: '' });
      setShowDocumentModal(false);
      loadPatientDocuments(selectedPatient.id);
    } catch (err) {
      console.error('Erro ao adicionar documento:', err);
    }
  };

  const handleDeletePatient = async (patientId: string) => {
    if (!confirm('Tem certeza que deseja deletar este paciente?')) return;

    try {
      const { error } = await supabase
        .from('patients')
        .delete()
        .eq('id', patientId);

      if (error) throw error;

      setSelectedPatient(null);
      loadPatients();
    } catch (err) {
      console.error('Erro ao deletar paciente:', err);
    }
  };

  const filteredPatients = patients.filter(
    (p) =>
      p.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">Meus Pacientes</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Patient List */}
          <div className="lg:col-span-1">
            <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
              <button
                onClick={() => setShowNewPatientModal(true)}
                className="w-full mb-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Novo Paciente
              </button>

              <div className="mb-4">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar paciente..."
                  className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
                />
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredPatients.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-4">
                    Nenhum paciente encontrado
                  </p>
                ) : (
                  filteredPatients.map((patient) => (
                    <button
                      key={patient.id}
                      onClick={() => {
                        setSelectedPatient(patient);
                        loadPatientDocuments(patient.id);
                      }}
                      className={`w-full text-left px-4 py-3 rounded-lg transition ${
                        selectedPatient?.id === patient.id
                          ? 'bg-blue-600/20 border border-blue-500/50'
                          : 'bg-slate-700/50 hover:bg-slate-700 border border-slate-600/50'
                      }`}
                    >
                      <p className="text-white font-semibold text-sm">
                        {patient.full_name}
                      </p>
                      <p className="text-slate-400 text-xs">{patient.email}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right: Patient Details & Documents */}
          <div className="lg:col-span-2">
            {selectedPatient ? (
              <div className="space-y-6">
                {/* Patient Info */}
                <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
                  <div className="flex items-start justify-between mb-4">
                    <h2 className="text-2xl font-bold text-white">
                      {selectedPatient.full_name}
                    </h2>
                    <button
                      onClick={() => handleDeletePatient(selectedPatient.id)}
                      className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-slate-400 mb-1">Email</p>
                      <p className="text-white">{selectedPatient.email}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 mb-1">Telefone</p>
                      <p className="text-white">{selectedPatient.phone}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 mb-1">CPF</p>
                      <p className="text-white">{selectedPatient.cpf}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 mb-1">Data de nascimento</p>
                      <p className="text-white">
                        {new Date(selectedPatient.date_of_birth).toLocaleDateString(
                          'pt-BR'
                        )}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-slate-400 mb-1">Endereço</p>
                      <p className="text-white">{selectedPatient.address}</p>
                    </div>
                  </div>
                </div>

                {/* Documents */}
                <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      Documentos
                    </h3>
                    <button
                      onClick={() => setShowDocumentModal(true)}
                      className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-sm font-semibold transition"
                    >
                      <Plus className="w-4 h-4 inline mr-1" />
                      Novo
                    </button>
                  </div>

                  <div className="space-y-2">
                    {documents.length === 0 ? (
                      <p className="text-slate-400 text-sm text-center py-4">
                        Nenhum documento
                      </p>
                    ) : (
                      documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="bg-slate-700/50 border border-slate-600/50 rounded-lg p-4 flex items-center justify-between"
                        >
                          <div>
                            <p className="text-white font-semibold text-sm">
                              {doc.title}
                            </p>
                            <p className="text-slate-400 text-xs">
                              {doc.document_type.toUpperCase()} •{' '}
                              {new Date(doc.created_at).toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button className="p-2 text-blue-400 hover:bg-blue-500/20 rounded transition">
                              <Edit2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-slate-800 rounded-xl border border-slate-700 p-12 text-center">
                <p className="text-slate-400">
                  Selecione um paciente para ver detalhes
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showNewPatientModal && (
        <NewPatientModal
          onClose={() => setShowNewPatientModal(false)}
          onSubmit={handleAddPatient}
          formData={newPatient}
          setFormData={setNewPatient}
        />
      )}

      {showDocumentModal && selectedPatient && (
        <NewDocumentModal
          onClose={() => setShowDocumentModal(false)}
          onSubmit={handleAddDocument}
          formData={newDocument}
          setFormData={setNewDocument}
        />
      )}
    </div>
  );
}

function NewPatientModal({
  onClose,
  onSubmit,
  formData,
  setFormData,
}: {
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formData: any;
  setFormData: (data: any) => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-800 rounded-xl max-w-md w-full p-6 border border-slate-700">
        <h2 className="text-xl font-bold text-white mb-4">Novo Paciente</h2>

        <form onSubmit={onSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Nome completo"
            value={formData.full_name}
            onChange={(e) =>
              setFormData({ ...formData, full_name: e.target.value })
            }
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
            required
          />

          <input
            type="email"
            placeholder="Email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
          />

          <input
            type="tel"
            placeholder="Telefone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
          />

          <input
            type="text"
            placeholder="CPF"
            value={formData.cpf}
            onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
          />

          <input
            type="date"
            value={formData.date_of_birth}
            onChange={(e) =>
              setFormData({ ...formData, date_of_birth: e.target.value })
            }
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500 transition"
          />

          <input
            type="text"
            placeholder="Endereço"
            value={formData.address}
            onChange={(e) =>
              setFormData({ ...formData, address: e.target.value })
            }
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
          />

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition"
            >
              Adicionar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function NewDocumentModal({
  onClose,
  onSubmit,
  formData,
  setFormData,
}: {
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formData: any;
  setFormData: (data: any) => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-800 rounded-xl max-w-md w-full p-6 border border-slate-700">
        <h2 className="text-xl font-bold text-white mb-4">Novo Documento</h2>

        <form onSubmit={onSubmit} className="space-y-4">
          <select
            value={formData.document_type}
            onChange={(e) =>
              setFormData({ ...formData, document_type: e.target.value })
            }
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500 transition"
          >
            <option value="laudo">Laudo</option>
            <option value="receita">Receita</option>
            <option value="atestado">Atestado</option>
            <option value="encaminhamento">Encaminhamento</option>
          </select>

          <input
            type="text"
            placeholder="Título"
            value={formData.title}
            onChange={(e) =>
              setFormData({ ...formData, title: e.target.value })
            }
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
            required
          />

          <textarea
            placeholder="Conteúdo"
            value={formData.content}
            onChange={(e) =>
              setFormData({ ...formData, content: e.target.value })
            }
            rows={5}
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
            required
          />

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition"
            >
              Criar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
