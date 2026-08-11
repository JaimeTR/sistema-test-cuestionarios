import React, { useState } from 'react';
import { Questionnaire } from '../types';
import { Plus, Edit3, Copy, CheckCircle, XCircle, Trash2, Layers, HelpCircle, Sparkles, Eye } from 'lucide-react';

interface QuestionnaireListProps {
  questionnaires: Questionnaire[];
  onSelect: (q: Questionnaire) => void;
  onCreateNew: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: 'published' | 'closed' | 'draft') => void;
}

export const QuestionnaireList: React.FC<QuestionnaireListProps> = ({
  questionnaires,
  onSelect,
  onCreateNew,
  onDuplicate,
  onDelete,
  onStatusChange
}) => {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Publicado
          </span>
        );
      case 'closed':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            <XCircle className="w-3.5 h-3.5 mr-1 text-slate-500" /> Cerrado
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <Edit3 className="w-3.5 h-3.5 mr-1 text-amber-600" /> Borrador
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 uppercase tracking-tight flex items-center gap-2">
            <span>Gestión de Cuestionarios</span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              {questionnaires.length} Registrados
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Cree, edite y publique instrumentos de evaluación con dimensiones y escalas Likert.
          </p>
        </div>

        <button
          onClick={onCreateNew}
          className="inline-flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs uppercase tracking-wider rounded-lg shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Cuestionario</span>
        </button>
      </div>

      {/* Questionnaires Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {questionnaires.map(q => (
          <div
            key={q.id}
            className="bg-white rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-sm transition-all flex flex-col justify-between overflow-hidden group"
          >
            {/* Header */}
            <div className="p-6">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1.5">
                    {getStatusBadge(q.status)}
                    {q.is_demo && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                        <Sparkles className="w-3 h-3 mr-1 text-blue-600" /> INSTRUMENTO OFICIAL
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                    {q.title}
                  </h3>
                </div>
              </div>

              <p className="text-xs text-slate-600 line-clamp-3 mb-4">
                {q.description || 'Sin descripción'}
              </p>

              {/* Stats badges */}
              <div className="flex items-center space-x-4 text-xs font-medium text-slate-500 pt-3 border-t border-slate-100">
                <div className="flex items-center space-x-1.5">
                  <Layers className="w-4 h-4 text-slate-400" />
                  <span>{q.dimensions_count || 0} dimensiones</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <HelpCircle className="w-4 h-4 text-slate-400" />
                  <span>{q.questions_count || 0} preguntas</span>
                </div>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => onSelect(q)}
                  className="inline-flex items-center space-x-1 px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/60 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar Estructura</span>
                </button>

                <button
                  onClick={() => onDuplicate(q.id)}
                  title="Duplicar Cuestionario"
                  className="p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center space-x-2">
                {q.status === 'draft' && (
                  <button
                    onClick={() => onStatusChange(q.id, 'published')}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Publicar</span>
                  </button>
                )}

                {q.status === 'published' && (
                  <button
                    onClick={() => onStatusChange(q.id, 'closed')}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-200 text-slate-700 hover:bg-slate-300 transition-colors"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Cerrar</span>
                  </button>
                )}

                <button
                  onClick={() => onDelete(q.id)}
                  title="Eliminar Cuestionario"
                  className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
