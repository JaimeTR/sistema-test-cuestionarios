import fs from 'fs';
import path from 'path';

// ============ CONFIGURACIÓN ============
const DATE = '2026-08-10';
const APP_ID = 'app-posttest-2026';

const PARTICIPANTS = Array.from({ length: 30 }, (_, i) => `part-${String(i + 1).padStart(2, '0')}`);

// Horas de respuesta variadas: madrugada (01-05h), mañana, tarde y noche (hasta 23h)
const HOURS = [1, 2, 3, 4, 5, 8, 9, 9, 10, 11, 11, 12, 13, 14, 14, 15, 16, 16, 17, 17, 18, 19, 19, 20, 20, 21, 21, 22, 22, 23];

const PERU_IPS = [
  '190.235.42.108', '181.176.210.45', '200.121.55.19', '190.113.88.204', '181.65.102.77',
  '200.37.129.33', '190.236.14.92', '181.177.90.15', '190.235.108.64', '181.176.88.210',
  '200.121.140.55', '190.113.15.82', '181.65.210.103', '200.37.45.18', '190.236.88.42',
  '181.177.12.99', '190.235.190.14', '181.176.45.68', '200.121.200.81', '190.113.220.11',
  '181.65.15.22', '200.37.110.94', '190.236.205.37', '181.177.150.84', '190.235.80.12',
  '181.65.190.53', '200.121.95.48', '190.113.40.71', '181.65.88.130', '200.37.210.60'
];

const QUESTIONS = Array.from({ length: 20 }, (_, i) => `q-${i + 1}`);

function pad2(n: number) { return String(n).padStart(2, '0'); }

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Valor Likert ponderado: ~65% → 5, ~28% → 4, ~7% → 3 (muy positivo)
function getScore(rnd: () => number): number {
  const r = rnd();
  if (r < 0.65) return 5;
  if (r < 0.93) return 4;
  return 3;
}

function timeStr(h: number, m: number, s: number) {
  return `${DATE}T${pad2(h)}:${pad2(m)}:${pad2(s)}Z`;
}

function main() {
  const lines: string[] = [];
  lines.push('-- ============================================================');
  lines.push('--  DATOS POST-TEST: respuestas completadas el 10/08/2026');
  lines.push('--  Horas variadas (madrugada a 23h), IPs de Peru, puntajes 5 y 4');
  lines.push('-- ============================================================');
  lines.push('');

  const rand = mulberry32(20260810);

  PARTICIPANTS.forEach((partId, idx) => {
    const rnd = mulberry32(1000 + idx * 7919);
    const hour = HOURS[idx];
    const minute = Math.floor(rnd() * 56);
    const second = Math.floor(rnd() * 58);
    const ip = PERU_IPS[idx % PERU_IPS.length];

    const durationMin = 5 + Math.floor(rnd() * 11); // 5 a 15 minutos de duración
    const startMin = minute - durationMin < 0 ? 0 : minute - durationMin;
    const startSec = second;

    const completedAt = timeStr(hour, minute, second);
    const startedAt = timeStr(hour, startMin, startSec);
    const tpId = `tp-${APP_ID}-${partId}`;

    // 1. Marcar participante como completado
    lines.push(`-- ${partId}: ${hour > 0 && hour < 6 ? 'madrugada' : hour < 12 ? 'manana' : hour < 19 ? 'tarde' : 'noche'} ${pad2(hour)}:${pad2(minute)}`);
    lines.push(`UPDATE "test_participants" SET "status"='COMPLETED', "startedAt"='${startedAt}', "completedAt"='${completedAt}', "ipAddress"='${ip}' WHERE "id"='${tpId}';`);
    lines.push('');

    // 2. Respuestas (20 por participante)
    lines.push(`INSERT INTO "test_responses" ("id", "value", "answeredAt", "ipAddress", "testParticipantId", "questionId", "optionId") VALUES`);
    const rows: string[] = [];
    QUESTIONS.forEach((qId, qIdx) => {
      const value = getScore(rnd);
      const qSec = (second + qIdx * 13) % 60;
      const qMin = minute + Math.floor((second + qIdx * 13) / 60);
      const respAt = qMin < 60
        ? timeStr(hour, qMin, qSec)
        : timeStr(hour + 1, qMin - 60, qSec);
      rows.push(`('resp-post-${partId}-${qId}', ${value}, '${respAt}', '${ip}', '${tpId}', '${qId}', 'opt-${qId}-${value}')`);
    });
    lines.push(rows.join(',\n') + ';');
    lines.push('');
  });

  lines.push('-- ============ VERIFICACION ============');
  lines.push(`SELECT "status", count(*) FROM "test_participants" WHERE "testApplicationId"='${APP_ID}' GROUP BY "status";`);
  lines.push(`SELECT count(*) AS respuestas_post FROM "test_responses" WHERE "testParticipantId" LIKE 'tp-${APP_ID}-%';`);

  const outPath = path.join(process.cwd(), 'scripts', 'posttest-data.sql');
  fs.writeFileSync(outPath, lines.join('\n'), 'utf-8');
  console.log(`✅ SQL generado: ${outPath}`);
  console.log(`   ${PARTICIPANTS.length} participantes completados, ${PARTICIPANTS.length * QUESTIONS.length} respuestas`);
}

main();
