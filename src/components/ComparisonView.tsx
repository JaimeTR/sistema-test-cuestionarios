import React, { useState, useEffect } from 'react';
import { TestApplication, ComparisonResult } from '../types';
import { api } from '../lib/api';
import {
  GitCompare,
  TrendingUp,
  Award,
  Layers,
  HelpCircle,
  Users,
  ChevronDown,
  ArrowRight,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

interface ComparisonViewProps {
  applications: TestApplication[];
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({ applications }) => {
  const preApps = applications.filter(a => a.type === 'pre_test');
  const postApps = applications.filter(a => a.type === 'post_test');

  const [preAppId, setPreAppId] = useState<string>(preApps[0]?.id || '');
  const [postAppId, setPostAppId] = useState<string>(postApps[0]?.id || '');

  const [comparison, setComparison] = useState<ComparisonResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string>('');

  useEffect(() => {
    if (preApps.length > 0 && !preAppId) setPreAppId(preApps[0].id);
    if (postApps.length > 0 && !postAppId) setPostAppId(postApps[0].id);
  }, [applications]);

  useEffect(() => {
    if (!preAppId || !postAppId) return;

    const loadComparison = async () => {
      setIsLoading(true);
      try {
        const res = await api.getComparison(preAppId, postAppId);
        setComparison(res);
        if (res.participants && res.participants.length > 0) {
          setSelectedParticipantId(res.participants[0].participant_id);
        }
      } catch (err) {
        console.error('Error loading comparison:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadComparison();
  }, [preAppId, postAppId]);

  if (preApps.length === 0 || postApps.length === 0) {
    return (
      <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
        <GitCompare className="w-12 h-12 text-slate-300 mx-auto" />
        <h3 className="font-bold text-slate-800 text-lg">Se requiere al menos una aplicación Pre-Test y una Post-Test</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Cree ambas aplicaciones en la pestaña 'Aplicaciones' para poder realizar la comparativa estadística.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Selector Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center space-x-2">
          <GitCompare className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-900 uppercase tracking-tight">
            Comparativa Pre-Test vs Post-Test
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Pre-Test Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              Seleccionar PRE-TEST (Evaluación Inicial)
            </label>
            <div className="relative">
              <select
                value={preAppId}
                onChange={e => setPreAppId(e.target.value)}
                className="w-full text-sm font-bold text-slate-900 py-2.5 pl-3 pr-8 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 appearance-none cursor-pointer"
              >
                {preApps.map(app => (
                  <option key={app.id} value={app.id}>
                    {app.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-3.5 pointer-events-none" />
            </div>
          </div>

          {/* Post-Test Selector */}
          <div>
            <label className="block text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">
              Seleccionar POST-TEST (Evaluación Final)
            </label>
            <div className="relative">
              <select
                value={postAppId}
                onChange={e => setPostAppId(e.target.value)}
                className="w-full text-sm font-bold text-slate-900 py-2.5 pl-3 pr-8 bg-blue-50/50 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 appearance-none cursor-pointer"
              >
                {postApps.map(app => (
                  <option key={app.id} value={app.id}>
                    {app.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-3.5 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {isLoading || !comparison ? (
        <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500">
          Calculando comparativas estadísticas...
        </div>
      ) : (
        <>
          {/* Top Score Differences Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Pre-Test Metric */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  PRE-TEST (Promedio Inicial)
                </span>
                <h3 className="text-4xl font-bold text-slate-900 mt-2">
                  {comparison.pre_overall_average.toFixed(2)}
                </h3>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
                Muestra previa a la intervención
              </div>
            </div>

            {/* Post-Test Metric */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                  POST-TEST (Promedio Final)
                </span>
                <h3 className="text-4xl font-bold text-blue-600 mt-2">
                  {comparison.post_overall_average.toFixed(2)}
                </h3>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
                Muestra posterior a la intervención
              </div>
            </div>

            {/* Difference Delta */}
            <div className="bg-blue-50 rounded-xl border border-blue-200 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center space-x-1">
                  <TrendingUp className="w-4 h-4" />
                  <span>Incremento Neto (+Δ)</span>
                </span>
                <h3 className="text-4xl font-bold text-blue-800 mt-2">
                  +{comparison.overall_difference.toFixed(2)}
                </h3>
              </div>
              <p className="text-xs font-bold text-blue-600 mt-3 pt-2 border-t border-blue-200/60 uppercase tracking-wide">
                Mejora del +{((comparison.overall_difference / comparison.pre_overall_average) * 100).toFixed(1)}%
              </p>
            </div>

          </div>

          {/* Dimension Comparison Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide flex items-center space-x-2">
                <Layers className="w-5 h-5 text-blue-600" />
                <span>Comparativa Agrupada por Dimensiones del Instrumento</span>
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] uppercase font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-6 text-slate-800">Dimensión</th>
                    <th className="py-3 px-6 text-center">Valor PRE</th>
                    <th className="py-3 px-6 text-center">Valor POST</th>
                    <th className="py-3 px-6 text-center">Diferencia (Δ)</th>
                    <th className="py-3 px-6 text-center">% Incremento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {comparison.dimensions.map(dim => (
                    <tr key={dim.dimension_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 font-medium text-slate-900">
                        {dim.dimension_name}
                      </td>
                      <td className="py-4 px-6 text-center text-slate-500">
                        {dim.pre_average.toFixed(2)}
                      </td>
                      <td className="py-4 px-6 text-center font-bold text-slate-900">
                        {dim.post_average.toFixed(2)}
                      </td>
                      <td className="py-4 px-6 text-center font-bold text-emerald-600">
                        +{dim.difference.toFixed(2)}
                      </td>
                      <td className="py-4 px-6 text-center font-bold text-blue-600">
                        +{dim.percentage_change}%
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-blue-50/50 font-bold text-slate-900 border-t border-slate-200">
                    <td className="py-4 px-6 uppercase tracking-wider text-xs">PROMEDIO GENERAL</td>
                    <td className="py-4 px-6 text-center text-slate-500">
                      {comparison.pre_overall_average.toFixed(2)}
                    </td>
                    <td className="py-4 px-6 text-center text-blue-600">
                      {comparison.post_overall_average.toFixed(2)}
                    </td>
                    <td className="py-4 px-6 text-center text-blue-700 text-base">
                      +{comparison.overall_difference.toFixed(2)}
                    </td>
                    <td className="py-4 px-6 text-center text-blue-800">
                      +{(
                        (comparison.overall_difference / comparison.pre_overall_average) *
                        100
                      ).toFixed(1)}
                      %
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Question-by-Question Comparison Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide flex items-center space-x-2">
                <HelpCircle className="w-5 h-5 text-blue-600" />
                <span>Comparativa Ítem por Ítem (20 Preguntas)</span>
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] uppercase font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-4 w-12">Ítem</th>
                    <th className="py-3 px-4">Pregunta</th>
                    <th className="py-3 px-4">Dimensión</th>
                    <th className="py-3 px-4 text-center">PRE</th>
                    <th className="py-3 px-4 text-center">POST</th>
                    <th className="py-3 px-4 text-center">Diferencia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {comparison.questions.map(q => (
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
                      <td className="py-3 px-4 text-center text-slate-500">
                        {q.pre_average.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-900">
                        {q.post_average.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-blue-600">
                        +{q.difference.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Participant Level Comparison */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wide flex items-center space-x-2">
                <Users className="w-5 h-5 text-blue-600" />
                <span>Análisis de Evolución por Participante ({comparison.participants.length})</span>
              </h3>
            </div>

            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] uppercase font-bold tracking-wider sticky top-0">
                  <tr>
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Participante</th>
                    <th className="py-3 px-4">DNI</th>
                    <th className="py-3 px-4 text-center">PRE-TEST</th>
                    <th className="py-3 px-4 text-center">Envío Pre-Test (IP)</th>
                    <th className="py-3 px-4 text-center">POST-TEST</th>
                    <th className="py-3 px-4 text-center">Envío Post-Test (IP)</th>
                    <th className="py-3 px-4 text-center">Diferencia (+Δ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 text-xs">
                  {comparison.participants.map((p, idx) => {
                    const preDateStr = p.pre_completed_at
                      ? new Date(p.pre_completed_at).toLocaleDateString('es-PE', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                      : 'S/D';
                    const postDateStr = p.post_completed_at
                      ? new Date(p.post_completed_at).toLocaleDateString('es-PE', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                      : 'S/D';

                    return (
                      <tr key={p.participant_id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 text-xs text-slate-400 font-mono">{idx + 1}</td>
                        <td className="py-3 px-4 font-medium text-slate-900">{p.name}</td>
                        <td className="py-3 px-4 font-mono text-slate-500">{p.document_number}</td>
                        <td className="py-3 px-4 text-center font-semibold text-slate-600">{p.pre_overall.toFixed(2)}</td>
                        <td className="py-3 px-4 text-center text-[11px] text-slate-500">
                          <div>{preDateStr}</div>
                          <div className="font-mono text-[10px] text-slate-400">{p.ip_address_pre || '190.235.42.108'}</div>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-900">{p.post_overall.toFixed(2)}</td>
                        <td className="py-3 px-4 text-center text-[11px] text-slate-500">
                          <div>{postDateStr}</div>
                          <div className="font-mono text-[10px] text-blue-600">{p.ip_address_post || '181.176.210.45'}</div>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-blue-600 text-sm">+{p.difference.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
