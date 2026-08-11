import {
  Questionnaire,
  QuestionnaireDimension,
  QuestionnaireQuestion,
  Participant,
  TestApplication,
  ApplicationResults,
  ComparisonResult
} from '../types';
import { getToken } from './auth';

async function handleResponse<T>(res: Response, defaultError: string): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let errorMsg = defaultError;
    if (contentType.includes('application/json')) {
      try {
        const json = await res.json();
        if (json && json.error) errorMsg = json.error;
      } catch {
        // Fallback
      }
    } else {
      try {
        const text = await res.text();
        if (text && !text.trim().startsWith('<')) {
          errorMsg = text;
        }
      } catch {
        // Fallback
      }
    }
    throw new Error(errorMsg);
  }

  if (contentType.includes('application/json')) {
    return res.json();
  }

  // If status is OK but not JSON (e.g. text/html), try json or throw friendly error
  try {
    return await res.json();
  } catch {
    throw new Error('Respuesta del servidor en formato no válido. Por favor verifique la conexión.');
  }
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } : { 'Content-Type': 'application/json' };
}

export const api = {
  // --- AUTH ---
  async register(data: { email: string; password: string; name: string }): Promise<{ token: string; user: any }> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<{ token: string; user: any }>(res, 'Error al crear la cuenta');
  },

  async login(data: { email: string; password: string }): Promise<{ token: string; user: any }> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse<{ token: string; user: any }>(res, 'Error al iniciar sesión');
  },

  async getMe(): Promise<any> {
    const res = await fetch('/api/auth/me', { headers: authHeaders() });
    return handleResponse<any>(res, 'Error al obtener el usuario');
  },

  // --- QUESTIONNAIRES ---
  async getQuestionnaires(): Promise<Questionnaire[]> {
    const res = await fetch('/api/questionnaires', { headers: authHeaders() });
    return handleResponse<Questionnaire[]>(res, 'Error al cargar cuestionarios');
  },

  async getQuestionnaire(id: string): Promise<Questionnaire> {
    const res = await fetch(`/api/questionnaires/${id}`, { headers: authHeaders() });
    return handleResponse<Questionnaire>(res, 'Error al cargar el cuestionario');
  },

  async createQuestionnaire(data: { title: string; description?: string; instructions?: string }): Promise<Questionnaire> {
    const res = await fetch('/api/questionnaires', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<Questionnaire>(res, 'Error al crear cuestionario');
  },

  async updateQuestionnaire(id: string, data: Partial<Questionnaire>): Promise<Questionnaire> {
    const res = await fetch(`/api/questionnaires/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<Questionnaire>(res, 'Error al actualizar cuestionario');
  },

  async duplicateQuestionnaire(id: string): Promise<Questionnaire> {
    const res = await fetch(`/api/questionnaires/${id}/duplicate`, { method: 'POST', headers: authHeaders() });
    return handleResponse<Questionnaire>(res, 'Error al duplicar cuestionario');
  },

  async deleteQuestionnaire(id: string, force = false): Promise<void> {
    const res = await fetch(`/api/questionnaires/${id}${force ? '?force=true' : ''}`, { method: 'DELETE', headers: authHeaders() });
    return handleResponse<void>(res, 'Error al eliminar cuestionario');
  },

  // --- DIMENSIONS & QUESTIONS ---
  async addDimension(questionnaireId: string, name: string, description?: string): Promise<QuestionnaireDimension> {
    const res = await fetch(`/api/questionnaires/${questionnaireId}/dimensions`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ name, description })
    });
    return handleResponse<QuestionnaireDimension>(res, 'Error al agregar dimensión');
  },

  async updateDimension(questionnaireId: string, dimId: string, data: Partial<QuestionnaireDimension>): Promise<QuestionnaireDimension> {
    const res = await fetch(`/api/questionnaires/${questionnaireId}/dimensions/${dimId}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<QuestionnaireDimension>(res, 'Error al actualizar dimensión');
  },

  async deleteDimension(questionnaireId: string, dimId: string): Promise<void> {
    const res = await fetch(`/api/questionnaires/${questionnaireId}/dimensions/${dimId}`, { method: 'DELETE', headers: authHeaders() });
    return handleResponse<void>(res, 'Error al eliminar dimensión');
  },

  async addQuestion(questionnaireId: string, data: { question: string; dimension_id?: string; type?: string; required?: boolean; options?: any[] }): Promise<QuestionnaireQuestion> {
    const res = await fetch(`/api/questionnaires/${questionnaireId}/questions`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<QuestionnaireQuestion>(res, 'Error al agregar pregunta');
  },

  async updateQuestion(questionnaireId: string, qId: string, data: Partial<QuestionnaireQuestion> & { options?: any[] }): Promise<QuestionnaireQuestion> {
    const res = await fetch(`/api/questionnaires/${questionnaireId}/questions/${qId}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<QuestionnaireQuestion>(res, 'Error al actualizar pregunta');
  },

  async deleteQuestion(questionnaireId: string, qId: string): Promise<void> {
    const res = await fetch(`/api/questionnaires/${questionnaireId}/questions/${qId}`, { method: 'DELETE', headers: authHeaders() });
    return handleResponse<void>(res, 'Error al eliminar pregunta');
  },

  // --- PARTICIPANTS ---
  async getParticipants(): Promise<Participant[]> {
    const res = await fetch('/api/participants', { headers: authHeaders() });
    return handleResponse<Participant[]>(res, 'Error al cargar participantes');
  },

  async createParticipant(data: { name: string; email?: string; document_number: string }): Promise<Participant> {
    const res = await fetch('/api/participants', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<Participant>(res, 'Error al registrar participante');
  },

  async updateParticipant(id: string, data: Partial<Participant>): Promise<Participant> {
    const res = await fetch(`/api/participants/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<Participant>(res, 'Error al actualizar participante');
  },

  async deleteParticipant(id: string): Promise<void> {
    const res = await fetch(`/api/participants/${id}`, { method: 'DELETE', headers: authHeaders() });
    return handleResponse<void>(res, 'Error al eliminar participante');
  },

  // --- APPLICATIONS ---
  async getApplications(): Promise<TestApplication[]> {
    const res = await fetch('/api/applications', { headers: authHeaders() });
    return handleResponse<TestApplication[]>(res, 'Error al cargar aplicaciones');
  },

  async getApplication(id: string): Promise<TestApplication> {
    const res = await fetch(`/api/applications/${id}`, { headers: authHeaders() });
    return handleResponse<TestApplication>(res, 'Error al cargar la aplicación');
  },

  async createApplication(data: { questionnaire_id: string; type: 'pre_test' | 'post_test'; name: string; starts_at?: string; ends_at?: string; participant_ids?: string[] }): Promise<TestApplication> {
    const res = await fetch('/api/applications', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<TestApplication>(res, 'Error al crear aplicación');
  },

  async assignParticipants(applicationId: string, participant_ids: string[]): Promise<void> {
    const res = await fetch(`/api/applications/${applicationId}/assign`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ participant_ids })
    });
    return handleResponse<void>(res, 'Error al asignar participantes');
  },

  async getApplicationParticipants(applicationId: string): Promise<any[]> {
    const res = await fetch(`/api/applications/${applicationId}/participants`, { headers: authHeaders() });
    return handleResponse<any[]>(res, 'Error al cargar participantes asignados');
  },

  async updateApplication(id: string, data: Partial<TestApplication>): Promise<TestApplication> {
    const res = await fetch(`/api/applications/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<TestApplication>(res, 'Error al actualizar la aplicación');
  },

  async deleteApplication(id: string): Promise<void> {
    const res = await fetch(`/api/applications/${id}`, { method: 'DELETE', headers: authHeaders() });
    return handleResponse<void>(res, 'Error al eliminar aplicación');
  },

  async resetApplicationResponses(id: string): Promise<void> {
    const res = await fetch(`/api/applications/${id}/reset-responses`, { method: 'POST', headers: authHeaders() });
    return handleResponse<void>(res, 'Error al reiniciar las respuestas de la aplicación');
  },

  async resetParticipantResponse(tpId: string): Promise<void> {
    const res = await fetch(`/api/participant-responses/${tpId}/reset`, { method: 'POST', headers: authHeaders() });
    return handleResponse<void>(res, 'Error al reiniciar las respuestas del participante');
  },

  // --- PARTICIPANT FORM & RESPONSES ---
  async getParticipantSession(documentNumber: string): Promise<{ participant: Participant; assigned_applications: any[] }> {
    const res = await fetch(`/api/participant-session?document_number=${encodeURIComponent(documentNumber)}`);
    return handleResponse<{ participant: Participant; assigned_applications: any[] }>(res, 'No se encontró un participante registrado con este número de documento');
  },

  async getParticipantForm(testParticipantId: string): Promise<any> {
    const res = await fetch(`/api/participant-form/${testParticipantId}`);
    return handleResponse<any>(res, 'Error al obtener el formulario');
  },

  async submitResponses(testParticipantId: string, responses: { question_id: string; value: number; option_id?: string; text_value?: string }[], complete = true): Promise<{ message: string; status: string }> {
    const res = await fetch('/api/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        test_participant_id: testParticipantId,
        responses,
        complete
      })
    });
    return handleResponse<{ message: string; status: string }>(res, 'Error al enviar las respuestas');
  },

  // --- RESULTS & COMPARISON ---
  async getApplicationResults(applicationId: string): Promise<ApplicationResults> {
    const res = await fetch(`/api/results/${applicationId}`);
    return handleResponse<ApplicationResults>(res, 'Error al cargar los resultados de la aplicación');
  },

  async getIndividualResponse(applicationId: string, testParticipantId: string): Promise<any> {
    const res = await fetch(`/api/results/${applicationId}/individual/${testParticipantId}`);
    return handleResponse<any>(res, 'Error al cargar la respuesta individual');
  },

  async getComparison(preAppId: string, postAppId: string): Promise<ComparisonResult> {
    const res = await fetch(`/api/comparison?pre_app_id=${preAppId}&post_app_id=${postAppId}`);
    return handleResponse<ComparisonResult>(res, 'Error al calcular la comparativa Pre vs Post');
  },

  // --- DEMO / SEED RESET ---
  async resetDemoData(): Promise<void> {
    const res = await fetch('/api/seed/reset', { method: 'POST' });
    return handleResponse<void>(res, 'Error al reiniciar datos de demostración');
  }
};
