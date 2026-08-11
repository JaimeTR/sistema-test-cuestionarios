import React, { useState, useEffect } from 'react';
import { Questionnaire, Participant, TestApplication } from './types';
import { api } from './lib/api';
import { getStoredUser, clearAuth, AuthUser } from './lib/auth';
import { LoginPage } from './components/LoginPage';
import { Header } from './components/Header';
import { NavigationTabs, AdminTab } from './components/NavigationTabs';
import { QuestionnaireList } from './components/QuestionnaireList';
import { QuestionnaireEditor } from './components/QuestionnaireEditor';
import { ApplicationsManager } from './components/ApplicationsManager';
import { ParticipantsManager } from './components/ParticipantsManager';
import { ResultsDashboard } from './components/ResultsDashboard';
import { ComparisonView } from './components/ComparisonView';
import { ExportModule } from './components/ExportModule';
import { ParticipantForm } from './components/ParticipantForm';

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getStoredUser());
  const [currentView, setCurrentView] = useState<'panel' | 'participant'>('panel');
  const [activeTab, setActiveTab] = useState<AdminTab>('cuestionarios');

  // Master lists state
  const [questionnaires, setQuestionnaires] = useState<Questionnaire[]>([]);
  const [applications, setApplications] = useState<TestApplication[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isResettingDemo, setIsResettingDemo] = useState(false);

  // Selected questionnaire for Editor view
  const [selectedQuestionnaire, setSelectedQuestionnaire] = useState<Questionnaire | null>(null);

  // Initial Data Load
  const reloadData = async () => {
    setIsLoadingData(true);
    try {
      const [qList, aList, pList] = await Promise.all([
        api.getQuestionnaires(),
        api.getApplications(),
        api.getParticipants()
      ]);
      setQuestionnaires(qList);
      setApplications(aList);
      setParticipants(pList);

      // If viewing editor, refresh details
      if (selectedQuestionnaire) {
        const refreshed = await api.getQuestionnaire(selectedQuestionnaire.id);
        setSelectedQuestionnaire(refreshed);
      }
    } catch (err) {
      console.error('Error reloading app data:', err);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      reloadData();
    }
  }, [currentUser]);

  // Demo Reset Handler
  const handleResetDemo = async () => {
    if (!confirm('¿Desea restablecer todos los datos a la configuración inicial (30 participantes, Pre-Test y Post-Test)?')) {
      return;
    }
    setIsResettingDemo(true);
    try {
      await api.resetDemoData();
      setSelectedQuestionnaire(null);
      await reloadData();
    } catch (err) {
      console.error('Error resetting demo:', err);
    } finally {
      setIsResettingDemo(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    setCurrentUser(null);
    setSelectedQuestionnaire(null);
  };

  // Si no hay usuario autenticado, mostrar pantalla de login
  if (!currentUser) {
    return <LoginPage onLogin={user => setCurrentUser(user)} />;
  }

  // Questionnaire Handlers
  const handleSelectQuestionnaire = async (q: Questionnaire) => {
    try {
      const fullQ = await api.getQuestionnaire(q.id);
      setSelectedQuestionnaire(fullQ);
    } catch (err) {
      console.error('Error fetching questionnaire detail:', err);
    }
  };

  const handleCreateNewQuestionnaire = async () => {
    try {
      const newQ = await api.createQuestionnaire({
        title: 'Nuevo Cuestionario de Evaluación',
        description: 'Descripción del cuestionario...',
        instructions: 'Instrucciones para los participantes...'
      });
      await reloadData();
      const fullQ = await api.getQuestionnaire(newQ.id);
      setSelectedQuestionnaire(fullQ);
    } catch (err) {
      console.error('Error creating questionnaire:', err);
    }
  };

  const handleDuplicateQuestionnaire = async (id: string) => {
    try {
      await api.duplicateQuestionnaire(id);
      await reloadData();
    } catch (err) {
      console.error('Error duplicating questionnaire:', err);
    }
  };

  const handleDeleteQuestionnaire = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar este cuestionario y todas sus dimensiones/preguntas?')) return;
    try {
      await api.deleteQuestionnaire(id, true);
      await reloadData();
    } catch (err: any) {
      alert(err.message || 'Error al eliminar el cuestionario');
    }
  };

  const handleStatusChange = async (id: string, status: 'published' | 'closed' | 'draft') => {
    try {
      await api.updateQuestionnaire(id, { status });
      await reloadData();
    } catch (err) {
      console.error('Error changing questionnaire status:', err);
    }
  };

  // Editor detail operations
  const handleUpdateMeta = async (data: Partial<Questionnaire>) => {
    if (!selectedQuestionnaire) return;
    await api.updateQuestionnaire(selectedQuestionnaire.id, data);
    await reloadData();
  };

  const handleAddDimension = async (name: string, description?: string) => {
    if (!selectedQuestionnaire) return;
    await api.addDimension(selectedQuestionnaire.id, name, description);
    await reloadData();
  };

  const handleUpdateDimension = async (dimId: string, data: Partial<any>) => {
    if (!selectedQuestionnaire) return;
    await api.updateDimension(selectedQuestionnaire.id, dimId, data);
    await reloadData();
  };

  const handleDeleteDimension = async (dimId: string) => {
    if (!selectedQuestionnaire) return;
    await api.deleteDimension(selectedQuestionnaire.id, dimId);
    await reloadData();
  };

  const handleAddQuestion = async (data: { question: string; dimension_id?: string; type?: string; required?: boolean }) => {
    if (!selectedQuestionnaire) return;
    await api.addQuestion(selectedQuestionnaire.id, data);
    await reloadData();
  };

  const handleUpdateQuestion = async (qId: string, data: Partial<any>) => {
    if (!selectedQuestionnaire) return;
    await api.updateQuestion(selectedQuestionnaire.id, qId, data);
    await reloadData();
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!selectedQuestionnaire) return;
    await api.deleteQuestion(selectedQuestionnaire.id, qId);
    await reloadData();
  };

  // Participant CRUD Handlers
  const handleCreateParticipant = async (data: { name: string; email?: string; document_number: string }) => {
    await api.createParticipant(data);
    await reloadData();
  };

  const handleUpdateParticipant = async (id: string, data: Partial<Participant>) => {
    await api.updateParticipant(id, data);
    await reloadData();
  };

  const handleDeleteParticipant = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar este participante?')) return;
    await api.deleteParticipant(id);
    await reloadData();
  };

  // Application Handlers
  const handleCreateApplication = async (data: {
    questionnaire_id: string;
    type: 'pre_test' | 'post_test';
    name: string;
    participant_ids?: string[];
  }) => {
    await api.createApplication(data);
    await reloadData();
  };

  const handleDeleteApplication = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar esta aplicación de test?')) return;
    await api.deleteApplication(id);
    await reloadData();
  };

  const handleAssignParticipants = async (appId: string, pIds: string[]) => {
    await api.assignParticipants(appId, pIds);
    await reloadData();
  };

  const handleResetApplicationResponses = async (appId: string) => {
    if (confirm('¿Está seguro de reiniciar las respuestas de esta aplicación? Todas las respuestas serán borradas y los participantes volverán a quedar pendientes.')) {
      await api.resetApplicationResponses(appId);
      await reloadData();
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-900 antialiased flex flex-col">
      {/* Global Header */}
      <Header
        currentView={currentView}
        onViewChange={v => {
          setCurrentView(v);
          setSelectedQuestionnaire(null);
        }}
        onResetDemo={handleResetDemo}
        isResetting={isResettingDemo}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Admin Panel View */}
      {currentView === 'panel' && (
        <>
          <NavigationTabs
            activeTab={activeTab}
            onTabChange={t => {
              setActiveTab(t);
              setSelectedQuestionnaire(null);
            }}
          />

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {isLoadingData ? (
              <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-500 font-medium">
                Cargando datos del sistema...
              </div>
            ) : selectedQuestionnaire ? (
              <QuestionnaireEditor
                questionnaire={selectedQuestionnaire}
                onBack={() => setSelectedQuestionnaire(null)}
                onUpdateMetadata={handleUpdateMeta}
                onAddDimension={handleAddDimension}
                onUpdateDimension={handleUpdateDimension}
                onDeleteDimension={handleDeleteDimension}
                onAddQuestion={handleAddQuestion}
                onUpdateQuestion={handleUpdateQuestion}
                onDeleteQuestion={handleDeleteQuestion}
              />
            ) : (
              <>
                {activeTab === 'cuestionarios' && (
                  <QuestionnaireList
                    questionnaires={questionnaires}
                    onSelect={handleSelectQuestionnaire}
                    onCreateNew={handleCreateNewQuestionnaire}
                    onDuplicate={handleDuplicateQuestionnaire}
                    onDelete={handleDeleteQuestionnaire}
                    onStatusChange={handleStatusChange}
                  />
                )}

                {activeTab === 'aplicaciones' && (
                  <ApplicationsManager
                    applications={applications}
                    questionnaires={questionnaires}
                    participants={participants}
                    onCreateApplication={handleCreateApplication}
                    onDeleteApplication={handleDeleteApplication}
                    onAssignParticipants={handleAssignParticipants}
                    onResetResponses={handleResetApplicationResponses}
                    onOpenParticipantForm={appId => {
                      setCurrentView('participant');
                    }}
                  />
                )}

                {activeTab === 'participantes' && (
                  <ParticipantsManager
                    participants={participants}
                    onCreateParticipant={handleCreateParticipant}
                    onUpdateParticipant={handleUpdateParticipant}
                    onDeleteParticipant={handleDeleteParticipant}
                  />
                )}

                {activeTab === 'resultados' && (
                  <ResultsDashboard applications={applications} />
                )}

                {activeTab === 'comparativas' && (
                  <ComparisonView applications={applications} />
                )}

                {activeTab === 'exportacion' && (
                  <ExportModule applications={applications} />
                )}
              </>
            )}
          </main>
        </>
      )}

      {/* Participant View */}
      {currentView === 'participant' && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <ParticipantForm
            onBackToAdmin={() => setCurrentView('panel')}
            onSubmitSuccess={reloadData}
          />
        </main>
      )}

      {/* Global Footer */}
      <footer className="bg-white border-t border-slate-200/80 py-4 text-center text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            Sistema de Test & Cuestionarios Tipo Google Forms — Investigación Inmobiliaria 2026
          </span>
          <span className="font-semibold text-indigo-600">
            PRE-TEST & POST-TEST Analytics Engine
          </span>
        </div>
      </footer>
    </div>
  );
}
