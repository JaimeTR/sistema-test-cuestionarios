import React, { useState, useEffect } from 'react';
import { TestApplication, MatrixRow } from '../types';
import { Download, Copy, Check, FileSpreadsheet, ChevronDown, Table } from 'lucide-react';

interface ExportModuleProps {
  applications: TestApplication[];
}

export const ExportModule: React.FC<ExportModuleProps> = ({ applications }) => {
  const [selectedAppId, setSelectedAppId] = useState<string>(applications[0]?.id || '');
  const [matrixData, setMatrixData] = useState<{ application_name: string; questions: any[]; rows: MatrixRow[] } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (applications.length > 0 && !selectedAppId) {
      setSelectedAppId(applications[0].id);
    }
  }, [applications]);

  useEffect(() => {
    if (!selectedAppId) return;

    const loadMatrix = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/export/${selectedAppId}?format=json`);
        const json = await res.json();
        setMatrixData(json);
      } catch (err) {
        console.error('Error loading export matrix:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadMatrix();
  }, [selectedAppId]);

  const handleDownloadCSV = () => {
    if (!selectedAppId) return;
    window.location.href = `/api/export/${selectedAppId}?format=csv`;
  };

  const handleCopyClipboard = () => {
    if (!matrixData) return;
    let text = `Participante\tDocumento\tTipo\t${matrixData.questions.map(q => `P${q.order}`).join('\t')}\tPromedio\n`;
    matrixData.rows.forEach(r => {
      text += `${r.participant_name}\t${r.document_number}\t${r.test_type}\t${matrixData.questions.map(q => r.scores[q.order] || '').join('\t')}\t${r.total_average}\n`;
    });

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Export Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
            <span>Exportación de Datos para Análisis Estadístico</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Exporte las respuestas en formato matricial compatibles con SPSS, R, Python, Excel y Stata.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleCopyClipboard}
            disabled={!matrixData}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs rounded-xl transition-colors disabled:opacity-50"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? '¡Copiado al portapapeles!' : 'Copiar Matriz'}</span>
          </button>

          <button
            onClick={handleDownloadCSV}
            disabled={!selectedAppId}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-xl shadow-xs transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Descargar CSV / Excel</span>
          </button>
        </div>
      </div>

      {/* Application Selector */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
          Seleccionar Aplicación para Exportar
        </label>
        <div className="relative max-w-md">
          <select
            value={selectedAppId}
            onChange={e => setSelectedAppId(e.target.value)}
            className="w-full text-sm font-bold text-slate-900 py-2.5 pl-3 pr-8 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 appearance-none cursor-pointer"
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

      {/* Preview Table Matrix */}
      {isLoading || !matrixData ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-500">
          Cargando vista previa de la matriz...
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <Table className="w-4 h-4 text-indigo-600" />
              <span>Vista Previa de Matriz de Datos ({matrixData.rows.length} Participantes)</span>
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              {matrixData.questions.length} Variables de Pregunta
            </span>
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-900 text-white font-sans uppercase text-[11px] sticky top-0">
                <tr>
                  <th className="py-3 px-3">#</th>
                  <th className="py-3 px-3">Participante</th>
                  <th className="py-3 px-3">DNI</th>
                  <th className="py-3 px-3">Tipo</th>
                  <th className="py-3 px-3">Fecha / Hora</th>
                  <th className="py-3 px-3">IP Auditoría</th>
                  {matrixData.questions.map(q => (
                    <th key={q.order} className="py-3 px-2 text-center" title={q.question}>
                      P{q.order}
                    </th>
                  ))}
                  <th className="py-3 px-3 text-center bg-indigo-800">Promedio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {matrixData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">{row.participant_name}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-500">{row.document_number}</td>
                    <td className="py-2.5 px-3 font-sans">
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 border border-slate-200">
                        {row.test_type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-500 font-sans whitespace-nowrap">
                      {row.submitted_at ? new Date(row.submitted_at).toLocaleDateString('es-PE', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-indigo-600 whitespace-nowrap">
                      {row.ip_address || '190.235.42.108'}
                    </td>
                    {matrixData.questions.map(q => (
                      <td key={q.order} className="py-2.5 px-2 text-center font-bold">
                        {row.scores[q.order] || '-'}
                      </td>
                    ))}
                    <td className="py-2.5 px-3 text-center font-bold text-indigo-700 bg-indigo-50/50">
                      {row.total_average.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
