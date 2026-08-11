-- ============================================================
--  SCRIPT COMPLETO: MÓDULO DE TEST Y CUESTIONARIOS (SUPABASE)
--  Ejecutar en: Supabase Dashboard -> SQL Editor -> New query
--  Un solo bloque, pegar y hacer clic en RUN
-- ============================================================

-- ============ 1. TABLAS ============
CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'RESEARCHER', 'PARTICIPANT');
CREATE TYPE "QuestionnaireStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CLOSED');
CREATE TYPE "QuestionType" AS ENUM ('LIKERT', 'SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TEXT', 'NUMBER');
CREATE TYPE "TestApplicationType" AS ENUM ('PRE_TEST', 'POST_TEST');
CREATE TYPE "TestApplicationStatus" AS ENUM ('DRAFT', 'ACTIVE', 'CLOSED');
CREATE TYPE "TestParticipantStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED');

CREATE TABLE "organizations" (
    "id" TEXT NOT NULL, "name" TEXT NOT NULL, "slug" TEXT NOT NULL, "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "users" (
    "id" TEXT NOT NULL, "email" TEXT NOT NULL, "passwordHash" TEXT NOT NULL, "name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'RESEARCHER', "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL, "organizationId" TEXT NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "questionnaires" (
    "id" TEXT NOT NULL, "title" TEXT NOT NULL, "description" TEXT, "instructions" TEXT,
    "institution" TEXT, "school" TEXT, "documentType" TEXT, "author" TEXT,
    "status" "QuestionnaireStatus" NOT NULL DEFAULT 'DRAFT', "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
    "organizationId" TEXT NOT NULL, "createdById" TEXT NOT NULL, "updatedById" TEXT,
    CONSTRAINT "questionnaires_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "dimensions" (
    "id" TEXT NOT NULL, "name" TEXT NOT NULL, "description" TEXT, "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
    "questionnaireId" TEXT NOT NULL,
    CONSTRAINT "dimensions_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "questions" (
    "id" TEXT NOT NULL, "question" TEXT NOT NULL, "description" TEXT,
    "type" "QuestionType" NOT NULL DEFAULT 'LIKERT', "required" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
    "questionnaireId" TEXT NOT NULL, "dimensionId" TEXT,
    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "options" (
    "id" TEXT NOT NULL, "label" TEXT NOT NULL, "value" TEXT NOT NULL, "order" INTEGER NOT NULL DEFAULT 0,
    "questionId" TEXT NOT NULL,
    CONSTRAINT "options_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "participants" (
    "id" TEXT NOT NULL, "name" TEXT NOT NULL, "email" TEXT, "documentNumber" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
    "organizationId" TEXT NOT NULL, "createdById" TEXT NOT NULL,
    CONSTRAINT "participants_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "test_applications" (
    "id" TEXT NOT NULL, "name" TEXT NOT NULL, "type" "TestApplicationType" NOT NULL,
    "status" "TestApplicationStatus" NOT NULL DEFAULT 'DRAFT', "startsAt" TIMESTAMP(3), "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
    "organizationId" TEXT NOT NULL, "questionnaireId" TEXT NOT NULL, "createdById" TEXT NOT NULL,
    CONSTRAINT "test_applications_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "test_participants" (
    "id" TEXT NOT NULL, "status" "TestParticipantStatus" NOT NULL DEFAULT 'PENDING',
    "startedAt" TIMESTAMP(3), "completedAt" TIMESTAMP(3), "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
    "testApplicationId" TEXT NOT NULL, "participantId" TEXT NOT NULL,
    CONSTRAINT "test_participants_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "test_responses" (
    "id" TEXT NOT NULL, "value" INTEGER NOT NULL, "textValue" TEXT,
    "answeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
    "testParticipantId" TEXT NOT NULL, "questionId" TEXT NOT NULL, "optionId" TEXT,
    CONSTRAINT "test_responses_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "organizations_slug_key" ON "organizations"("slug");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "questionnaires_organizationId_idx" ON "questionnaires"("organizationId");
CREATE INDEX "questionnaires_createdById_idx" ON "questionnaires"("createdById");
CREATE INDEX "dimensions_questionnaireId_idx" ON "dimensions"("questionnaireId");
CREATE INDEX "questions_questionnaireId_idx" ON "questions"("questionnaireId");
CREATE INDEX "questions_dimensionId_idx" ON "questions"("dimensionId");
CREATE INDEX "options_questionId_idx" ON "options"("questionId");
CREATE INDEX "participants_organizationId_idx" ON "participants"("organizationId");
CREATE UNIQUE INDEX "participants_organizationId_documentNumber_key" ON "participants"("organizationId", "documentNumber");
CREATE INDEX "test_applications_organizationId_idx" ON "test_applications"("organizationId");
CREATE INDEX "test_applications_questionnaireId_idx" ON "test_applications"("questionnaireId");
CREATE INDEX "test_participants_testApplicationId_idx" ON "test_participants"("testApplicationId");
CREATE INDEX "test_participants_participantId_idx" ON "test_participants"("participantId");
CREATE UNIQUE INDEX "test_participants_testApplicationId_participantId_key" ON "test_participants"("testApplicationId", "participantId");
CREATE INDEX "test_responses_testParticipantId_idx" ON "test_responses"("testParticipantId");
CREATE INDEX "test_responses_questionId_idx" ON "test_responses"("questionId");
CREATE UNIQUE INDEX "test_responses_testParticipantId_questionId_key" ON "test_responses"("testParticipantId", "questionId");

ALTER TABLE "users" ADD CONSTRAINT "users_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "questionnaires" ADD CONSTRAINT "questionnaires_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "questionnaires" ADD CONSTRAINT "questionnaires_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "questionnaires" ADD CONSTRAINT "questionnaires_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "dimensions" ADD CONSTRAINT "dimensions_questionnaireId_fkey" FOREIGN KEY ("questionnaireId") REFERENCES "questionnaires"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "questions" ADD CONSTRAINT "questions_questionnaireId_fkey" FOREIGN KEY ("questionnaireId") REFERENCES "questionnaires"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "questions" ADD CONSTRAINT "questions_dimensionId_fkey" FOREIGN KEY ("dimensionId") REFERENCES "dimensions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "options" ADD CONSTRAINT "options_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "participants" ADD CONSTRAINT "participants_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "participants" ADD CONSTRAINT "participants_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "test_applications" ADD CONSTRAINT "test_applications_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "test_applications" ADD CONSTRAINT "test_applications_questionnaireId_fkey" FOREIGN KEY ("questionnaireId") REFERENCES "questionnaires"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "test_applications" ADD CONSTRAINT "test_applications_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "test_participants" ADD CONSTRAINT "test_participants_testApplicationId_fkey" FOREIGN KEY ("testApplicationId") REFERENCES "test_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "test_participants" ADD CONSTRAINT "test_participants_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "test_responses" ADD CONSTRAINT "test_responses_testParticipantId_fkey" FOREIGN KEY ("testParticipantId") REFERENCES "test_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "test_responses" ADD CONSTRAINT "test_responses_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "test_responses" ADD CONSTRAINT "test_responses_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "options"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============ 2. ORGANIZACIÓN Y USUARIO ADMIN ============
INSERT INTO "organizations" ("id", "name", "slug", "description", "updatedAt") VALUES
('org-tesis-2026', 'Investigación Académica - UCV', 'investigacion-academica', 'Organización principal de la investigación', now());

-- Usuario ADMIN: jaimetr1309@gmail.com / Tarazpna1309
INSERT INTO "users" ("id", "email", "passwordHash", "name", "role", "updatedAt", "organizationId") VALUES
('user-admin-1', 'jaimetr1309@gmail.com', '$2b$10$xR22UiZU9h/nkxXomLQ/gOM2vH9p/SiZUwr2kvwIJ9DoYfRrobgme', 'Jaime Tarazona', 'ADMIN', now(), 'org-tesis-2026');

-- ============ 3. CUESTIONARIO DEMO ============
INSERT INTO "questionnaires" ("id", "title", "description", "instructions", "institution", "school", "documentType", "author", "status", "isDemo", "updatedAt", "organizationId", "createdById") VALUES
('quest-inmobiliaria-2026',
 'Implementación de un agente de inteligencia artificial para optimizar la gestión de clientes en una empresa inmobiliaria de Lima, 2026',
 'Cuestionario de evaluación pre-test y post-test para la investigación sobre gestión de clientes en la agencia inmobiliaria.',
 'Estimado/a participante, el presente cuestionario tiene como finalidad evaluar la gestión de clientes potenciales de la agencia inmobiliaria. Sus respuestas son confidenciales y serán utilizadas únicamente con fines académicos. Marque con una (X) la alternativa que mejor represente su experiencia, según la siguiente escala: 1 = Totalmente en desacuerdo | 2 = En desacuerdo | 3 = Ni de acuerdo ni en desacuerdo | 4 = De acuerdo | 5 = Totalmente de acuerdo',
 'UNIVERSIDAD CÉSAR VALLEJO',
 'ESCUELA DE POSGRADO - MAESTRÍA EN INGENIERÍA DE SISTEMAS',
 'ANEXO 1: INSTRUMENTO DE RECOLECCIÓN DE DATOS',
 'Tarazona Rodriguez, Jaime Alexander',
 'PUBLISHED', true, now(), 'org-tesis-2026', 'user-admin-1');

-- ============ 4. DIMENSIONES ============
INSERT INTO "dimensions" ("id", "name", "description", "order", "updatedAt", "questionnaireId") VALUES
('dim-1', 'Facilidad de uso', 'Evaluación de la usabilidad e interacción inicial con el sistema de atención', 1, now(), 'quest-inmobiliaria-2026'),
('dim-2', 'Claridad de la información', 'Evaluación de la precisión, comprensión y calidad de la información sobre inmuebles', 2, now(), 'quest-inmobiliaria-2026'),
('dim-3', 'Tiempo de espera y eficiencia', 'Medición de la velocidad de respuesta, disponibilidad 24/7 y agilidad de atención', 3, now(), 'quest-inmobiliaria-2026'),
('dim-4', 'Atención y comunicación', 'Valoración del trato cordial, adaptación contextual y fluidez comunicativa', 4, now(), 'quest-inmobiliaria-2026');

-- ============ 5. PREGUNTAS (20) ============
INSERT INTO "questions" ("id", "question", "type", "required", "order", "updatedAt", "questionnaireId", "dimensionId") VALUES
('q-1',  '1. Me resultó fácil iniciar la comunicación con el sistema de atención de la agencia.', 'LIKERT', true, 1, now(), 'quest-inmobiliaria-2026', 'dim-1'),
('q-2',  '2. Los pasos para registrar mis datos o consultas fueron sencillos de seguir.', 'LIKERT', true, 2, now(), 'quest-inmobiliaria-2026', 'dim-1'),
('q-3',  '3. Pude agendar una cita o consulta sin dificultad desde el primer intento.', 'LIKERT', true, 3, now(), 'quest-inmobiliaria-2026', 'dim-1'),
('q-4',  '4. El sistema me guió de forma clara durante todo el proceso de atención.', 'LIKERT', true, 4, now(), 'quest-inmobiliaria-2026', 'dim-1'),
('q-5',  '5. No necesité ayuda adicional para utilizar el sistema de atención.', 'LIKERT', true, 5, now(), 'quest-inmobiliaria-2026', 'dim-1'),
('q-6',  '6. La información recibida sobre los inmuebles disponibles fue clara y comprensible.', 'LIKERT', true, 6, now(), 'quest-inmobiliaria-2026', 'dim-2'),
('q-7',  '7. Las respuestas del sistema resolvieron mis dudas de forma precisa.', 'LIKERT', true, 7, now(), 'quest-inmobiliaria-2026', 'dim-2'),
('q-8',  '8. Los datos sobre requisitos, precios y condiciones fueron presentados de manera ordenada.', 'LIKERT', true, 8, now(), 'quest-inmobiliaria-2026', 'dim-2'),
('q-9',  '9. El lenguaje utilizado en la atención fue apropiado y fácil de entender.', 'LIKERT', true, 9, now(), 'quest-inmobiliaria-2026', 'dim-2'),
('q-10', '10. Quedé satisfecho/a con la calidad de la información proporcionada.', 'LIKERT', true, 10, now(), 'quest-inmobiliaria-2026', 'dim-2'),
('q-11', '11. Recibí una respuesta a mi consulta de forma inmediata o en un tiempo muy breve.', 'LIKERT', true, 11, now(), 'quest-inmobiliaria-2026', 'dim-3'),
('q-12', '12. El sistema atendió mi solicitud sin demoras innecesarias.', 'LIKERT', true, 12, now(), 'quest-inmobiliaria-2026', 'dim-3'),
('q-13', '13. Percibí que el sistema gestionó mi consulta de manera eficiente.', 'LIKERT', true, 13, now(), 'quest-inmobiliaria-2026', 'dim-3'),
('q-14', '14. El tiempo total del proceso de atención fue razonable.', 'LIKERT', true, 14, now(), 'quest-inmobiliaria-2026', 'dim-3'),
('q-15', '15. Pude obtener una respuesta incluso fuera del horario laboral habitual.', 'LIKERT', true, 15, now(), 'quest-inmobiliaria-2026', 'dim-3'),
('q-16', '16. El trato recibido durante la atención fue cordial y respetuoso.', 'LIKERT', true, 16, now(), 'quest-inmobiliaria-2026', 'dim-4'),
('q-17', '17. El sistema mostró comprensión ante mis consultas y necesidades.', 'LIKERT', true, 17, now(), 'quest-inmobiliaria-2026', 'dim-4'),
('q-18', '18. La comunicación fue fluida y sin interrupciones durante la atención.', 'LIKERT', true, 18, now(), 'quest-inmobiliaria-2026', 'dim-4'),
('q-19', '19. Sentí que el sistema adaptó sus respuestas a mi situación particular.', 'LIKERT', true, 19, now(), 'quest-inmobiliaria-2026', 'dim-4'),
('q-20', '20. En general, quedé satisfecho/a con la calidad de la atención y comunicación recibida.', 'LIKERT', true, 20, now(), 'quest-inmobiliaria-2026', 'dim-4');

-- ============ 6. OPCIONES LIKERT (5 por pregunta = 100) ============
INSERT INTO "options" ("id", "label", "value", "order", "questionId")
SELECT 'opt-' || q."id" || '-' || o.pos,
       o.label, o.pos::text, o.pos, q."id"
FROM (VALUES
  (1, 'Totalmente en desacuerdo'),
  (2, 'En desacuerdo'),
  (3, 'Ni de acuerdo ni en desacuerdo'),
  (4, 'De acuerdo'),
  (5, 'Totalmente de acuerdo')
) AS o(pos, label)
CROSS JOIN "questions" q;

-- ============ 7. PARTICIPANTES (30) ============
INSERT INTO "participants" ("id", "name", "email", "documentNumber", "updatedAt", "organizationId", "createdById") VALUES
('part-01', 'Luis Alberto Quispe Ramos', 'luis.quispe@gmail.com', '45892103', now(), 'org-tesis-2026', 'user-admin-1'),
('part-02', 'María Elena Flores Chávez', 'm.flores@hotmail.com', '71029384', now(), 'org-tesis-2026', 'user-admin-1'),
('part-03', 'Carlos Eduardo Mendoza Cruz', 'cmendoza@outlook.com', '10928374', now(), 'org-tesis-2026', 'user-admin-1'),
('part-04', 'Ana Sofía Salazar Gutiérrez', 'ana.salazar@gmail.com', '48392019', now(), 'org-tesis-2026', 'user-admin-1'),
('part-05', 'Jorge Luis Huamán Torres', 'jorge.huaman@yahoo.es', '09281726', now(), 'org-tesis-2026', 'user-admin-1'),
('part-06', 'Rosa María Benítez Aliaga', 'rosamb@gmail.com', '43920192', now(), 'org-tesis-2026', 'user-admin-1'),
('part-07', 'Fernando José Gómez Castro', 'fgomez@gmail.com', '72819203', now(), 'org-tesis-2026', 'user-admin-1'),
('part-08', 'Patricia Roxana Castillo Vega', 'patty.castillo@hotmail.com', '10293847', now(), 'org-tesis-2026', 'user-admin-1'),
('part-09', 'Javier Alejandro Morales Díaz', 'jmorales@gmail.com', '46392018', now(), 'org-tesis-2026', 'user-admin-1'),
('part-10', 'Claudia Vanesa Paredes Ruiz', 'claudia.pr@outlook.com', '70291827', now(), 'org-tesis-2026', 'user-admin-1'),
('part-11', 'Diego Martín Romero Soria', 'dromero@gmail.com', '42910293', now(), 'org-tesis-2026', 'user-admin-1'),
('part-12', 'Valeria Nicole Aguilar Ramos', 'v.aguilar@gmail.com', '74829102', now(), 'org-tesis-2026', 'user-admin-1'),
('part-13', 'Gonzalo Andrés Silva Tello', 'gsilva@hotmail.com', '10293812', now(), 'org-tesis-2026', 'user-admin-1'),
('part-14', 'Andrea Carolina Vargas Medina', 'andreavargas@gmail.com', '47291039', now(), 'org-tesis-2026', 'user-admin-1'),
('part-15', 'Gabriel Antonio Del Carpio', 'gdelcarpio@gmail.com', '08291029', now(), 'org-tesis-2026', 'user-admin-1'),
('part-16', 'Lucía Beatriz Palacios Peña', 'lpalacios@outlook.com', '71920394', now(), 'org-tesis-2026', 'user-admin-1'),
('part-17', 'Raúl Francisco Navarro Toledo', 'rnavarro@yahoo.es', '10928301', now(), 'org-tesis-2026', 'user-admin-1'),
('part-18', 'Stefany Giselle Espinoza Yáñez', 'sespinoza@gmail.com', '45920193', now(), 'org-tesis-2026', 'user-admin-1'),
('part-19', 'Miguel Ángel Bermejo Ortiz', 'm.bermejo@hotmail.com', '72819039', now(), 'org-tesis-2026', 'user-admin-1'),
('part-20', 'Karla Melissa Farfán Luna', 'kfarfan@gmail.com', '49201928', now(), 'org-tesis-2026', 'user-admin-1'),
('part-21', 'Renzo Esteban Carrillo Campos', 'rcarrillo@gmail.com', '10293849', now(), 'org-tesis-2026', 'user-admin-1'),
('part-22', 'Fiorella Inés Tapia Guerrero', 'ftapia@outlook.com', '73920192', now(), 'org-tesis-2026', 'user-admin-1'),
('part-23', 'Marco Antonio Villegas Bravo', 'mvillegas@gmail.com', '09281920', now(), 'org-tesis-2026', 'user-admin-1'),
('part-24', 'Daniela Alejandra Rivas Ponce', 'drivas@hotmail.com', '46291029', now(), 'org-tesis-2026', 'user-admin-1'),
('part-25', 'Héctor Manuel Zavaleta Ríos', 'hzavaleta@gmail.com', '70291039', now(), 'org-tesis-2026', 'user-admin-1'),
('part-26', 'Mónica Cecilia Figueroa Neyra', 'mfigueroa@gmail.com', '10293820', now(), 'org-tesis-2026', 'user-admin-1'),
('part-27', 'Julio César Marín Bustamante', 'jmarin@yahoo.es', '48291029', now(), 'org-tesis-2026', 'user-admin-1'),
('part-28', 'Katia Sabrina Lozano Cárdenas', 'klozano@gmail.com', '71920192', now(), 'org-tesis-2026', 'user-admin-1'),
('part-29', 'Víctor Hugo Solís Quintana', 'vsolis@outlook.com', '09281029', now(), 'org-tesis-2026', 'user-admin-1'),
('part-30', 'Diana Elizabeth Santillán Alba', 'dsantillan@gmail.com', '45291029', now(), 'org-tesis-2026', 'user-admin-1');

-- ============ 8. APLICACIONES PRE-TEST Y POST-TEST ============
INSERT INTO "test_applications" ("id", "name", "type", "status", "startsAt", "endsAt", "updatedAt", "organizationId", "questionnaireId", "createdById") VALUES
('app-pretest-2026', 'Evaluación Inicial PRE-TEST (Atención Tradicional / Pre-IA 2026)', 'PRE_TEST', 'CLOSED', '2026-04-01T00:00:00Z', '2026-05-31T23:59:59Z', now(), 'org-tesis-2026', 'quest-inmobiliaria-2026', 'user-admin-1'),
('app-posttest-2026', 'Evaluación Final POST-TEST (Atención con Agente de IA 2026)', 'POST_TEST', 'ACTIVE', '2026-06-01T00:00:00Z', '2026-07-31T23:59:59Z', now(), 'org-tesis-2026', 'quest-inmobiliaria-2026', 'user-admin-1');

-- ============ 9. ASIGNAR LOS 30 PARTICIPANTES A AMBOS TEST ============
INSERT INTO "test_participants" ("id", "status", "updatedAt", "testApplicationId", "participantId")
SELECT 'tp-' || app."id" || '-' || p."id", 'PENDING', now(), app."id", p."id"
FROM "participants" p
CROSS JOIN "test_applications" app;

-- ============ 10. VERIFICACIÓN ============
SELECT 'organizations' AS tabla, count(*) FROM "organizations"
UNION ALL SELECT 'users', count(*) FROM "users"
UNION ALL SELECT 'questionnaires', count(*) FROM "questionnaires"
UNION ALL SELECT 'dimensions', count(*) FROM "dimensions"
UNION ALL SELECT 'questions', count(*) FROM "questions"
UNION ALL SELECT 'options', count(*) FROM "options"
UNION ALL SELECT 'participants', count(*) FROM "participants"
UNION ALL SELECT 'test_applications', count(*) FROM "test_applications"
UNION ALL SELECT 'test_participants', count(*) FROM "test_participants"
UNION ALL SELECT 'test_responses', count(*) FROM "test_responses";
