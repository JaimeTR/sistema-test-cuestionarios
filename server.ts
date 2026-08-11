import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { prisma } from './server/prisma';
import { requireAuth, AuthedRequest } from './server/auth';
import { authRouter } from './server/routes/auth';
import { getClientIp } from './server/utils';
import { QuestionType, QuestionnaireStatus, TestApplicationStatus, TestParticipantStatus, TestApplicationType, UserRole } from './src/generated/prisma/enums';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '10mb' }));

  // Middleware opcional: resuelve el usuario a partir del token (no bloquea rutas públicas)
  app.use((req: AuthedRequest, _res, next) => {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      try {
        const jwt = require('jsonwebtoken');
        const user = jwt.verify(header.slice(7), process.env.JWT_SECRET || 'dev-secret-no-utilizar-en-produccion');
        req.user = user;
      } catch {
        // token inválido: ruta pública sin usuario
      }
    }
    next();
  });

  // ============================================
  // AUTH ROUTES
  // ============================================
  app.use('/api/auth', authRouter);

  // ============================================
  // QUESTIONNAIRES
  // ============================================
  app.get('/api/questionnaires', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const orgId = req.user!.organizationId;
      const questionnaires = await prisma.questionnaire.findMany({
        where: { organizationId: orgId },
        orderBy: { updatedAt: 'desc' },
        include: {
          _count: { select: { dimensions: true, questions: true } }
        }
      });
      res.json(questionnaires.map(q => ({
        id: q.id,
        title: q.title,
        description: q.description,
        instructions: q.instructions,
        institution: q.institution,
        school: q.school,
        documentType: q.documentType,
        author: q.author,
        status: q.status.toLowerCase(),
        isDemo: q.isDemo,
        createdById: q.createdById,
        created_at: q.createdAt.toISOString(),
        updated_at: q.updatedAt.toISOString(),
        dimensions_count: q._count.dimensions,
        questions_count: q._count.questions
      })));
    } catch (err) {
      console.error('Error listando cuestionarios:', err);
      res.status(500).json({ error: 'Error al cargar cuestionarios' });
    }
  });

  app.get('/api/questionnaires/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const q = await prisma.questionnaire.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId },
        include: {
          dimensions: { orderBy: { order: 'asc' }, include: { questions: { orderBy: { order: 'asc' } } } },
          questions: { orderBy: { order: 'asc' }, include: { options: { orderBy: { order: 'asc' } } } }
        }
      });
      if (!q) {
        return res.status(404).json({ error: 'Cuestionario no encontrado' });
      }

      const dimensions = q.dimensions.map(d => ({
        id: d.id,
        questionnaire_id: d.questionnaireId,
        name: d.name,
        description: d.description,
        order: d.order,
        created_at: d.createdAt.toISOString(),
        updated_at: d.updatedAt.toISOString()
      }));

      const questions = q.questions.map(qq => ({
        id: qq.id,
        questionnaire_id: qq.questionnaireId,
        dimension_id: qq.dimensionId || undefined,
        question: qq.question,
        description: qq.description || undefined,
        type: qq.type.toLowerCase(),
        required: qq.required,
        order: qq.order,
        options: qq.options.map(o => ({
          id: o.id,
          question_id: o.questionId,
          label: o.label,
          value: Number(o.value) || o.value,
          order: o.order
        })),
        created_at: qq.createdAt.toISOString(),
        updated_at: qq.updatedAt.toISOString()
      }));

      res.json({
        id: q.id,
        title: q.title,
        description: q.description || '',
        instructions: q.instructions || '',
        institution: q.institution,
        school: q.school,
        documentType: q.documentType,
        author: q.author,
        status: q.status.toLowerCase(),
        isDemo: q.isDemo,
        created_by: req.user!.name,
        created_at: q.createdAt.toISOString(),
        updated_at: q.updatedAt.toISOString(),
        dimensions,
        questions
      });
    } catch (err) {
      console.error('Error obteniendo cuestionario:', err);
      res.status(500).json({ error: 'Error al obtener el cuestionario' });
    }
  });

  app.post('/api/questionnaires', requireAuth, async (req: AuthedRequest, res) => {
    const { title, description, instructions, institution, school, document_type, author } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'El título es obligatorio' });
    }
    try {
      const newQuest = await prisma.questionnaire.create({
        data: {
          title,
          description: description || '',
          instructions: instructions || '',
          institution: institution || 'UNIVERSIDAD CÉSAR VALLEJO',
          school: school || 'ESCUELA DE POSGRADO — MAESTRÍA EN INGENIERÍA DE SISTEMAS',
          documentType: document_type || 'ANEXO 1: INSTRUMENTO DE RECOLECCIÓN DE DATOS',
          author: author || req.user!.name,
          status: 'DRAFT',
          organizationId: req.user!.organizationId,
          createdById: req.user!.id
        }
      });
      res.status(201).json(newQuest);
    } catch (err) {
      console.error('Error creando cuestionario:', err);
      res.status(500).json({ error: 'Error al crear el cuestionario' });
    }
  });

  app.put('/api/questionnaires/:id', requireAuth, async (req: AuthedRequest, res) => {
    const { title, description, instructions, institution, school, document_type, author, status } = req.body;
    try {
      const existing = await prisma.questionnaire.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId }
      });
      if (!existing) {
        return res.status(404).json({ error: 'Cuestionario no encontrado' });
      }

      const updated = await prisma.questionnaire.update({
        where: { id: existing.id },
        data: {
          ...(title !== undefined && { title }),
          ...(description !== undefined && { description }),
          ...(instructions !== undefined && { instructions }),
          ...(institution !== undefined && { institution }),
          ...(school !== undefined && { school }),
          ...(document_type !== undefined && { documentType: document_type }),
          ...(author !== undefined && { author }),
          ...(status !== undefined && { status: status.toUpperCase() as QuestionnaireStatus }),
          ...(req.user!.id !== existing.createdById && { updatedById: req.user!.id })
        }
      });
      res.json(updated);
    } catch (err) {
      console.error('Error actualizando cuestionario:', err);
      res.status(500).json({ error: 'Error al actualizar el cuestionario' });
    }
  });

  app.post('/api/questionnaires/:id/duplicate', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sourceQ = await prisma.questionnaire.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId },
        include: {
          dimensions: { include: { questions: { include: { options: true } } } },
          questions: { include: { options: true } }
        }
      });
      if (!sourceQ) {
        return res.status(404).json({ error: 'Cuestionario de origen no encontrado' });
      }

      const newQ = await prisma.questionnaire.create({
        data: {
          title: `${sourceQ.title} (Copia)`,
          description: sourceQ.description,
          instructions: sourceQ.instructions,
          institution: sourceQ.institution,
          school: sourceQ.school,
          documentType: sourceQ.documentType,
          author: sourceQ.author,
          status: 'DRAFT',
          isDemo: false,
          organizationId: req.user!.organizationId,
          createdById: req.user!.id
        }
      });

      const dimIdMap = new Map<string, string>();
      for (const dim of sourceQ.dimensions) {
        const newDim = await prisma.dimension.create({
          data: {
            name: dim.name,
            description: dim.description,
            order: dim.order,
            questionnaireId: newQ.id
          }
        });
        dimIdMap.set(dim.id, newDim.id);

        for (const q of dim.questions) {
          const newQuestion = await prisma.question.create({
            data: {
              question: q.question,
              description: q.description,
              type: q.type,
              required: q.required,
              order: q.order,
              questionnaireId: newQ.id,
              dimensionId: newDim.id,
              options: {
                create: q.options.map(o => ({ label: o.label, value: o.value, order: o.order }))
              }
            }
          });
          void newQuestion;
        }
      }

      // Preguntas sin dimensión
      const noDimQuestions = sourceQ.questions.filter(q => !q.dimensionId);
      for (const q of noDimQuestions) {
        await prisma.question.create({
          data: {
            question: q.question,
            description: q.description,
            type: q.type,
            required: q.required,
            order: q.order,
            questionnaireId: newQ.id,
            options: {
              create: q.options.map(o => ({ label: o.label, value: o.value, order: o.order }))
            }
          }
        });
      }

      res.status(201).json(newQ);
    } catch (err) {
      console.error('Error duplicando cuestionario:', err);
      res.status(500).json({ error: 'Error al duplicar el cuestionario' });
    }
  });

  app.delete('/api/questionnaires/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const q = await prisma.questionnaire.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId },
        include: { _count: { select: { applications: true } } }
      });
      if (!q) {
        return res.status(404).json({ error: 'Cuestionario no encontrado' });
      }

      if (q._count.applications > 0 && !req.query.force) {
        return res.status(400).json({
          error: 'El cuestionario posee aplicaciones asociadas. No se puede eliminar sin confirmación.',
          has_applications: true
        });
      }

      await prisma.questionnaire.delete({ where: { id: q.id } });
      res.json({ message: 'Cuestionario eliminado con éxito' });
    } catch (err) {
      console.error('Error eliminando cuestionario:', err);
      res.status(500).json({ error: 'Error al eliminar el cuestionario' });
    }
  });

  // ============================================
  // DIMENSIONS
  // ============================================
  app.post('/api/questionnaires/:id/dimensions', requireAuth, async (req: AuthedRequest, res) => {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'El nombre de la dimensión es obligatorio' });
    }
    try {
      const q = await prisma.questionnaire.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId }
      });
      if (!q) {
        return res.status(404).json({ error: 'Cuestionario no encontrado' });
      }

      const count = await prisma.dimension.count({ where: { questionnaireId: q.id } });
      const newDim = await prisma.dimension.create({
        data: { name, description: description || '', order: count + 1, questionnaireId: q.id }
      });
      res.status(201).json(newDim);
    } catch (err) {
      console.error('Error creando dimensión:', err);
      res.status(500).json({ error: 'Error al crear la dimensión' });
    }
  });

  app.put('/api/questionnaires/:id/dimensions/:dimId', requireAuth, async (req: AuthedRequest, res) => {
    const { name, description, order } = req.body;
    try {
      const dim = await prisma.dimension.findFirst({
        where: {
          id: req.params.dimId,
          questionnaire: { id: req.params.id, organizationId: req.user!.organizationId }
        }
      });
      if (!dim) {
        return res.status(404).json({ error: 'Dimensión no encontrada' });
      }

      const updated = await prisma.dimension.update({
        where: { id: dim.id },
        data: {
          ...(name !== undefined && { name }),
          ...(description !== undefined && { description }),
          ...(order !== undefined && { order })
        }
      });
      res.json(updated);
    } catch (err) {
      console.error('Error actualizando dimensión:', err);
      res.status(500).json({ error: 'Error al actualizar la dimensión' });
    }
  });

  app.delete('/api/questionnaires/:id/dimensions/:dimId', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const dim = await prisma.dimension.findFirst({
        where: {
          id: req.params.dimId,
          questionnaire: { id: req.params.id, organizationId: req.user!.organizationId }
        }
      });
      if (!dim) {
        return res.status(404).json({ error: 'Dimensión no encontrada' });
      }
      await prisma.dimension.delete({ where: { id: dim.id } });
      res.json({ message: 'Dimensión eliminada con éxito' });
    } catch (err) {
      console.error('Error eliminando dimensión:', err);
      res.status(500).json({ error: 'Error al eliminar la dimensión' });
    }
  });

  // ============================================
  // QUESTIONS
  // ============================================
  const LIKERT_DEFAULT_OPTIONS = [
    { label: 'Totalmente en desacuerdo', value: '1', order: 1 },
    { label: 'En desacuerdo', value: '2', order: 2 },
    { label: 'Ni de acuerdo ni en desacuerdo', value: '3', order: 3 },
    { label: 'De acuerdo', value: '4', order: 4 },
    { label: 'Totalmente de acuerdo', value: '5', order: 5 }
  ];

  app.post('/api/questionnaires/:id/questions', requireAuth, async (req: AuthedRequest, res) => {
    const { question, dimension_id, type, required, options } = req.body;
    if (!question) {
      return res.status(400).json({ error: 'El texto de la pregunta es obligatorio' });
    }
    try {
      const q = await prisma.questionnaire.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId }
      });
      if (!q) {
        return res.status(404).json({ error: 'Cuestionario no encontrado' });
      }

      const count = await prisma.question.count({ where: { questionnaireId: q.id } });
      const questionType = (type || 'likert').toUpperCase() as QuestionType;

      const newQuestion = await prisma.question.create({
        data: {
          question,
          type: questionType,
          required: required !== undefined ? required : true,
          order: count + 1,
          questionnaireId: q.id,
          dimensionId: dimension_id || undefined
        }
      });

      if (questionType === 'LIKERT') {
        await prisma.option.createMany({
          data: LIKERT_DEFAULT_OPTIONS.map(opt => ({ ...opt, questionId: newQuestion.id }))
        });
      } else if (Array.isArray(options)) {
        await prisma.option.createMany({
          data: options.map((opt: any, idx: number) => ({
            label: opt.label || `Opción ${idx + 1}`,
            value: String(opt.value !== undefined ? opt.value : idx + 1),
            order: idx + 1,
            questionId: newQuestion.id
          }))
        });
      }

      res.status(201).json(newQuestion);
    } catch (err) {
      console.error('Error creando pregunta:', err);
      res.status(500).json({ error: 'Error al crear la pregunta' });
    }
  });

  app.put('/api/questionnaires/:id/questions/:qId', requireAuth, async (req: AuthedRequest, res) => {
    const { question, dimension_id, type, required, order, options } = req.body;
    try {
      const existingQ = await prisma.question.findFirst({
        where: {
          id: req.params.qId,
          questionnaire: { id: req.params.id, organizationId: req.user!.organizationId }
        },
        include: { options: true }
      });
      if (!existingQ) {
        return res.status(404).json({ error: 'Pregunta no encontrada' });
      }

      const updated = await prisma.question.update({
        where: { id: existingQ.id },
        data: {
          ...(question !== undefined && { question }),
          ...(dimension_id !== undefined && { dimensionId: dimension_id || null }),
          ...(type !== undefined && { type: type.toUpperCase() as QuestionType }),
          ...(required !== undefined && { required }),
          ...(order !== undefined && { order })
        }
      });

      if (Array.isArray(options)) {
        await prisma.option.deleteMany({ where: { questionId: existingQ.id } });
        await prisma.option.createMany({
          data: options.map((opt: any, idx: number) => ({
            label: opt.label,
            value: String(opt.value !== undefined ? opt.value : idx + 1),
            order: idx + 1,
            questionId: existingQ.id
          }))
        });
      }

      res.json(updated);
    } catch (err) {
      console.error('Error actualizando pregunta:', err);
      res.status(500).json({ error: 'Error al actualizar la pregunta' });
    }
  });

  app.delete('/api/questionnaires/:id/questions/:qId', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const existingQ = await prisma.question.findFirst({
        where: {
          id: req.params.qId,
          questionnaire: { id: req.params.id, organizationId: req.user!.organizationId }
        }
      });
      if (!existingQ) {
        return res.status(404).json({ error: 'Pregunta no encontrada' });
      }
      await prisma.question.delete({ where: { id: existingQ.id } });
      res.json({ message: 'Pregunta eliminada con éxito' });
    } catch (err) {
      console.error('Error eliminando pregunta:', err);
      res.status(500).json({ error: 'Error al eliminar la pregunta' });
    }
  });

  // ============================================
  // PARTICIPANTS
  // ============================================
  app.get('/api/participants', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const participants = await prisma.participant.findMany({
        where: { organizationId: req.user!.organizationId },
        orderBy: { createdAt: 'desc' }
      });
      res.json(participants.map(p => ({
        id: p.id,
        name: p.name,
        email: p.email || '',
        document_number: p.documentNumber,
        created_at: p.createdAt.toISOString(),
        updated_at: p.updatedAt.toISOString()
      })));
    } catch (err) {
      console.error('Error listando participantes:', err);
      res.status(500).json({ error: 'Error al cargar participantes' });
    }
  });

  app.post('/api/participants', requireAuth, async (req: AuthedRequest, res) => {
    const { name, email, document_number } = req.body;
    if (!name || !document_number) {
      return res.status(400).json({ error: 'Nombre y N° de Documento son obligatorios' });
    }
    try {
      const existing = await prisma.participant.findUnique({
        where: { organizationId_documentNumber: { organizationId: req.user!.organizationId, documentNumber: document_number } }
      });
      if (existing) {
        return res.status(400).json({ error: 'Ya existe un participante registrado con este número de documento' });
      }

      const newParticipant = await prisma.participant.create({
        data: {
          name,
          email: email || '',
          documentNumber: document_number,
          organizationId: req.user!.organizationId,
          createdById: req.user!.id
        }
      });
      res.status(201).json(newParticipant);
    } catch (err) {
      console.error('Error creando participante:', err);
      res.status(500).json({ error: 'Error al registrar participante' });
    }
  });

  app.put('/api/participants/:id', requireAuth, async (req: AuthedRequest, res) => {
    const { name, email, document_number } = req.body;
    try {
      const p = await prisma.participant.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId }
      });
      if (!p) {
        return res.status(404).json({ error: 'Participante no encontrado' });
      }

      const updated = await prisma.participant.update({
        where: { id: p.id },
        data: {
          ...(name !== undefined && { name }),
          ...(email !== undefined && { email }),
          ...(document_number !== undefined && { documentNumber: document_number })
        }
      });
      res.json(updated);
    } catch (err) {
      console.error('Error actualizando participante:', err);
      res.status(500).json({ error: 'Error al actualizar participante' });
    }
  });

  app.delete('/api/participants/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const p = await prisma.participant.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId }
      });
      if (!p) {
        return res.status(404).json({ error: 'Participante no encontrado' });
      }
      await prisma.participant.delete({ where: { id: p.id } });
      res.json({ message: 'Participante eliminado con éxito' });
    } catch (err) {
      console.error('Error eliminando participante:', err);
      res.status(500).json({ error: 'Error al eliminar participante' });
    }
  });

  // ============================================
  // TEST APPLICATIONS
  // ============================================
  app.get('/api/applications', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const apps = await prisma.testApplication.findMany({
        where: { organizationId: req.user!.organizationId },
        orderBy: { createdAt: 'desc' },
        include: {
          questionnaire: { select: { title: true } },
          testParticipants: true
        }
      });
      res.json(apps.map(app => ({
        id: app.id,
        questionnaire_id: app.questionnaireId,
        type: app.type.toLowerCase(),
        name: app.name,
        status: app.status.toLowerCase(),
        starts_at: app.startsAt ? app.startsAt.toISOString() : undefined,
        ends_at: app.endsAt ? app.endsAt.toISOString() : undefined,
        questionnaire_title: app.questionnaire.title,
        total_participants: app.testParticipants.length,
        completed_participants: app.testParticipants.filter(tp => tp.status === 'COMPLETED').length,
        created_at: app.createdAt.toISOString(),
        updated_at: app.updatedAt.toISOString()
      })));
    } catch (err) {
      console.error('Error listando aplicaciones:', err);
      res.status(500).json({ error: 'Error al cargar aplicaciones' });
    }
  });

  app.get('/api/applications/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const app = await prisma.testApplication.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId },
        include: {
          questionnaire: { select: { title: true } },
          testParticipants: true
        }
      });
      if (!app) {
        return res.status(404).json({ error: 'Aplicación de prueba no encontrada' });
      }
      res.json({
        id: app.id,
        questionnaire_id: app.questionnaireId,
        type: app.type.toLowerCase(),
        name: app.name,
        status: app.status.toLowerCase(),
        starts_at: app.startsAt ? app.startsAt.toISOString() : undefined,
        ends_at: app.endsAt ? app.endsAt.toISOString() : undefined,
        questionnaire_title: app.questionnaire.title,
        total_participants: app.testParticipants.length,
        completed_participants: app.testParticipants.filter(tp => tp.status === 'COMPLETED').length,
        created_at: app.createdAt.toISOString(),
        updated_at: app.updatedAt.toISOString()
      });
    } catch (err) {
      console.error('Error obteniendo aplicación:', err);
      res.status(500).json({ error: 'Error al obtener la aplicación' });
    }
  });

  app.post('/api/applications', requireAuth, async (req: AuthedRequest, res) => {
    const { questionnaire_id, type, name, starts_at, ends_at, participant_ids } = req.body;
    if (!questionnaire_id || !type || !name) {
      return res.status(400).json({ error: 'Cuestionario, tipo (pre_test/post_test) y nombre son requeridos' });
    }

    try {
      const q = await prisma.questionnaire.findFirst({
        where: { id: questionnaire_id, organizationId: req.user!.organizationId }
      });
      if (!q) {
        return res.status(404).json({ error: 'Cuestionario no encontrado' });
      }

      const appType = type === 'post_test' ? 'POST_TEST' : 'PRE_TEST';
      const newApp = await prisma.testApplication.create({
        data: {
          questionnaireId: q.id,
          type: appType,
          name,
          status: 'ACTIVE',
          startsAt: starts_at ? new Date(starts_at) : new Date(),
          endsAt: ends_at ? new Date(ends_at) : undefined,
          organizationId: req.user!.organizationId,
          createdById: req.user!.id,
          testParticipants: Array.isArray(participant_ids) && participant_ids.length > 0
            ? { create: participant_ids.map((pId: string) => ({ participantId: pId })) }
            : undefined
        }
      });

      res.status(201).json(newApp);
    } catch (err) {
      console.error('Error creando aplicación:', err);
      res.status(500).json({ error: 'Error al crear la aplicación' });
    }
  });

  app.post('/api/applications/:id/assign', requireAuth, async (req: AuthedRequest, res) => {
    const { participant_ids } = req.body;
    if (!Array.isArray(participant_ids)) {
      return res.status(400).json({ error: 'Se requiere lista de IDs de participantes' });
    }
    try {
      const app = await prisma.testApplication.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId },
        include: { testParticipants: true }
      });
      if (!app) {
        return res.status(404).json({ error: 'Aplicación no encontrada' });
      }

      const existingIds = new Set(app.testParticipants.map(tp => tp.participantId));
      const toCreate = participant_ids.filter(pid => !existingIds.has(pid));

      if (toCreate.length > 0) {
        await prisma.testParticipant.createMany({
          data: toCreate.map((pId: string) => ({ testApplicationId: app.id, participantId: pId })),
          skipDuplicates: true
        });
      }

      res.json({ message: 'Participantes asignados con éxito' });
    } catch (err) {
      console.error('Error asignando participantes:', err);
      res.status(500).json({ error: 'Error al asignar participantes' });
    }
  });

  app.get('/api/applications/:id/participants', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const app = await prisma.testApplication.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId }
      });
      if (!app) {
        return res.status(404).json({ error: 'Aplicación no encontrada' });
      }

      const tps = await prisma.testParticipant.findMany({
        where: { testApplicationId: app.id },
        include: {
          participant: true,
          _count: { select: { responses: true } }
        }
      });

      res.json(tps.map(tp => ({
        id: tp.id,
        test_application_id: tp.testApplicationId,
        participant_id: tp.participantId,
        status: tp.status.toLowerCase(),
        started_at: tp.startedAt ? tp.startedAt.toISOString() : undefined,
        completed_at: tp.completedAt ? tp.completedAt.toISOString() : undefined,
        ip_address: tp.ipAddress,
        created_at: tp.createdAt.toISOString(),
        updated_at: tp.updatedAt.toISOString(),
        participant: tp.participant,
        responses_count: tp._count.responses
      })));
    } catch (err) {
      console.error('Error listando participantes de aplicación:', err);
      res.status(500).json({ error: 'Error al cargar participantes asignados' });
    }
  });

  app.put('/api/applications/:id', requireAuth, async (req: AuthedRequest, res) => {
    const { name, status, starts_at, ends_at } = req.body;
    try {
      const app = await prisma.testApplication.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId }
      });
      if (!app) {
        return res.status(404).json({ error: 'Aplicación no encontrada' });
      }

      const updated = await prisma.testApplication.update({
        where: { id: app.id },
        data: {
          ...(name !== undefined && { name }),
          ...(status !== undefined && { status: status.toUpperCase() as TestApplicationStatus }),
          ...(starts_at !== undefined && { startsAt: starts_at ? new Date(starts_at) : null }),
          ...(ends_at !== undefined && { endsAt: ends_at ? new Date(ends_at) : null })
        }
      });
      res.json(updated);
    } catch (err) {
      console.error('Error actualizando aplicación:', err);
      res.status(500).json({ error: 'Error al actualizar la aplicación' });
    }
  });

  app.delete('/api/applications/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const app = await prisma.testApplication.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId }
      });
      if (!app) {
        return res.status(404).json({ error: 'Aplicación no encontrada' });
      }
      await prisma.testApplication.delete({ where: { id: app.id } });
      res.json({ message: 'Aplicación eliminada con éxito' });
    } catch (err) {
      console.error('Error eliminando aplicación:', err);
      res.status(500).json({ error: 'Error al eliminar la aplicación' });
    }
  });

  app.post('/api/applications/:id/reset-responses', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const app = await prisma.testApplication.findFirst({
        where: { id: req.params.id, organizationId: req.user!.organizationId }
      });
      if (!app) {
        return res.status(404).json({ error: 'Aplicación no encontrada' });
      }

      const tps = await prisma.testParticipant.findMany({
        where: { testApplicationId: app.id },
        select: { id: true }
      });

      if (tps.length > 0) {
        await prisma.testResponse.deleteMany({
          where: { testParticipantId: { in: tps.map(t => t.id) } }
        });
      }

      await prisma.testParticipant.updateMany({
        where: { testApplicationId: app.id },
        data: { status: 'PENDING', startedAt: null, completedAt: null, ipAddress: null }
      });

      res.json({ message: 'Respuestas de la aplicación borradas con éxito' });
    } catch (err) {
      console.error('Error reiniciando respuestas:', err);
      res.status(500).json({ error: 'Error al reiniciar las respuestas' });
    }
  });

  app.post('/api/participant-responses/:tpId/reset', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const tp = await prisma.testParticipant.findFirst({
        where: {
          id: req.params.tpId,
          testApplication: { organizationId: req.user!.organizationId }
        }
      });
      if (!tp) {
        return res.status(404).json({ error: 'Participación no encontrada' });
      }

      await prisma.testResponse.deleteMany({ where: { testParticipantId: tp.id } });
      await prisma.testParticipant.update({
        where: { id: tp.id },
        data: { status: 'PENDING', startedAt: null, completedAt: null, ipAddress: null }
      });

      res.json({ message: 'Respuestas del participante reiniciadas con éxito' });
    } catch (err) {
      console.error('Error reiniciando respuestas del participante:', err);
      res.status(500).json({ error: 'Error al reiniciar las respuestas del participante' });
    }
  });

  // ============================================
  // PARTICIPANT SESSION / FORM (RUTAS PÚBLICAS)
  // ============================================
  app.get('/api/participant-session', async (req: AuthedRequest, res) => {
    const docNumber = req.query.document_number as string;
    const appId = req.query.application_id as string;

    if (!docNumber) {
      return res.status(400).json({ error: 'Se requiere el número de documento' });
    }

    try {
      const participant = await prisma.participant.findFirst({
        where: { documentNumber: String(docNumber).trim() }
      });
      if (!participant) {
        return res.status(404).json({ error: 'No se encontró un participante registrado con este número de documento' });
      }

      const tps = await prisma.testParticipant.findMany({
        where: {
          participantId: participant.id,
          ...(appId ? { testApplicationId: appId } : {})
        },
        include: {
          testApplication: {
            include: { questionnaire: { select: { title: true } } }
          }
        }
      });

      const assignedApps = tps
        .filter(tp => tp.testApplication !== undefined)
        .map(tp => ({
          test_participant_id: tp.id,
          status: tp.status.toLowerCase(),
          application: {
            id: tp.testApplication.id,
            name: tp.testApplication.name,
            type: tp.testApplication.type.toLowerCase(),
            status: tp.testApplication.status.toLowerCase(),
            starts_at: tp.testApplication.startsAt ? tp.testApplication.startsAt.toISOString() : undefined,
            ends_at: tp.testApplication.endsAt ? tp.testApplication.endsAt.toISOString() : undefined
          },
          questionnaire_title: tp.testApplication.questionnaire.title
        }));

      res.json({
        participant: {
          id: participant.id,
          name: participant.name,
          email: participant.email || '',
          document_number: participant.documentNumber
        },
        assigned_applications: assignedApps
      });
    } catch (err) {
      console.error('Error obteniendo sesión de participante:', err);
      res.status(500).json({ error: 'Error al obtener la sesión del participante' });
    }
  });

  app.get('/api/participant-form/:testParticipantId', async (req: AuthedRequest, res) => {
    try {
      const tp = await prisma.testParticipant.findUnique({
        where: { id: req.params.testParticipantId },
        include: {
          participant: true,
          testApplication: {
            include: {
              questionnaire: {
                include: {
                  dimensions: { orderBy: { order: 'asc' } },
                  questions: {
                    orderBy: { order: 'asc' },
                    include: { options: { orderBy: { order: 'asc' } } }
                  }
                }
              }
            }
          }
        }
      });
      if (!tp) {
        return res.status(404).json({ error: 'Asignación de test no encontrada' });
      }

      const quest = tp.testApplication.questionnaire;
      const dimensions = quest.dimensions.map(d => ({
        id: d.id,
        questionnaire_id: d.questionnaireId,
        name: d.name,
        description: d.description || '',
        order: d.order
      }));

      const questions = quest.questions.map(q => ({
        id: q.id,
        questionnaire_id: q.questionnaireId,
        dimension_id: q.dimensionId || undefined,
        question: q.question,
        type: q.type.toLowerCase(),
        required: q.required,
        order: q.order,
        options: q.options.map(o => ({
          id: o.id,
          question_id: o.questionId,
          label: o.label,
          value: Number(o.value) || o.value,
          order: o.order
        }))
      }));

      const savedResponses = await prisma.testResponse.findMany({
        where: { testParticipantId: tp.id }
      });

      res.json({
        test_participant_id: tp.id,
        status: tp.status.toLowerCase(),
        participant: {
          id: tp.participant.id,
          name: tp.participant.name,
          email: tp.participant.email || '',
          document_number: tp.participant.documentNumber
        },
        application: {
          id: tp.testApplication.id,
          name: tp.testApplication.name,
          type: tp.testApplication.type.toLowerCase(),
          status: tp.testApplication.status.toLowerCase()
        },
        questionnaire: {
          ...quest,
          status: quest.status.toLowerCase(),
          dimensions,
          questions
        },
        saved_responses: savedResponses.map(r => ({
          id: r.id,
          test_participant_id: r.testParticipantId,
          question_id: r.questionId,
          option_id: r.optionId || undefined,
          value: r.value,
          text_value: r.textValue || undefined,
          answered_at: r.answeredAt.toISOString()
        }))
      });
    } catch (err) {
      console.error('Error obteniendo formulario:', err);
      res.status(500).json({ error: 'Error al obtener el formulario' });
    }
  });

  app.post('/api/responses', async (req: AuthedRequest, res) => {
    const { test_participant_id, responses, complete } = req.body;
    if (!test_participant_id || !Array.isArray(responses)) {
      return res.status(400).json({ error: 'Se requieren el ID de asignación y las respuestas' });
    }

    try {
      const tp = await prisma.testParticipant.findUnique({
        where: { id: test_participant_id },
        include: { testApplication: true }
      });
      if (!tp) {
        return res.status(404).json({ error: 'Asignación de test no encontrada' });
      }

      if (tp.testApplication.status === 'CLOSED' && tp.status === 'COMPLETED' && !req.body.override_admin) {
        return res.status(400).json({ error: 'La aplicación se encuentra cerrada y las respuestas ya han sido enviadas.' });
      }

      const clientIp = getClientIp(req);

      for (const item of responses) {
        if (!item.question_id) continue;

        const existing = await prisma.testResponse.findUnique({
          where: {
            testParticipantId_questionId: {
              testParticipantId: test_participant_id,
              questionId: item.question_id
            }
          }
        });

        if (existing) {
          await prisma.testResponse.update({
            where: { id: existing.id },
            data: {
              value: Number(item.value),
              textValue: item.text_value,
              optionId: item.option_id,
              answeredAt: new Date(),
              ipAddress: clientIp
            }
          });
        } else {
          await prisma.testResponse.create({
            data: {
              testParticipantId: test_participant_id,
              questionId: item.question_id,
              optionId: item.option_id,
              value: Number(item.value),
              textValue: item.text_value,
              ipAddress: clientIp
            }
          });
        }
      }

      let newStatus: TestParticipantStatus = tp.status;
      if (complete) {
        newStatus = 'COMPLETED';
        await prisma.testParticipant.update({
          where: { id: tp.id },
          data: { status: 'COMPLETED', completedAt: new Date(), ipAddress: clientIp }
        });
      } else if (tp.status === 'PENDING') {
        newStatus = 'IN_PROGRESS';
        await prisma.testParticipant.update({
          where: { id: tp.id },
          data: { status: 'IN_PROGRESS', startedAt: new Date(), ipAddress: clientIp }
        });
      }

      res.json({
        message: complete ? 'Cuestionario enviado exitosamente' : 'Respuestas guardadas temporalmente',
        status: newStatus.toLowerCase()
      });
    } catch (err) {
      console.error('Error guardando respuestas:', err);
      res.status(500).json({ error: 'Error al guardar las respuestas' });
    }
  });

  // ============================================
  // RESULTS & COMPARISONS
  // ============================================
  app.get('/api/results/:applicationId', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const app = await prisma.testApplication.findFirst({
        where: { id: req.params.applicationId, organizationId: req.user!.organizationId },
        include: {
          questionnaire: true,
          testParticipants: {
            include: { responses: true }
          }
        }
      });
      if (!app) {
        return res.status(404).json({ error: 'Aplicación no encontrada' });
      }

      const quest = app.questionnaire;
      const dimensions = await prisma.dimension.findMany({
        where: { questionnaireId: quest.id },
        orderBy: { order: 'asc' }
      });
      const questions = await prisma.question.findMany({
        where: { questionnaireId: quest.id },
        orderBy: { order: 'asc' }
      });

      const allResponses = app.testParticipants.flatMap(tp => tp.responses);
      const completedCount = app.testParticipants.filter(tp => tp.status === 'COMPLETED').length;

      const questionResults = questions.map(q => {
        const qResponses = allResponses.filter(r => r.questionId === q.id);
        const sum = qResponses.reduce((acc, r) => acc + r.value, 0);
        const avg = qResponses.length > 0 ? parseFloat((sum / qResponses.length).toFixed(2)) : 0;
        const distribution: { [val: number]: number } = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        qResponses.forEach(r => {
          if (distribution[r.value] !== undefined) distribution[r.value]++;
        });
        const dim = dimensions.find(d => d.id === q.dimensionId);
        return {
          question_id: q.id,
          question: q.question,
          dimension_id: q.dimensionId || undefined,
          dimension_name: dim ? dim.name : 'Sin dimensión',
          order: q.order,
          average: avg,
          distribution,
          total_responses: qResponses.length
        };
      });

      const dimensionResults = dimensions.map(dim => {
        const dimQuestions = questions.filter(q => q.dimensionId === dim.id);
        const dimQuestionAverages = dimQuestions.map(q => {
          const qRes = questionResults.find(qr => qr.question_id === q.id);
          return {
            question_id: q.id,
            question: q.question,
            order: q.order,
            average: qRes ? qRes.average : 0,
            total_responses: qRes ? qRes.total_responses : 0
          };
        });
        const sum = dimQuestionAverages.reduce((acc, qa) => acc + qa.average, 0);
        const avg = dimQuestionAverages.length > 0 ? parseFloat((sum / dimQuestionAverages.length).toFixed(2)) : 0;
        return {
          dimension_id: dim.id,
          dimension_name: dim.name,
          average: avg,
          questions_count: dimQuestions.length,
          question_averages: dimQuestionAverages
        };
      });

      const totalSum = allResponses.reduce((acc, r) => acc + r.value, 0);
      const overallAvg = allResponses.length > 0 ? parseFloat((totalSum / allResponses.length).toFixed(2)) : 0;

      res.json({
        application_id: app.id,
        application_name: app.name,
        application_type: app.type.toLowerCase(),
        questionnaire_title: quest.title,
        total_assigned: app.testParticipants.length,
        completed_count: completedCount,
        pending_count: app.testParticipants.length - completedCount,
        overall_average: overallAvg,
        dimensions: dimensionResults,
        questions: questionResults
      });
    } catch (err) {
      console.error('Error calculando resultados:', err);
      res.status(500).json({ error: 'Error al calcular los resultados' });
    }
  });

  app.get('/api/results/:applicationId/individual/:testParticipantId', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const tp = await prisma.testParticipant.findFirst({
        where: {
          id: req.params.testParticipantId,
          testApplication: {
            id: req.params.applicationId,
            organizationId: req.user!.organizationId
          }
        },
        include: {
          participant: true,
          testApplication: { include: { questionnaire: true } },
          responses: true
        }
      });
      if (!tp) {
        return res.status(404).json({ error: 'Participante de test no encontrado' });
      }

      const quest = tp.testApplication.questionnaire;
      const dimensions = await prisma.dimension.findMany({
        where: { questionnaireId: quest.id },
        orderBy: { order: 'asc' }
      });
      const questions = await prisma.question.findMany({
        where: { questionnaireId: quest.id },
        orderBy: { order: 'asc' },
        include: { options: { orderBy: { order: 'asc' } } }
      });

      const questionsWithResponses = await Promise.all(questions.map(async q => {
        const resp = tp.responses.find(r => r.questionId === q.id);
        const selectedOpt = resp ? q.options.find(o => o.id === resp.optionId || o.value === String(resp.value)) : undefined;
        return {
          id: q.id,
          questionnaire_id: q.questionnaireId,
          dimension_id: q.dimensionId || undefined,
          question: q.question,
          type: q.type.toLowerCase(),
          required: q.required,
          order: q.order,
          options: q.options.map(o => ({
            id: o.id,
            label: o.label,
            value: Number(o.value) || o.value,
            order: o.order
          })),
          response: resp ? {
            value: resp.value,
            text_value: resp.textValue || undefined,
            option_label: selectedOpt ? selectedOpt.label : undefined,
            answered_at: resp.answeredAt.toISOString(),
            ip_address: resp.ipAddress || tp.ipAddress
          } : null
        };
      }));

      res.json({
        participant: {
          id: tp.participant.id,
          name: tp.participant.name,
          email: tp.participant.email || '',
          document_number: tp.participant.documentNumber
        },
        test_participant: {
          id: tp.id,
          status: tp.status.toLowerCase(),
          completed_at: tp.completedAt ? tp.completedAt.toISOString() : undefined,
          started_at: tp.startedAt ? tp.startedAt.toISOString() : undefined,
          ip_address: tp.ipAddress
        },
        application: {
          id: tp.testApplication.id,
          name: tp.testApplication.name,
          type: tp.testApplication.type.toLowerCase(),
          status: tp.testApplication.status.toLowerCase()
        },
        questionnaire: quest,
        dimensions: dimensions.map(d => ({
          id: d.id,
          name: d.name,
          order: d.order
        })),
        questions: questionsWithResponses
      });
    } catch (err) {
      console.error('Error obteniendo respuesta individual:', err);
      res.status(500).json({ error: 'Error al obtener la respuesta individual' });
    }
  });

  app.get('/api/comparison', requireAuth, async (req: AuthedRequest, res) => {
    const preAppId = req.query.pre_app_id as string;
    const postAppId = req.query.post_app_id as string;

    if (!preAppId || !postAppId) {
      return res.status(400).json({ error: 'Se requieren pre_app_id y post_app_id para comparar' });
    }

    try {
      const [preApp, postApp] = await Promise.all([
        prisma.testApplication.findFirst({ where: { id: preAppId, organizationId: req.user!.organizationId }, include: { questionnaire: true } }),
        prisma.testApplication.findFirst({ where: { id: postAppId, organizationId: req.user!.organizationId }, include: { questionnaire: true } })
      ]);

      if (!preApp || !postApp) {
        return res.status(404).json({ error: 'Una de las aplicaciones no fue encontrada' });
      }

      const quest = preApp.questionnaire;
      const dimensions = await prisma.dimension.findMany({
        where: { questionnaireId: quest.id },
        orderBy: { order: 'asc' }
      });
      const questions = await prisma.question.findMany({
        where: { questionnaireId: quest.id },
        orderBy: { order: 'asc' }
      });
      const participants = await prisma.participant.findMany({
        where: { organizationId: req.user!.organizationId }
      });

      const preTPs = await prisma.testParticipant.findMany({
        where: { testApplicationId: preApp.id },
        include: { responses: true }
      });
      const postTPs = await prisma.testParticipant.findMany({
        where: { testApplicationId: postApp.id },
        include: { responses: true }
      });

      const calcResults = (tps: typeof preTPs) => {
        const allResponses = tps.flatMap(tp => tp.responses);
        const qResults = questions.map(q => {
          const qResponses = allResponses.filter(r => r.questionId === q.id);
          const sum = qResponses.reduce((acc, r) => acc + r.value, 0);
          return {
            question_id: q.id,
            average: qResponses.length > 0 ? parseFloat((sum / qResponses.length).toFixed(2)) : 0
          };
        });
        const dimResults = dimensions.map(dim => {
          const dimQs = questions.filter(q => q.dimensionId === dim.id);
          const avgs = dimQs.map(q => qResults.find(qr => qr.question_id === q.id)?.average || 0);
          const sum = avgs.reduce((a, b) => a + b, 0);
          return {
            dimension_id: dim.id,
            average: avgs.length > 0 ? parseFloat((sum / avgs.length).toFixed(2)) : 0
          };
        });
        const totalSum = allResponses.reduce((acc, r) => acc + r.value, 0);
        const overall = allResponses.length > 0 ? parseFloat((totalSum / allResponses.length).toFixed(2)) : 0;
        return { qResults, dimResults, overall };
      };

      const pre = calcResults(preTPs);
      const post = calcResults(postTPs);

      const compDimensions = dimensions.map(dim => {
        const preDim = pre.dimResults.find(d => d.dimension_id === dim.id) || { average: 0 };
        const postDim = post.dimResults.find(d => d.dimension_id === dim.id) || { average: 0 };
        const diff = parseFloat((postDim.average - preDim.average).toFixed(2));
        const pct = preDim.average > 0 ? parseFloat(((diff / preDim.average) * 100).toFixed(1)) : 0;
        return {
          dimension_id: dim.id,
          dimension_name: dim.name,
          pre_average: preDim.average,
          post_average: postDim.average,
          difference: diff,
          percentage_change: pct
        };
      });

      const compQuestions = questions.map(q => {
        const preQ = pre.qResults.find(qr => qr.question_id === q.id) || { average: 0 };
        const postQ = post.qResults.find(qr => qr.question_id === q.id) || { average: 0 };
        const dim = dimensions.find(d => d.id === q.dimensionId);
        return {
          question_id: q.id,
          question: q.question,
          dimension_name: dim ? dim.name : 'Sin dimensión',
          order: q.order,
          pre_average: preQ.average,
          post_average: postQ.average,
          difference: parseFloat((postQ.average - preQ.average).toFixed(2))
        };
      });

      const compParticipants = participants.map(p => {
        const preTP = preTPs.find(tp => tp.participantId === p.id);
        const postTP = postTPs.find(tp => tp.participantId === p.id);
        const preRes = preTP ? preTP.responses : [];
        const postRes = postTP ? postTP.responses : [];

        const preSum = preRes.reduce((acc, r) => acc + r.value, 0);
        const preOverall = preRes.length > 0 ? parseFloat((preSum / preRes.length).toFixed(2)) : 0;
        const postSum = postRes.reduce((acc, r) => acc + r.value, 0);
        const postOverall = postRes.length > 0 ? parseFloat((postSum / postRes.length).toFixed(2)) : 0;
        const diffOverall = parseFloat((postOverall - preOverall).toFixed(2));

        const dimBreakdown = dimensions.map(dim => {
          const dimQs = questions.filter(q => q.dimensionId === dim.id).map(q => q.id);
          const pPreRes = preRes.filter(r => dimQs.includes(r.questionId));
          const pPostRes = postRes.filter(r => dimQs.includes(r.questionId));
          const preDimAvg = pPreRes.length > 0 ? parseFloat((pPreRes.reduce((a, b) => a + b.value, 0) / pPreRes.length).toFixed(2)) : 0;
          const postDimAvg = pPostRes.length > 0 ? parseFloat((pPostRes.reduce((a, b) => a + b.value, 0) / pPostRes.length).toFixed(2)) : 0;
          return {
            dimension_id: dim.id,
            dimension_name: dim.name,
            pre_average: preDimAvg,
            post_average: postDimAvg,
            difference: parseFloat((postDimAvg - preDimAvg).toFixed(2))
          };
        });

        return {
          participant_id: p.id,
          name: p.name,
          document_number: p.documentNumber,
          pre_overall: preOverall,
          post_overall: postOverall,
          difference: diffOverall,
          pre_completed_at: preTP?.completedAt ? preTP.completedAt.toISOString() : undefined,
          post_completed_at: postTP?.completedAt ? postTP.completedAt.toISOString() : undefined,
          ip_address_pre: preTP?.ipAddress,
          ip_address_post: postTP?.ipAddress,
          dimensions: dimBreakdown
        };
      });

      res.json({
        questionnaire_title: quest.title,
        pre_application_name: preApp.name,
        post_application_name: postApp.name,
        pre_overall_average: pre.overall,
        post_overall_average: post.overall,
        overall_difference: parseFloat((post.overall - pre.overall).toFixed(2)),
        dimensions: compDimensions,
        questions: compQuestions,
        participants: compParticipants
      });
    } catch (err) {
      console.error('Error calculando comparativa:', err);
      res.status(500).json({ error: 'Error al calcular la comparativa' });
    }
  });

  // ============================================
  // EXPORT
  // ============================================
  app.get('/api/export/:applicationId', requireAuth, async (req: AuthedRequest, res) => {
    const format = (req.query.format as string) || 'csv';
    try {
      const app = await prisma.testApplication.findFirst({
        where: { id: req.params.applicationId, organizationId: req.user!.organizationId },
        include: {
          questionnaire: true,
          testParticipants: {
            include: {
              participant: true,
              responses: true
            }
          }
        }
      });
      if (!app) {
        return res.status(404).json({ error: 'Aplicación no encontrada' });
      }

      const questions = await prisma.question.findMany({
        where: { questionnaireId: app.questionnaireId },
        orderBy: { order: 'asc' }
      });

      const matrixRows = app.testParticipants.map(tp => {
        const scores: { [order: number]: number } = {};
        let sum = 0;
        let count = 0;
        questions.forEach(q => {
          const r = tp.responses.find(resp => resp.questionId === q.id);
          const val = r ? r.value : 0;
          scores[q.order] = val;
          if (val > 0) {
            sum += val;
            count++;
          }
        });
        const avg = count > 0 ? parseFloat((sum / count).toFixed(2)) : 0;
        return {
          participant_name: tp.participant.name,
          document_number: tp.participant.documentNumber,
          test_type: app.type.toUpperCase(),
          submitted_at: tp.completedAt ? tp.completedAt.toISOString() : tp.updatedAt.toISOString(),
          ip_address: tp.ipAddress || '',
          scores,
          total_average: avg
        };
      });

      if (format === 'csv') {
        let csv = `Participante,Documento,Tipo,Fecha y Hora Envío,Dirección IP,${questions.map(q => `P${q.order}`).join(',')},Promedio Total\n`;
        matrixRows.forEach(row => {
          csv += `"${row.participant_name}","${row.document_number}","${row.test_type}","${row.submitted_at || ''}","${row.ip_address || ''}",${questions.map(q => row.scores[q.order] || '').join(',')},${row.total_average}\n`;
        });

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="Respuestas_${app.name.replace(/[^a-zA-Z0-9]/g, '_')}.csv"`);
        return res.send(csv);
      }

      res.json({
        application_name: app.name,
        questions: questions.map(q => ({ order: q.order, question: q.question })),
        rows: matrixRows
      });
    } catch (err) {
      console.error('Error exportando datos:', err);
      res.status(500).json({ error: 'Error al exportar los datos' });
    }
  });

  // ============================================
  // SEED / DEMO RESET
  // ============================================
  app.post('/api/seed/reset', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { execSeedForOrg } = await import('./server/seed-org');
      await execSeedForOrg(req.user!.organizationId, req.user!.id);
      res.json({ message: 'Datos DEMO reiniciados con éxito' });
    } catch (err) {
      console.error('Error reiniciando datos demo:', err);
      res.status(500).json({ error: 'Error al reiniciar los datos demo' });
    }
  });

  // Vite Middleware / Static Serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server environment running on http://localhost:${PORT}`);
    console.log(`Database: ${process.env.DATABASE_URL ? 'Supabase/PostgreSQL conectada' : 'DATABASE_URL no configurada'}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
