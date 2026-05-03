import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Save, Download, Sparkles, PenLine } from 'lucide-react';
import jsPDF from 'jspdf';

interface DocumentEditorProps {
  documentId?: string;
}

export function DocumentEditor({ documentId }: DocumentEditorProps) {
  const { user } = useAuth();
  const [document, setDocument] = useState({
    title: '',
    document_type: 'laudo',
    content: '',
  });

  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [patientResults, setPatientResults] = useState<any[]>([]);

  useEffect(() => {
    if (documentId) {
      loadDocument();
    }
  }, [documentId]);

  const loadDocument = async () => {
    try {
      const { data } = await supabase
        .from('documents')
        .select('*')
        .eq('id', documentId)
        .maybeSingle();

      if (data) {
        setDocument({
          title: data.title,
          document_type: data.document_type,
          content: data.content,
        });
      }
    } catch (err) {
      console.error('Erro ao carregar documento:', err);
    }
  };

  const handleGenerateWithAI = async () => {
    setGenerating(true);

    try {
      // Placeholder for AI integration
      // This would connect to OpenAI or another AI service
      const enhancedContent = `${document.content}\n\nConteúdo melhorado pela IA (gerado automaticamente)`;

      setDocument({
        ...document,
        content: enhancedContent,
      });
    } catch (err) {
      console.error('Erro ao gerar com IA:', err);
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!user || !selectedPatient) {
      alert('Selecione um paciente primeiro');
      return;
    }

    setLoading(true);

    try {
      if (documentId) {
        // Update existing document
        const { error } = await supabase
          .from('documents')
          .update({
            title: document.title,
            content: document.content,
          })
          .eq('id', documentId);

        if (error) throw error;
      } else {
        // Create new document
        const { error } = await supabase.from('documents').insert({
          doctor_id: user.id,
          patient_id: selectedPatient.id,
          title: document.title,
          document_type: document.document_type,
          content: document.content,
          status: 'draft',
        });

        if (error) throw error;
      }

      alert('Documento salvo com sucesso!');
    } catch (err) {
      console.error('Erro ao salvar:', err);
      alert('Erro ao salvar documento');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    const pdf = new jsPDF();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 15;
    const maxWidth = pageWidth - 2 * margin;

    // Title
    pdf.setFontSize(16);
    pdf.text(document.title, margin, margin + 10);

    // Date
    pdf.setFontSize(10);
    pdf.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, margin, margin + 20);

    if (selectedPatient) {
      pdf.text(`Paciente: ${selectedPatient.full_name}`, margin, margin + 27);
    }

    // Content
    pdf.setFontSize(11);
    const splitContent = pdf.splitTextToSize(document.content, maxWidth);

    let yPosition = margin + 35;
    splitContent.forEach((line: string) => {
      if (yPosition > pageHeight - margin) {
        pdf.addPage();
        yPosition = margin;
      }
      pdf.text(line, margin, yPosition);
      yPosition += 7;
    });

    // Footer
    pdf.setFontSize(8);
    pdf.text(
      'Este documento foi gerado pelo sistema MediCare AI',
      margin,
      pageHeight - margin
    );

    pdf.save(`${document.title}_${new Date().getTime()}.pdf`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 sticky top-6">
              <h2 className="text-lg font-bold text-white mb-4">Documento</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Tipo de documento
                  </label>
                  <select
                    value={document.document_type}
                    onChange={(e) =>
                      setDocument({
                        ...document,
                        document_type: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500 transition"
                  >
                    <option value="laudo">Laudo</option>
                    <option value="receita">Receita</option>
                    <option value="atestado">Atestado</option>
                    <option value="encaminhamento">Encaminhamento</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Paciente
                  </label>
                  <input
                    type="text"
                    placeholder="Buscar paciente..."
                    value={patientSearch}
                    onChange={async (e) => {
                      setPatientSearch(e.target.value);
                      if (e.target.value.length >= 2 && user) {
                        const { data } = await supabase
                          .from('patients')
                          .select('*')
                          .eq('doctor_id', user.id)
                          .ilike('full_name', `%${e.target.value}%`)
                          .limit(5);
                        setPatientResults(data || []);
                      } else {
                        setPatientResults([]);
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
                  />
                  {patientResults.length > 0 && !selectedPatient && (
                    <div className="mt-1 space-y-1">
                      {patientResults.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedPatient(p);
                            setPatientSearch(p.full_name);
                            setPatientResults([]);
                          }}
                          className="w-full text-left px-3 py-2 bg-slate-600 hover:bg-slate-500 rounded-lg text-white text-sm transition"
                        >
                          {p.full_name}
                        </button>
                      ))}
                    </div>
                  )}
                  {selectedPatient && (
                    <div className="mt-2 p-3 bg-blue-600/20 border border-blue-500/50 rounded-lg">
                      <p className="text-white text-sm font-semibold">
                        {selectedPatient.full_name}
                      </p>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleGenerateWithAI}
                  disabled={generating}
                  className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-500 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  {generating ? 'Gerando...' : 'Gerar com IA'}
                </button>

                <div className="border-t border-slate-700 pt-4 space-y-2">
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-500 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Salvar
                  </button>

                  <button
                    onClick={handleDownloadPDF}
                    className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF
                  </button>

                  <button className="w-full px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2">
                    <PenLine className="w-4 h-4" />
                    Assinar
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Main Editor */}
          <div className="lg:col-span-3">
            <div className="bg-slate-800 rounded-xl border border-slate-700 p-8">
              <input
                type="text"
                value={document.title}
                onChange={(e) =>
                  setDocument({ ...document, title: e.target.value })
                }
                placeholder="Título do documento"
                className="w-full text-3xl font-bold bg-transparent text-white placeholder-slate-500 focus:outline-none mb-8 border-b border-slate-700 pb-4"
              />

              <textarea
                value={document.content}
                onChange={(e) =>
                  setDocument({ ...document, content: e.target.value })
                }
                placeholder="Conteúdo do documento..."
                className="w-full min-h-96 px-4 py-4 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition font-mono"
              />

              <div className="mt-4 text-slate-400 text-sm">
                <p>Total de caracteres: {document.content.length}</p>
              </div>

              {/* Disclaimer */}
              <div className="mt-8 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <p className="text-yellow-300 text-sm">
                  <strong>Aviso Legal:</strong> Este conteúdo deve ser validado por um profissional
                  de saúde antes da utilização. A IA fornece sugestões, não diagnósticos
                  finais.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
