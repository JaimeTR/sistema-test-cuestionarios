import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import {
  INITIAL_QUESTIONNAIRE,
  INITIAL_DIMENSIONS,
  INITIAL_QUESTIONS,
  INITIAL_PARTICIPANTS,
  LIKERT_OPTIONS
} from '../src/data/seedData';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL no está configurada. Revisa tu archivo .env');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  console.log('🌱 Iniciando seed...');

  // 1. Organización por defecto
  const orgName = process.env.ORG_NAME || 'Investigación Académica';
  const orgSlug = process.env.ORG_SLUG || 'investigacion-academica';

  let org = await prisma.organization.findUnique({ where: { slug: orgSlug } });
  if (!org) {
    org = await prisma.organization.create({
      data: { name: orgName, slug: orgSlug, description: 'Organización principal de la investigación' }
    });
    console.log(`✅ Organización creada: ${org.name}`);
  } else {
    console.log(`ℹ️ Organización existente: ${org.name}`);
  }

  // 2. Usuario Admin inicial
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@tesis.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';

  let admin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 10),
        name: 'Administrador',
        role: 'ADMIN',
        organizationId: org.id
      }
    });
    console.log(`✅ Usuario admin creado: ${adminEmail} / ${adminPassword}`);
  } else {
    console.log(`ℹ️ Usuario admin existente: ${adminEmail}`);
  }

  // 3. Cuestionario demo
  let questionnaire = await prisma.questionnaire.findFirst({
    where: { organizationId: org.id, isDemo: true }
  });

  if (!questionnaire) {
    questionnaire = await prisma.questionnaire.create({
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
        organizationId: org.id,
        createdById: admin.id
      }
    });
    console.log(`✅ Cuestionario demo creado: ${questionnaire.title.slice(0, 50)}...`);

    // Dimensiones + Preguntas + Opciones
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
    console.log(`✅ Dimensiones, preguntas y opciones creadas (${INITIAL_QUESTIONS.length} preguntas)`);
  } else {
    console.log(`ℹ️ Cuestionario demo existente`);
  }

  // 4. Participantes demo
  let participantCount = await prisma.participant.count({ where: { organizationId: org.id } });
  if (participantCount === 0) {
    await prisma.participant.createMany({
      data: INITIAL_PARTICIPANTS.map(p => ({
        name: p.name,
        email: p.email,
        documentNumber: p.document_number,
        organizationId: org.id,
        createdById: admin.id
      }))
    });
    participantCount = INITIAL_PARTICIPANTS.length;
    console.log(`✅ ${participantCount} participantes demo creados`);
  } else {
    console.log(`ℹ️ Participantes existentes: ${participantCount}`);
  }

  // 5. Aplicaciones Pre-Test / Post-Test
  const appCount = await prisma.testApplication.count({ where: { organizationId: org.id } });
  if (appCount === 0) {
    const preApp = await prisma.testApplication.create({
      data: {
        name: 'Evaluación Inicial PRE-TEST (Atención Tradicional / Pre-IA 2026)',
        type: 'PRE_TEST',
        status: 'CLOSED',
        startsAt: new Date('2026-04-01T00:00:00Z'),
        endsAt: new Date('2026-05-31T23:59:59Z'),
        organizationId: org.id,
        questionnaireId: questionnaire.id,
        createdById: admin.id
      }
    });

    const postApp = await prisma.testApplication.create({
      data: {
        name: 'Evaluación Final POST-TEST (Atención con Agente de IA 2026)',
        type: 'POST_TEST',
        status: 'ACTIVE',
        startsAt: new Date('2026-06-01T00:00:00Z'),
        endsAt: new Date('2026-07-31T23:59:59Z'),
        organizationId: org.id,
        questionnaireId: questionnaire.id,
        createdById: admin.id
      }
    });

    // Asignar participantes a ambas aplicaciones
    const participants = await prisma.participant.findMany({ where: { organizationId: org.id } });
    for (const p of participants) {
      await prisma.testParticipant.createMany({
        data: [
          { testApplicationId: preApp.id, participantId: p.id, status: 'PENDING' },
          { testApplicationId: postApp.id, participantId: p.id, status: 'PENDING' }
        ]
      });
    }
    console.log(`✅ Aplicaciones PRE-TEST y POST-TEST creadas con ${participants.length} participantes cada una`);
  } else {
    console.log(`ℹ️ Aplicaciones existentes`);
  }

  console.log('🎉 Seed completado con éxito');
}

main()
  .catch(e => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
