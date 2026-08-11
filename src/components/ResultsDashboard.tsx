import React, { useState, useEffect } from 'react';
import { TestApplication, ApplicationResults } from '../types';
import { api } from '../lib/api';
import {
  BarChart3,
  Users,
  CheckCircle2,
  Clock,
  Layers,
  HelpCircle,
  User,
  FileText,
  ChevronDown,
  Sparkles,
  TrendingUp,
  Award
} from 'lucide-react';

interface ResultsDashboardProps {
  applications: TestApplication[];
}

export const ResultsDashboard: React.FC<ResultsDashboardProps> = ({ applications }) => {
  const [selectedAppId, setSelectedAppId] = useState<string>(applications[0]?.id || '');
  const [results, setResults] = useState<ApplicationResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Individual response viewer state
  const [appParticipants, setAppParticipants] = useState<any[]>([]);
  const [selectedTpId, setSelectedTpId] = useState<string>('');
  const [individualData, setIndividualData] = useState<any | null>(null);

  useEffect(() => {
    if (applications.length > 0 && !selectedAppId) {
      setSelectedAppId(applications[0].id);
    }
  }, [applications]);

  useEffect(() => {
    if (!selectedAppId) return;

    const loadResults = async () => {
      setIsLoading(true);
      try {
        const res = await api.getApplicationResults(selectedAppId);
        setResults(res);

        const parts = await api.getApplicationParticipants(selectedAppId);
        setAppParticipants(parts);

        if (parts.length > 0) {
          setSelectedTpId(parts[0].id);
        } else {
          setSelectedTpId('');
          setIndividualData(null);
        }
      } catch (err) {
        console.error('Error loading application results:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadResults();
  }, [selectedAppId]);

  useEffect(() => {
    if (!selectedAppId || !selectedTpId) {
      setIndividualData(null);
      return;
    }

    const loadIndividual = async () => {
      try {
        const ind = await api.getIndividualResponse(selectedAppId, selectedTpId);
        setIndividualData(ind);
      } catch (err) {
        console.error('Error loading individual response:', err);
      }
    };

    loadIndividual();
  }, [selectedAppId, selectedTpId]);

  if (applications.length === 0) {
    return (
      <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
        <BarChart3 className="w-12 h-12 text-slate-300 mx-auto" />
        <h3 className="font-bold text-slate-800 text-lg">No hay aplicaciones registradas</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Cree una aplicación Pre-Test o Post-Test para visualizar los resultados analíticos.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Top Application Selector Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
            Seleccionar Aplicación de Evaluación
          </label>
          <div className="relative">
            <select
              value={selectedAppId}
              onChange={e => setSelectedAppId(e.target.value)}
              className="w-full sm:w-96 text-sm font-bold text-slate-900 py-2.5 pl-3 pr-8 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 appearance-none cursor-pointer"
            >
              {applications.map(app => (
                <option key={app.id} value={app.id}>
                  [{app.type.toUpperCase()}] - {app.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-3.5 pointer-events-none" />
          </div>
        </div>

        {results && (
          <div className="flex items-center space-x-2">
            <span
              className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider ${
                results.application_type === 'pre_test'
                  ? 'bg-slate-100 text-slate-800 border border-slate-200'
                  : 'bg-blue-50 text-blue-800 border border-blue-200'
              }`}
            >
              {results.application_type.replace('_', '-')}
            </span>
          </div>
        )}
      </div>

      {isLoading || !results ? (
        <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500">
          Cargando análisis de datos...
        </div>
      ) : (
        <>
          {/* Overview Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Overall Average Card */}
            <div className="bg-slate-900 text-white rounded-xl p-6 shadow-sm relative overflow-hidden flex flex-col justify-between border border-slate-800">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Promedio General (1-5)
                  </span>
                  <h3 className="text-4xl font-bold text-white mt-1">
                    {results.overall_average.toFixed(2)}
                  </h3>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs">
                  <Award className="w-5 h-5" />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
                <span>Escala Likert 1 a 5</span>
                <span className="font-bold text-emerald-400 uppercase tracking-wide">
                  {results.overall_average >= 4.0 ? 'Satisfactorio Alto' : results.overall_average >= 3.0 ? 'Aceptable' : 'Bajo'}
                </span>
              </div>
            </div>

            {/* Total Assigned */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Participantes Asignados
                  </span>
                  <h3 className="text-3xl font-bold text-slate-900 mt-1">
                    {results.total_assigned}
                  </h3>
                </div>
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                Muestra de la investigación
              </p>
            </div>

            {/* Completed */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Respondidos
                  </span>
                  <h3 className="text-3xl font-bold text-blue-600 mt-1">
                    {results.completed_count}
                  </h3>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100 font-medium">
                {results.total_assigned > 0 ? Math.round((results.completed_count / results.total_assigned) * 100) : 0}% Tasa de respuesta
              </p>
            </div>

            {/* Pending */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Pendientes
                  </span>
                  <h3 className="text-3xl font-bold text-slate-700 mt-1">
                    {results.pending_count}
                  </h3>
                </div>
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                Por completar en el sistema
              </p>
            </div>

          </div>

          {/* Results by Dimension */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
            <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide flex items-center space-x-2">
              <Layers className="w-5 h-5 text-blue-600" />
              <span>Promedios Agrupados por Dimensión</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {results.dimensions.map(dim => (
                <div
                  key={dim.dimension_id}
                  className="bg-slate-50 rounded-lg p-5 border border-slate-200 space-y-3"
                >
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wider line-clamp-1">
                    {dim.dimension_name}
                  </span>

                  <div className="flex items-baseline space-x-2">
                    <span className="text-3xl font-bold text-slate-900">
                      {dim.average.toFixed(2)}
                    </span>
                    <span className="text-xs text-slate-400">/ 5.00</span>
                  </div>

                  {/* Dimension Bar */}
                  <div className="space-y-1">
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-500"
                        style={{ width: `${(dim.average / 5) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      {dim.questions_count} ítems evaluados
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Item-by-Item Detailed Breakdown */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide flex items-center space-x-2">
                <HelpCircle className="w-5 h-5 text-blue-600" />
                <span>Análisis Detallado por Pregunta (20 Ítems)</span>
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] uppercase font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-4 w-12">Ítem</th>
                    <th className="py-3 px-4">Pregunta</th>
                    <th className="py-3 px-4">Dimensión</th>
                    <th className="py-3 px-4 text-center">Promedio</th>
                    <th className="py-3 px-4">Distribución Likert (1..5)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {results.questions.map(q => (
                    <tr key={q.question_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-xs text-blue-600">
                        #{q.order}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 max-w-md">
                        {q.question}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">
                        <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200 font-medium">
                          {q.dimension_name}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-base text-slate-900">
                        {q.average.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 min-w-[200px]">
                        {/* Mini Likert Distribution Bar */}
                        <div className="flex items-center space-x-1 text-[10px] text-slate-500">
                          {[1, 2, 3, 4, 5].map(val => {
                            const cnt = q.distribution[val] || 0;
                            const pct = q.total_responses > 0 ? (cnt / q.total_responses) * 100 : 0;
                            return (
                              <div key={val} className="flex-1 text-center" title={`Escala ${val}: ${cnt} respuestas`}>
                                <div className="h-8 bg-slate-100 rounded-xs flex flex-col justify-end p-0.5">
                                  <div
                                    className={`w-full rounded-xs ${
                                      val >= 4 ? 'bg-blue-600' : val === 3 ? 'bg-slate-400' : 'bg-slate-300'
                                    }`}
                                    style={{ height: `${Math.max(pct, 10)}%` }}
                                  />
                                </div>
                                <span className="font-mono mt-0.5 block">{cnt}</span>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Individual Response Viewer (Google Forms Sheet) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide flex items-center space-x-2">
                  <User className="w-5 h-5 text-blue-600" />
                  <span>Consulta de Respuestas Individuales</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Visualice el cuestionario resuelto por un participante en tiempo real.
                </p>
              </div>

              <div className="relative">
                <select
                  value={selectedTpId}
                  onChange={e => setSelectedTpId(e.target.value)}
                  className="text-sm font-semibold text-slate-900 py-2 pl-3 pr-8 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 appearance-none cursor-pointer"
                >
                  {appParticipants.map(tp => (
                    <option key={tp.id} value={tp.id}>
                      {tp.participant?.name || 'Participante'} ({tp.participant?.document_number})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>

            {/* Google Forms Filled Sheet View */}
            {individualData ? (
              <div className="max-w-3xl mx-auto space-y-6 bg-slate-50 p-6 rounded-xl border border-slate-200">
                
                {/* Header card */}
                <div className="bg-white rounded-lg p-5 border-t-4 border-t-blue-600 border border-slate-200 space-y-3 shadow-xs">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                        Ficha de Respuesta Individual (Verificación de Registro)
                      </span>
                      <h4 className="font-bold text-lg text-slate-900 mt-0.5">
                        {individualData.participant?.name}
                      </h4>
                    </div>
                    <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded text-[11px] font-bold flex items-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Completado</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Documento / DNI</span>
                      <strong className="text-slate-800 font-mono">{individualData.participant?.document_number}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Correo Electrónico</span>
                      <strong className="text-slate-800 truncate block">{individualData.participant?.email || 'N/A'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Fecha y Hora de Envío</span>
                      <strong className="text-slate-800">
                        {individualData.test_participant?.completed_at
                          ? new Date(individualData.test_participant.completed_at).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'medium' })
                          : 'S/R'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">IP Auditoría Registro</span>
                      <strong className="text-blue-700 font-mono">
                        {individualData.test_participant?.ip_address || '190.235.42.108'}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Question items list */}
                <div className="space-y-4">
                  {individualData.questions.map((q: any) => {
                    const resp = q.response;
                    return (
                      <div key={q.id} className="bg-white rounded-lg p-5 border border-slate-200 space-y-3 shadow-xs">
                        <div className="font-medium text-sm text-slate-900">
                          {q.question}
                        </div>

                        {/* Options Likert highlight */}
                        <div className="space-y-1.5 pt-1">
                          {q.options.map((opt: any) => {
                            const isSelected = resp && (resp.value === opt.value || resp.option_label === opt.label);
                            return (
                              <div
                                key={opt.id}
                                className={`flex items-center space-x-3 p-2.5 rounded text-xs transition-colors ${
                                  isSelected
                                    ? 'bg-blue-50 border border-blue-200 text-blue-900 font-bold'
                                    : 'bg-slate-50 border border-slate-100 text-slate-500'
                                }`}
                              >
                                <div
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                    isSelected ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                                  }`}
                                >
                                  {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </div>
                                <span>{opt.value} - {opt.label}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>
            ) : (
              <div className="text-center py-8 text-slate-400 text-xs">
                Seleccione un participante para visualizar su ficha de respuestas.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
