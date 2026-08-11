import React, { useState, useEffect } from 'react';
import { Participant, Questionnaire, TestApplication } from '../types';
import { api } from '../lib/api';
import {
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Send,
  Sparkles,
  Layers,
  HelpCircle,
  FileCheck,
  Search,
  User,
  Save,
  RotateCcw
} from 'lucide-react';

interface ParticipantFormProps {
  initialAppId?: string;
  onBackToAdmin?: () => void;
  onSubmitSuccess?: () => void;
}

export const ParticipantForm: React.FC<ParticipantFormProps> = ({
  initialAppId,
  onBackToAdmin,
  onSubmitSuccess
}) => {
  const [docNumber, setDocNumber] = useState('');
  const [sessionData, setSessionData] = useState<{ participant: Participant; assigned_applications: any[] } | null>(null);
  const [sessionError, setSessionError] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Selected test participant form data
  const [selectedTpId, setSelectedTpId] = useState<string>('');
  const [formData, setFormData] = useState<any | null>(null);
  const [isLoadingForm, setIsLoadingForm] = useState(false);

  // Local answers state: { [questionId: string]: number }
  const [answers, setAnswers] = useState<{ [qId: string]: number }>({});
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSubmittedSuccess, setIsSubmittedSuccess] = useState(false);
  const [validationError, setValidationError] = useState('');

  // Handle Lookup by DNI / Document Number
  const handleLookupParticipant = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!docNumber.trim()) return;

    setIsSearching(true);
    setSessionError('');
    try {
      const data = await api.getParticipantSession(docNumber.trim());
      setSessionData(data);
      if (data.assigned_applications.length > 0) {
        const matched = initialAppId
          ? data.assigned_applications.find((item: any) => item.application.id === initialAppId)
          : null;
        if (matched) {
          setSelectedTpId(matched.test_participant_id);
        } else {
          // Prioritize pending application (e.g. POST-TEST waiting to be answered)
          const pendingApp = data.assigned_applications.find((item: any) => item.status === 'pending');
          if (pendingApp) {
            setSelectedTpId(pendingApp.test_participant_id);
          } else {
            setSelectedTpId(data.assigned_applications[0].test_participant_id);
          }
        }
      }
    } catch (err: any) {
      setSessionError(err.message || 'No se encontró el participante registrado con este número de documento');
      setSessionData(null);
    } finally {
      setIsSearching(false);
    }
  };

  // Load Form when selectedTpId changes
  useEffect(() => {
    if (!selectedTpId) {
      setFormData(null);
      return;
    }

    const loadForm = async () => {
      setIsLoadingForm(true);
      try {
        const form = await api.getParticipantForm(selectedTpId);
        setFormData(form);

        // Populate initial answers from saved responses
        const initialAnswers: { [qId: string]: number } = {};
        if (form.saved_responses) {
          form.saved_responses.forEach((r: any) => {
            initialAnswers[r.question_id] = r.value;
          });
        }
        setAnswers(initialAnswers);
        setIsSubmittedSuccess(form.status === 'completed');
      } catch (err: any) {
        console.error('Error loading participant form:', err);
      } finally {
        setIsLoadingForm(false);
      }
    };

    loadForm();
  }, [selectedTpId]);

  // Handle Option Selection
  const handleSelectOption = (questionId: string, value: number) => {
    const updated = { ...answers, [questionId]: value };
    setAnswers(updated);
    setValidationError('');

    // Auto-save draft
    autoSaveDraft(questionId, value);
  };

  const autoSaveDraft = async (qId: string, val: number) => {
    if (!selectedTpId) return;
    setIsAutoSaving(true);
    try {
      await api.submitResponses(selectedTpId, [{ question_id: qId, value: val }], false);
    } catch (err) {
      console.error('Error auto saving draft:', err);
    } finally {
      setIsAutoSaving(false);
    }
  };

  // Validate and submit
  const handlePreSubmit = () => {
    if (!formData) return;
    const questions = formData.questionnaire.questions || [];
    const missing = questions.filter((q: any) => q.required && !answers[q.id]);

    if (missing.length > 0) {
      setValidationError(`Por favor responda todas las preguntas obligatorias. Faltan ${missing.length} preguntas por responder.`);
      return;
    }

    setValidationError('');
    setShowConfirmModal(true);
  };

  const handleFinalSubmit = async () => {
    if (!selectedTpId || !formData) return;
    setIsSubmitting(true);
    try {
      const payload = Object.entries(answers).map(([qId, val]) => ({
        question_id: qId,
        value: Number(val)
      }));

      await api.submitResponses(selectedTpId, payload, true);
      setIsSubmittedSuccess(true);
      setShowConfirmModal(false);

      if (docNumber) {
        api.getParticipantSession(docNumber.trim()).then(updated => {
          setSessionData(updated);
        }).catch(() => {});
      }

      if (onSubmitSuccess) {
        onSubmitSuccess();
      }
    } catch (err: any) {
      setValidationError(err.message || 'Error al enviar las respuestas');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetCurrentResponses = async () => {
    if (!selectedTpId) return;
    if (confirm('¿Desea borrar todas las respuestas registradas de esta evaluación para volver a responder desde cero?')) {
      try {
        setIsLoadingForm(true);
        await api.resetParticipantResponse(selectedTpId);
        setAnswers({});
        setIsSubmittedSuccess(false);
        if (docNumber) {
          const updated = await api.getParticipantSession(docNumber.trim());
          setSessionData(updated);
        }
        if (onSubmitSuccess) {
          onSubmitSuccess();
        }
      } catch (err: any) {
        alert(err.message || 'Error al reiniciar las respuestas');
      } finally {
        setIsLoadingForm(false);
      }
    }
  };

  // 1. Participant Authentication Screen
  if (!sessionData) {
    return (
      <div className="max-w-xl mx-auto space-y-6 pt-6">
        <div className="bg-white rounded-2xl border-t-8 border-t-blue-600 border-x border-b border-slate-200 shadow-md p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mx-auto">
              <User className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Acceso al Cuestionario</h2>
            <p className="text-sm text-slate-500">
              Ingrese su Número de Documento (DNI) para responder la evaluación asignada.
            </p>
          </div>

          {sessionError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{sessionError}</span>
            </div>
          )}

          <form onSubmit={handleLookupParticipant} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">
                Número de Documento / DNI
              </label>
              <input
                type="text"
                value={docNumber}
                onChange={e => setDocNumber(e.target.value)}
                placeholder="Ingrese su DNI (8 dígitos)"
                required
                className="w-full text-base font-mono p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={isSearching}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-xs transition-colors flex items-center justify-center space-x-2"
            >
              <Search className="w-4 h-4" />
              <span>{isSearching ? 'Buscando...' : 'Ingresar al Formulario'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Application Selected & Completed Screen
  if (isSubmittedSuccess) {
    const currentAssigned = sessionData.assigned_applications.find(a => a.test_participant_id === selectedTpId);

    return (
      <div className="max-w-xl mx-auto pt-8 space-y-4">
        {/* Test Selector if multiple assigned */}
        {sessionData.assigned_applications.length > 1 && (
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Evaluación Asignada:</span>
            <select
              value={selectedTpId}
              onChange={e => {
                const newTpId = e.target.value;
                setSelectedTpId(newTpId);
                const targetApp = sessionData.assigned_applications.find(a => a.test_participant_id === newTpId);
                if (targetApp && targetApp.status !== 'completed') {
                  setIsSubmittedSuccess(false);
                }
              }}
              className="text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg p-2"
            >
              {sessionData.assigned_applications.map(app => (
                <option key={app.test_participant_id} value={app.test_participant_id}>
                  [{app.application.type === 'pre_test' ? 'PRE-TEST' : 'POST-TEST'}] {app.application.name} ({app.status === 'completed' ? '✓ Completado' : '⏳ Pendiente'})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="bg-white rounded-2xl border-t-8 border-t-emerald-600 border-x border-b border-slate-200 shadow-md p-8 text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            {currentAssigned && (
              <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full mb-1">
                {currentAssigned.application.type === 'pre_test' ? 'PRE-TEST' : 'POST-TEST'}: {currentAssigned.application.name}
              </span>
            )}
            <h2 className="text-2xl font-bold text-slate-900">¡Respuestas Registradas!</h2>
            <p className="text-sm text-slate-600">
              Muchas gracias, <strong>{sessionData.participant.name}</strong>. Tus respuestas han sido guardadas exitosamente en el sistema de investigación.
            </p>
          </div>

          <div className="pt-4 flex flex-wrap justify-center gap-3">
            {sessionData.assigned_applications.find(a => a.status === 'pending' && a.test_participant_id !== selectedTpId) && (
              <button
                onClick={() => {
                  const pending = sessionData.assigned_applications.find(a => a.status === 'pending' && a.test_participant_id !== selectedTpId);
                  if (pending) {
                    setSelectedTpId(pending.test_participant_id);
                    setIsSubmittedSuccess(false);
                  }
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center space-x-1"
              >
                <span>Ir a responder evaluación pendiente →</span>
              </button>
            )}

            <button
              onClick={() => setIsSubmittedSuccess(false)}
              className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-xl border border-blue-200 transition-colors"
            >
              Modificar / Editar Respuestas
            </button>

            <button
              onClick={handleResetCurrentResponses}
              className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold rounded-xl border border-amber-200 transition-colors flex items-center space-x-1"
              title="Borrar las respuestas guardadas de esta evaluación para responder nuevamente desde cero"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar y Volver a Responder</span>
            </button>

            <button
              onClick={() => {
                setSessionData(null);
                setDocNumber('');
                setIsSubmittedSuccess(false);
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
            >
              Cerrar Sesión
            </button>

            {onBackToAdmin && (
              <button
                onClick={onBackToAdmin}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors"
              >
                Volver al Panel Admin
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. Main Google Forms Questionnaire Interface
  if (isLoadingForm || !formData) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center text-slate-500 font-medium">
        Cargando cuestionario...
      </div>
    );
  }

  const questionnaire = formData.questionnaire;
  const questions = questionnaire.questions || [];
  const dimensions = questionnaire.dimensions || [];

  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;
  const progressPct = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-20">
      
      {/* Participant Header Info Bar */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center justify-between text-xs">
        <div className="flex items-center space-x-2">
          <User className="w-4 h-4 text-indigo-400" />
          <span>Participante: <strong>{sessionData.participant.name}</strong> ({sessionData.participant.document_number})</span>
        </div>

        <button
          onClick={() => setSessionData(null)}
          className="text-slate-400 hover:text-white underline"
        >
          Cambiar Usuario
        </button>
      </div>

      {/* Test Application Selector if multiple assigned */}
      {sessionData.assigned_applications.length > 1 && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600">Evaluación activa:</span>
          <select
            value={selectedTpId}
            onChange={e => setSelectedTpId(e.target.value)}
            className="text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg p-2"
          >
            {sessionData.assigned_applications.map(app => (
              <option key={app.test_participant_id} value={app.test_participant_id}>
                [{app.application.type === 'pre_test' ? 'PRE-TEST' : 'POST-TEST'}] {app.application.name} ({app.status === 'completed' ? '✓ Completado' : '⏳ Pendiente por Responder'})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Sticky Progress & Auto-save bar */}
      <div className="sticky top-16 z-30 bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
          <span>Progreso: {answeredCount} de {totalQuestions} respondidas</span>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleResetCurrentResponses}
              className="text-[11px] font-semibold text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200 transition-colors flex items-center space-x-1"
              title="Borrar respuestas registradas de esta evaluación para responder desde cero"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reiniciar y Volver a Responder</span>
            </button>
            <span className="flex items-center text-indigo-600 font-bold">
              {isAutoSaving && <Save className="w-3.5 h-3.5 mr-1 animate-spin text-indigo-600" />}
              {progressPct}%
            </span>
          </div>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Main Google Forms Top Card */}
      <div className="bg-white rounded-xl border-t-8 border-t-blue-600 border-x border-b border-slate-200 shadow-xs p-6 sm:p-8 space-y-4">
        {/* Academic Header Banner */}
        <div className="border-b border-slate-200 pb-4 space-y-1 text-center sm:text-left">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 block">
            {questionnaire.institution || 'UNIVERSIDAD CÉSAR VALLEJO'}
          </span>
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
            {questionnaire.school || 'ESCUELA DE POSGRADO — MAESTRÍA EN INGENIERÍA DE SISTEMAS'}
          </span>
          <span className="inline-block mt-1 px-2.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold uppercase tracking-widest">
            {questionnaire.document_type || 'ANEXO 1: INSTRUMENTO DE RECOLECCIÓN DE DATOS'}
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
            {questionnaire.title}
          </h1>
          <div className="flex items-center space-x-2 text-xs text-slate-600 font-medium pt-1">
            <span className="font-bold text-slate-500 uppercase tracking-wider">Autor:</span>
            <span className="text-slate-900 font-semibold">{questionnaire.author || 'Tarazona Rodriguez, Jaime Alexander'}</span>
          </div>
        </div>

        {questionnaire.instructions && (
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg text-xs text-slate-800 space-y-2">
            <span className="font-bold uppercase tracking-wider text-[11px] text-blue-700 block">
              Instrucciones:
            </span>
            <p className="whitespace-pre-line text-slate-700 leading-relaxed font-normal">
              {questionnaire.instructions}
            </p>
          </div>
        )}

        {/* Likert Scale Key Box */}
        <div className="bg-blue-50/60 border border-blue-200 p-3.5 rounded-lg">
          <span className="text-[10px] font-bold uppercase tracking-widest text-blue-900 block mb-2">
            ESCALA DE VALORACIÓN (Marque la opción que mejor represente su experiencia):
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-center text-[11px] font-semibold text-slate-800">
            <div className="bg-white p-2 rounded border border-blue-100 shadow-2xs">
              <span className="block text-blue-700 font-bold">1</span>
              <span>Totalmente en desacuerdo</span>
            </div>
            <div className="bg-white p-2 rounded border border-blue-100 shadow-2xs">
              <span className="block text-blue-700 font-bold">2</span>
              <span>En desacuerdo</span>
            </div>
            <div className="bg-white p-2 rounded border border-blue-100 shadow-2xs">
              <span className="block text-blue-700 font-bold">3</span>
              <span>Ni de acuerdo ni en desacuerdo</span>
            </div>
            <div className="bg-white p-2 rounded border border-blue-100 shadow-2xs">
              <span className="block text-blue-700 font-bold">4</span>
              <span>De acuerdo</span>
            </div>
            <div className="bg-white p-2 rounded border border-blue-100 shadow-2xs">
              <span className="block text-blue-700 font-bold">5</span>
              <span>Totalmente de acuerdo</span>
            </div>
          </div>
        </div>
      </div>

      {/* Questions Stack grouped by Dimensions */}
      {dimensions.map((dim: any, dimIdx: number) => {
        const dimQuestions = questions.filter((q: any) => q.dimension_id === dim.id);

        return (
          <div key={dim.id} className="space-y-4">
            
            {/* Dimension Banner */}
            <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between shadow-xs border border-slate-800">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 block">
                  DIMENSIÓN {dimIdx + 1}
                </span>
                <h3 className="text-base font-bold text-white">{dim.name}</h3>
              </div>
            </div>

            {/* Questions in this dimension */}
            {dimQuestions.map((q: any) => {
              const selectedVal = answers[q.id];

              return (
                <div
                  key={q.id}
                  className={`bg-white rounded-xl border p-5 shadow-xs space-y-4 transition-all ${
                    validationError && !selectedVal
                      ? 'border-rose-400 ring-2 ring-rose-100'
                      : selectedVal
                      ? 'border-blue-300 bg-blue-50/20'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="font-semibold text-slate-900 text-sm leading-relaxed">
                    {q.question}
                    {q.required && <span className="text-rose-500 ml-1 font-bold">*</span>}
                  </div>

                  {/* Likert 1..5 Radio Buttons */}
                  <div className="space-y-2 pt-1">
                    {[
                      { val: 1, label: 'Totalmente en desacuerdo' },
                      { val: 2, label: 'En desacuerdo' },
                      { val: 3, label: 'Ni de acuerdo ni en desacuerdo' },
                      { val: 4, label: 'De acuerdo' },
                      { val: 5, label: 'Totalmente de acuerdo' }
                    ].map(opt => {
                      const isChecked = selectedVal === opt.val;
                      return (
                        <label
                          key={opt.val}
                          onClick={() => handleSelectOption(q.id, opt.val)}
                          className={`flex items-center space-x-3 p-3 rounded-lg border text-xs cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-blue-50 border-blue-600 text-blue-900 font-bold ring-1 ring-blue-600/20'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              isChecked ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                            }`}
                          >
                            {isChecked && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                          <span>
                            <strong className="text-slate-900 mr-1.5">[{opt.val}]</strong> {opt.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}

      {/* Validation Error Banner */}
      {validationError && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Submit Button */}
      <div className="pt-4 flex justify-end">
        <button
          type="button"
          onClick={handlePreSubmit}
          className="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-xs transition-colors flex items-center space-x-2"
        >
          <Send className="w-4 h-4" />
          <span>Enviar Cuestionario</span>
        </button>
      </div>

      {/* Final Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900 uppercase tracking-tight">¿Confirmar envío definitivo?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Está a punto de enviar sus respuestas para <strong>{questionnaire.title}</strong>. Una vez enviadas no podrán ser modificadas.
            </p>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Revisar
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="px-5 py-2 text-xs font-bold uppercase tracking-wider bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-xs"
              >
                {isSubmitting ? 'Enviando...' : 'Sí, Enviar Cuestionario'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
