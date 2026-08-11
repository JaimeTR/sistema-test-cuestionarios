# Sistema de Test y Cuestionarios (Pre-Test / Post-Test)

Sistema web completo para la recolección de datos de investigación con cuestionarios **pre-test** y **post-test**, diseñado para tesis académicas. El sistema está compuesto por varios módulos:

| Módulo | Descripción |
|---|---|
| **Cuestionarios** | Creación y edición de instrumentos con dimensiones y preguntas (escala Likert, opción múltiple, texto, número). |
| **Participantes** | Registro y gestión de la muestra de estudio. |
| **Aplicaciones** | Gestión de aplicaciones Pre-Test y Post-Test, asignación de participantes y estados. |
| **Recolección por link** | Vista pública donde los participantes responden sus test con su número de documento. |
| **Resultados** | Estadísticas por pregunta y dimensión, promedios y distribuciones. |
| **Comparativas** | Análisis Pre vs Post: diferencias por dimensión, pregunta y participante. |
| **Exportación** | Descarga de la matriz de datos a CSV para SPSS/Excel. |
| **Usuarios y roles** | Autenticación con login, registro y roles (ADMIN / RESEARCHER). |

---

## Tecnologías

- **Frontend**: React 19 + Vite + TailwindCSS
- **Backend**: Express + Prisma ORM
- **Base de datos**: PostgreSQL (Supabase)
- **Autenticación**: JWT + bcrypt
- **Multi-tenant**: cada organización/investigador ve solo sus datos

---

## Configuración (Supabase)

### 1. Crear el proyecto en Supabase

1. Ve a [supabase.com](https://supabase.com) → **New project** (plan gratuito es suficiente).
2. Anota el **Database Password** que configures.
3. En **Project Settings → Database → Connection string**, copia la URI directa.

### 2. Configurar el archivo `.env`

Copia `.env.example` a `.env` y pega tu cadena de conexión:

```env
DATABASE_URL="postgresql://postgres:TU_CONTRASENA@db.TU_PROJECT_REF.supabase.co:5432/postgres?sslmode=require"
JWT_SECRET="genera-una-cadena-larga-y-aleatoria"
ADMIN_EMAIL="tu@correo.com"
ADMIN_PASSWORD="TuContraseñaSegura"
```

### 3. Opción A — Automática (recomendada)

```bash
npm install
npm run db:setup      # crea las tablas (prisma db push) + datos iniciales (seed)
npm run dev
```

### 4. Opción B — Manual con el SQL Editor de Supabase

1. Abre `scripts/supabase-full-setup.sql` y pega **todo el contenido** en **SQL Editor → New query → RUN**.
2. Crea las tablas + datos demo + usuario admin en un solo paso.
3. Verifica la conexión: `npm run db:check`
4. Ejecuta: `npm run dev`

---

## Credenciales iniciales

El script y el seed crean el usuario administrador definido en `.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`).

---

## Scripts útiles

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor + frontend en desarrollo (http://localhost:3000) |
| `npm run db:setup` | Crear tablas + seed inicial |
| `npm run db:migrate` | Crear una migración Prisma |
| `npm run db:deploy` | Aplicar migraciones en producción |
| `npm run db:seed` | Insertar datos demo + usuario admin |
| `npm run db:check` | Verificar conexión con Supabase |
| `npm run db:studio` | GUI para explorar la base de datos |
| `npm run build` | Build de producción |
| `npm start` | Servidor de producción |

---

## Estructura

```
prisma/
  schema.prisma          # Modelos de datos (multi-tenant)
  seed.ts                # Datos demo + usuario admin
scripts/
  supabase-full-setup.sql# SQL completo para el SQL Editor de Supabase
server/
  prisma.ts              # Cliente Prisma singleton
  auth.ts                # JWT, bcrypt, middleware de roles
  seed-org.ts            # Seed por organización
  routes/auth.ts         # /api/auth/* (register, login, me)
  utils.ts
server.ts                # API completa (cuestionarios, participantes, aplicaciones, resultados)
src/
  App.tsx                # Login + panel + vista participante
  lib/api.ts             # Cliente API con token
  lib/auth.ts            # Almacenamiento del token/usuario
  components/            # Componentes de la interfaz
```
