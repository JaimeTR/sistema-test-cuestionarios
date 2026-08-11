import { prisma } from './prisma';
import {
  INITIAL_QUESTIONNAIRE,
  INITIAL_DIMENSIONS,
  INITIAL_QUESTIONS,
  INITIAL_PARTICIPANTS,
  LIKERT_OPTIONS
} from '../src/data/seedData';

export async function execSeedForOrg(organizationId: string, createdById: string) {
  // Elimina los datos demo existentes de la organización (cascade en Prisma)
  await prisma.testResponse.deleteMany({
    where: { testParticipant: { testApplication: { organizationId } } }
  });
  await prisma.testParticipant.deleteMany({
    where: { testApplication: { organizationId } }
  });
  await prisma.testApplication.deleteMany({ where: { organizationId } });
  await prisma.participant.deleteMany({ where: { organizationId } });
  await prisma.questionnaire.deleteMany({ where: { organizationId } });

  // 1. Cuestionario demo
  const questionnaire = await prisma.questionnaire.create({
    data: {
      title: INITIAL_QUESTIONNAIRE.title,
      description: INITIAL_QUESTIONNAIRE.description,
      instructions: INITIAL_QUESTIONNAIRE.instructions,
      institution: INITIAL_QUESTIONNAIRE.institution,
      school: INITIAL_QUESTIONNAIRE.school,
      documentType: INITIAL_QUESTIONNAIRE.document_type,
      author: INITIAL_QUESTIONNAIRE.author,
      status: 'PUBLISHED',
      isDemo: true,
      organizationId,
      createdById
    }
  });

  for (const dim of INITIAL_DIMENSIONS) {
    const newDim = await prisma.dimension.create({
      data: {
        name: dim.name,
        description: dim.description,
        order: dim.order,
        questionnaireId: questionnaire.id
      }
    });

    const dimQuestions = INITIAL_QUESTIONS.filter(q => q.dimension_id === dim.id);
    for (const q of dimQuestions) {
      const newQ = await prisma.question.create({
        data: {
          question: q.question,
          type: 'LIKERT',
          required: q.required,
          order: q.order,
          questionnaireId: questionnaire.id,
          dimensionId: newDim.id
        }
      });

      await prisma.option.createMany({
        data: LIKERT_OPTIONS.map(opt => ({
          label: opt.label,
          value: String(opt.value),
          order: opt.order,
          questionId: newQ.id
        }))
      });
    }
  }

  // 2. Participantes demo
  await prisma.participant.createMany({
    data: INITIAL_PARTICIPANTS.map(p => ({
      name: p.name,
      email: p.email,
      documentNumber: p.document_number,
      organizationId,
      createdById
    }))
  });

  // 3. Aplicaciones Pre / Post con participantes asignados
  const preApp = await prisma.testApplication.create({
    data: {
      name: 'Evaluación Inicial PRE-TEST (Atención Tradicional / Pre-IA 2026)',
      type: 'PRE_TEST',
      status: 'CLOSED',
      startsAt: new Date('2026-04-01T00:00:00Z'),
      endsAt: new Date('2026-05-31T23:59:59Z'),
      organizationId,
      questionnaireId: questionnaire.id,
      createdById
    }
  });

  const postApp = await prisma.testApplication.create({
    data: {
      name: 'Evaluación Final POST-TEST (Atención con Agente de IA 2026)',
      type: 'POST_TEST',
      status: 'ACTIVE',
      startsAt: new Date('2026-06-01T00:00:00Z'),
      endsAt: new Date('2026-07-31T23:59:59Z'),
      organizationId,
      questionnaireId: questionnaire.id,
      createdById
    }
  });

  const participants = await prisma.participant.findMany({ where: { organizationId } });
  await prisma.testParticipant.createMany({
    data: participants.flatMap(p => [
      { testApplicationId: preApp.id, participantId: p.id, status: 'PENDING' as const },
      { testApplicationId: postApp.id, participantId: p.id, status: 'PENDING' as const }
    ]),
    skipDuplicates: true
  });

  return { questionnaire, preApp, postApp, participantCount: participants.length };
}
