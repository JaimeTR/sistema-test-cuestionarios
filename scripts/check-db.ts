import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || url.includes('TU_CONTRASENA') || url.includes('TU_PROJECT_REF')) {
    console.error('❌ DATABASE_URL no configurada correctamente en .env');
    console.error('   Debes pegarla desde Supabase: Project Settings → Database → Connection string');
    process.exit(1);
  }

  console.log('🔌 Probando conexión a Supabase...');

  try {
    const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

    // Query de prueba
    const result = await prisma.$queryRaw`SELECT 1 as ok, version() as version`;
    console.log('✅ Conexión exitosa a la base de datos');
    console.log('   PostgreSQL:', (result as any[])[0]?.version?.split(' on ')[0]);

    // Verificar tablas existentes
    const tables = await prisma.$queryRaw`SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name`;
    const tableNames = (tables as any[]).map(t => t.table_name);

    if (tableNames.includes('organizations')) {
      console.log('✅ Tablas creadas (las encontré en la base de datos)');
    } else {
      console.warn('⚠️  La base de datos está vacía. Ejecuta:');
      console.warn('   Opción A: npm run db:setup');
      console.warn('   Opción B: pega scripts/supabase-setup.sql en el SQL Editor de Supabase y luego npm run db:seed');
    }

    await prisma.$disconnect();
  } catch (err: any) {
    console.error('❌ No se pudo conectar a Supabase:');
    console.error('   ', err.message);
    console.error('');
    console.error('   Verifica:');
    console.error('   1. La contraseña en DATABASE_URL es correcta (usa %40 si tiene @)');
    console.error('   2. El proyecto Supabase está activo (pausado = sin conexión)');
    console.error('   3. El host db.<REF>.supabase.co existe (revisa el ref en Project Settings)');
    console.error('   4. Si tu red bloquea el puerto 5432, usa el puerto 6543 con ?pgbouncer=true');
    process.exit(1);
  }
}

main();
