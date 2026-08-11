import React, { useState } from 'react';
import { TestApplication, Questionnaire, Participant } from '../types';
import {
  Send,
  Plus,
  Users,
  CheckCircle2,
  Clock,
  Trash2,
  Copy,
  ExternalLink,
  Sparkles,
  Layers,
  ArrowRight,
  RotateCcw
} from 'lucide-react';

interface ApplicationsManagerProps {
  applications: TestApplication[];
  questionnaires: Questionnaire[];
  participants: Participant[];
  onCreateApplication: (data: {
    questionnaire_id: string;
    type: 'pre_test' | 'post_test';
    name: string;
    participant_ids?: string[];
  }) => Promise<void>;
  onDeleteApplication: (id: string) => Promise<void>;
  onAssignParticipants: (appId: string, pIds: string[]) => Promise<void>;
  onOpenParticipantForm: (appId: string) => void;
  onResetResponses?: (appId: string) => Promise<void>;
}

export const ApplicationsManager: React.FC<ApplicationsManagerProps> = ({
  applications,
  questionnaires,
  participants,
  onCreateApplication,
  onDeleteApplication,
  onAssignParticipants,
  onOpenParticipantForm,
  onResetResponses
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedQuestId, setSelectedQuestId] = useState(questionnaires[0]?.id || '');
  const [appType, setAppType] = useState<'pre_test' | 'post_test'>('pre_test');
  const [appName, setAppName] = useState('Evaluación 2026');
  const [selectAllParticipants, setSelectAllParticipants] = useState(true);
  const [selectedPIds, setSelectedPIds] = useState<string[]>(participants.map(p => p.id));
  const [copiedAppId, setCopiedAppId] = useState<string | null>(null);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuestId || !appName.trim()) return;

    await onCreateApplication({
      questionnaire_id: selectedQuestId,
      type: appType,
      name: appName.trim(),
      participant_ids: selectAllParticipants ? participants.map(p => p.id) : selectedPIds
    });

    setShowCreateModal(false);
  };

  const handleCopyCode = (appId: string) => {
    navigator.clipboard.writeText(appId);
    setCopiedAppId(appId);
    setTimeout(() => setCopiedAppId(null), 2000);
  };

  const preApps = applications.filter(a => a.type === 'pre_test');
  const postApps = applications.filter(a => a.type === 'post_test');

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <span>Aplicaciones del Cuestionario</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              Pre-Test & Post-Test
            </span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Gestione las ejecuciones de evaluación inicial (Pre-Test) y final (Post-Test) manteniendo la trazabilidad por participante.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nueva Aplicación</span>
        </button>
      </div>

      {/* Pre-Test & Post-Test Grid Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* PRE-TEST COLUMN */}
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl">
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <h3 className="font-bold text-slate-900 text-base">Aplicaciones PRE-TEST</h3>
            </div>
            <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
              {preApps.length} Registradas
            </span>
          </div>

          <div className="space-y-4">
            {preApps.map(app => {
              const total = app.total_participants || 0;
              const completed = app.completed_participants || 0;
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

              return (
                <div
                  key={app.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 uppercase mb-1">
                        PRE-TEST
                      </span>
                      <h4 className="font-bold text-slate-900 text-base">{app.name}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{app.questionnaire_title}</p>
                    </div>

                    <button
                      onClick={() => onDeleteApplication(app.id)}
                      className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                      title="Eliminar aplicación"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Progress completion bar */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="flex justify-between text-xs font-semibold text-slate-600">
                      <span>Progreso de respuestas</span>
                      <span>{completed} / {total} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button
                      onClick={() => onOpenParticipantForm(app.id)}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors"
                    >
                      <span>Responder Cuestionario</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* POST-TEST COLUMN */}
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl">
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <h3 className="font-bold text-slate-900 text-base">Aplicaciones POST-TEST</h3>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
              {postApps.length} Registradas
            </span>
          </div>

          <div className="space-y-4">
            {postApps.map(app => {
              const total = app.total_participants || 0;
              const completed = app.completed_participants || 0;
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

              return (
                <div
                  key={app.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase mb-1">
                        POST-TEST
                      </span>
                      <h4 className="font-bold text-slate-900 text-base">{app.name}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{app.questionnaire_title}</p>
                    </div>

                    <button
                      onClick={() => onDeleteApplication(app.id)}
                      className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                      title="Eliminar aplicación"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Progress completion bar */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="flex justify-between text-xs font-semibold text-slate-600">
                      <span>Progreso de respuestas</span>
                      <span>{completed} / {total} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button
                      onClick={() => onOpenParticipantForm(app.id)}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors"
                    >
                      <span>Responder Cuestionario</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Modal for Creating Application */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Crear Nueva Aplicación de Cuestionario</h3>
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Cuestionario Base</label>
                <select
                  value={selectedQuestId}
                  onChange={e => setSelectedQuestId(e.target.value)}
                  className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-white"
                >
                  {questionnaires.map(q => (
                    <option key={q.id} value={q.id}>
                      {q.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo de Aplicación</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAppType('pre_test')}
                    className={`p-3 rounded-xl border text-xs font-bold text-center transition-all ${
                      appType === 'pre_test'
                        ? 'bg-amber-50 border-amber-500 text-amber-900 ring-2 ring-amber-500/20'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    PRE-TEST (Evaluación Inicial)
                  </button>

                  <button
                    type="button"
                    onClick={() => setAppType('post_test')}
                    className={`p-3 rounded-xl border text-xs font-bold text-center transition-all ${
                      appType === 'post_test'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    POST-TEST (Evaluación Final)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre de la Aplicación</label>
                <input
                  type="text"
                  value={appName}
                  onChange={e => setAppName(e.target.value)}
                  placeholder="Ej: Evaluación Post-IA Marzo 2026"
                  required
                  className="w-full text-sm p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Participantes Asignados ({participants.length} Disponibles)
                </label>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-2">
                  <label className="flex items-center space-x-2 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectAllParticipants}
                      onChange={e => setSelectAllParticipants(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Asignar automáticamente todos los {participants.length} participantes activos</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs"
                >
                  Crear Aplicación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
