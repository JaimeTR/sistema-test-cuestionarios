import React, { useState } from 'react';
import { Questionnaire, QuestionnaireDimension, QuestionnaireQuestion } from '../types';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Layers,
  HelpCircle,
  CheckCircle2,
  Sparkles,
  GripVertical,
  CheckSquare
} from 'lucide-react';

interface QuestionnaireEditorProps {
  questionnaire: Questionnaire;
  onBack: () => void;
  onUpdateMetadata: (data: Partial<Questionnaire>) => Promise<void>;
  onAddDimension: (name: string, description?: string) => Promise<void>;
  onUpdateDimension: (dimId: string, data: Partial<QuestionnaireDimension>) => Promise<void>;
  onDeleteDimension: (dimId: string) => Promise<void>;
  onAddQuestion: (data: { question: string; dimension_id?: string; type?: string; required?: boolean }) => Promise<void>;
  onUpdateQuestion: (qId: string, data: Partial<QuestionnaireQuestion>) => Promise<void>;
  onDeleteQuestion: (qId: string) => Promise<void>;
}

export const QuestionnaireEditor: React.FC<QuestionnaireEditorProps> = ({
  questionnaire,
  onBack,
  onUpdateMetadata,
  onAddDimension,
  onUpdateDimension,
  onDeleteDimension,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion
}) => {
  const [title, setTitle] = useState(questionnaire.title);
  const [description, setDescription] = useState(questionnaire.description);
  const [instructions, setInstructions] = useState(questionnaire.instructions);
  const [institution, setInstitution] = useState(questionnaire.institution || 'UNIVERSIDAD CÉSAR VALLEJO');
  const [school, setSchool] = useState(questionnaire.school || 'ESCUELA DE POSGRADO — MAESTRÍA EN INGENIERÍA DE SISTEMAS');
  const [documentType, setDocumentType] = useState(questionnaire.document_type || 'ANEXO 1: INSTRUMENTO DE RECOLECCIÓN DE DATOS');
  const [author, setAuthor] = useState(questionnaire.author || 'Tarazona Rodriguez, Jaime Alexander');
  const [isSavingMeta, setIsSavingMeta] = useState(false);

  // New Dimension State
  const [newDimName, setNewDimName] = useState('');
  const [newDimDesc, setNewDimDesc] = useState('');
  const [showAddDimModal, setShowAddDimModal] = useState(false);

  // Editing Dimension State
  const [editingDimId, setEditingDimId] = useState<string | null>(null);
  const [editDimName, setEditDimName] = useState('');
  const [editDimDesc, setEditDimDesc] = useState('');

  // New Question State per Dimension
  const [newQuestionTexts, setNewQuestionTexts] = useState<{ [dimId: string]: string }>({});

  const handleSaveMeta = async () => {
    setIsSavingMeta(true);
    try {
      await onUpdateMetadata({ title, description, instructions, institution, school, document_type: documentType, author });
    } finally {
      setIsSavingMeta(false);
    }
  };

  const handleCreateDim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDimName.trim()) return;
    await onAddDimension(newDimName.trim(), newDimDesc.trim());
    setNewDimName('');
    setNewDimDesc('');
    setShowAddDimModal(false);
  };

  const handleSaveEditDim = async (dimId: string) => {
    if (!editDimName.trim()) return;
    await onUpdateDimension(dimId, { name: editDimName.trim(), description: editDimDesc.trim() });
    setEditingDimId(null);
  };

  const handleCreateQuestion = async (dimId: string) => {
    const text = newQuestionTexts[dimId];
    if (!text || !text.trim()) return;
    await onAddQuestion({
      question: text.trim(),
      dimension_id: dimId,
      type: 'likert',
      required: true
    });
    setNewQuestionTexts(prev => ({ ...prev, [dimId]: '' }));
  };

  const dimensions = questionnaire.dimensions || [];
  const questions = questionnaire.questions || [];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Controls */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center space-x-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-white px-3.5 py-2 rounded-xl border border-slate-200/80 shadow-xs transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a Cuestionarios</span>
        </button>

        <button
          onClick={handleSaveMeta}
          disabled={isSavingMeta}
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs uppercase tracking-wider rounded-lg shadow-xs transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>{isSavingMeta ? 'Guardando...' : 'Guardar Cambios'}</span>
        </button>
      </div>

      {/* Main Google Forms Header Card */}
      <div className="bg-white rounded-xl border-t-8 border-t-blue-600 border-x border-b border-slate-200 shadow-xs p-6 space-y-4">
        
        {/* Academic Meta Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-200">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              Universidad / Institución
            </label>
            <input
              type="text"
              value={institution}
              onChange={e => setInstitution(e.target.value)}
              className="w-full text-xs font-semibold text-slate-900 p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20"
              placeholder="Ej: UNIVERSIDAD CÉSAR VALLEJO"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              Escuela / Programa
            </label>
            <input
              type="text"
              value={school}
              onChange={e => setSchool(e.target.value)}
              className="w-full text-xs font-semibold text-slate-900 p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20"
              placeholder="Ej: ESCUELA DE POSGRADO — MAESTRÍA EN INGENIERÍA DE SISTEMAS"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              Tipo de Documento / Anexo
            </label>
            <input
              type="text"
              value={documentType}
              onChange={e => setDocumentType(e.target.value)}
              className="w-full text-xs font-semibold text-slate-900 p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20"
              placeholder="Ej: ANEXO 1: INSTRUMENTO DE RECOLECCIÓN DE DATOS"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              Autor / Investigador
            </label>
            <input
              type="text"
              value={author}
              onChange={e => setAuthor(e.target.value)}
              className="w-full text-xs font-semibold text-slate-900 p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20"
              placeholder="Ej: Tarazona Rodriguez, Jaime Alexander"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
            Título del Instrumento / Tesis
          </label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full font-bold text-lg text-slate-900 border-b-2 border-slate-200 focus:border-blue-600 focus:outline-hidden py-1 transition-colors"
            placeholder="Ingrese el título del cuestionario"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
            Descripción / Marco de la Investigación
          </label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={2}
            className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 p-3 transition-colors resize-none"
            placeholder="Descripción o marco de la investigación..."
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
            Instrucciones para el Participante (Escala Likert)
          </label>
          <textarea
            value={instructions}
            onChange={e => setInstructions(e.target.value)}
            rows={3}
            className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 p-3 transition-colors resize-none"
            placeholder="Instrucciones sobre cómo responder..."
          />
        </div>
      </div>

      {/* Dimensions Header */}
      <div className="flex items-center justify-between pt-4">
        <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
          <Layers className="w-5 h-5 text-indigo-600" />
          <span>Dimensiones y Preguntas</span>
        </h3>

        <button
          onClick={() => setShowAddDimModal(true)}
          className="inline-flex items-center space-x-2 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium text-xs rounded-xl border border-indigo-200/60 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Agregar Dimensión</span>
        </button>
      </div>

      {/* Add Dimension Modal */}
      {showAddDimModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h4 className="text-lg font-bold text-slate-900">Crear Nueva Dimensión</h4>
            <form onSubmit={handleCreateDim} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre de la Dimensión</label>
                <input
                  type="text"
                  value={newDimName}
                  onChange={e => setNewDimName(e.target.value)}
                  placeholder="Ej: Facilidad de uso"
                  required
                  className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Descripción (Opcional)</label>
                <input
                  type="text"
                  value={newDimDesc}
                  onChange={e => setNewDimDesc(e.target.value)}
                  placeholder="Ej: Evaluación de la usabilidad del sistema..."
                  className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddDimModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
                >
                  Crear Dimensión
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dimensions & Questions Stack */}
      <div className="space-y-8">
        {dimensions.map((dim, dimIdx) => {
          const dimQuestions = questions.filter(q => q.dimension_id === dim.id);

          return (
            <div key={dim.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              {/* Dimension Section Banner */}
              <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500 text-white">
                      DIMENSIÓN {dimIdx + 1}
                    </span>
                    <h4 className="font-bold text-base text-white">{dim.name}</h4>
                  </div>
                  {dim.description && (
                    <p className="text-xs text-slate-300 mt-1">{dim.description}</p>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => onDeleteDimension(dim.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                    title="Eliminar dimensión"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Questions inside Dimension */}
              <div className="p-6 space-y-4 bg-slate-50/50">
                {dimQuestions.map((q, qIdx) => (
                  <div
                    key={q.id}
                    className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 hover:border-indigo-300 transition-all space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-xs text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                            Ítem #{q.order}
                          </span>
                          <span className="text-xs font-medium text-slate-500">Escala Likert (1 - 5)</span>
                          {q.required && (
                            <span className="text-xs font-semibold text-rose-500">* Obligatoria</span>
                          )}
                        </div>

                        <input
                          type="text"
                          value={q.question}
                          onChange={e => onUpdateQuestion(q.id, { question: e.target.value })}
                          className="w-full text-sm font-medium text-slate-900 border-b border-transparent hover:border-slate-300 focus:border-indigo-600 focus:outline-hidden py-1 transition-colors"
                        />
                      </div>

                      <button
                        onClick={() => onDeleteQuestion(q.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Eliminar pregunta"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Likert Scale Visual Preview Options */}
                    <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
                      {[
                        { val: 1, label: '1 - Totalmente en desacuerdo' },
                        { val: 2, label: '2 - En desacuerdo' },
                        { val: 3, label: '3 - Ni acuerdo ni desacuerdo' },
                        { val: 4, label: '4 - De acuerdo' },
                        { val: 5, label: '5 - Totalmente de acuerdo' }
                      ].map(opt => (
                        <div
                          key={opt.val}
                          className="flex items-center space-x-2 bg-slate-50 p-2 rounded-lg border border-slate-200/60 text-slate-600 text-[11px]"
                        >
                          <div className="w-3.5 h-3.5 rounded-full border border-slate-300 flex items-center justify-center shrink-0">
                            <div className="w-1.5 h-1.5 rounded-full bg-transparent" />
                          </div>
                          <span className="line-clamp-1">{opt.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Add question to this dimension */}
                <div className="flex items-center space-x-2 pt-2">
                  <input
                    type="text"
                    value={newQuestionTexts[dim.id] || ''}
                    onChange={e =>
                      setNewQuestionTexts({ ...newQuestionTexts, [dim.id]: e.target.value })
                    }
                    placeholder={`Agregar nueva pregunta a "${dim.name}"...`}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCreateQuestion(dim.id);
                      }
                    }}
                    className="flex-1 text-sm p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <button
                    onClick={() => handleCreateQuestion(dim.id)}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-xl shadow-2xs transition-colors shrink-0"
                  >
                    + Agregar
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
