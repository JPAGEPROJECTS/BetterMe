# BetterMe: rachas de hábitos con recordatorios inteligentes

@AGENTS.md

App multiusuario de rachas de hábitos buenos (`build`) y malos (`quit`). Funciona como web y como PWA instalable. Más adelante se empaquetará con Capacitor.

## Stack

- Next.js 16 (App Router, `src/`), TypeScript y Tailwind CSS 4. **Ojo:** en Next 16, `middleware` se llama `proxy` (`src/proxy.ts`). Consulta `node_modules/next/dist/docs/` antes de usar cualquier API de Next.
- Supabase: Auth (email + Google), Postgres 17, RLS, Edge Functions y pg_cron (fase 4).
- `@supabase/ssr` para la sesión con cookies, `zod` para validar y `vitest` para los tests de TS.
- Deploy en Vercel. Las migraciones se gestionan con la Supabase CLI en `supabase/migrations`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run db:start` / `db:stop` | Levanta o para Supabase local (necesita Docker) |
| `npm run db:reset` | Recrea la BD local desde las migraciones y `seed.sql` |
| `npm run db:test` | Tests pgTAP (`supabase/tests`) |
| `npm run db:types` | Regenera `src/types/database.ts` |
| `npm test` | Tests de Vitest |
| `npm run lint` / `npm run typecheck` | Lint y tipos |

Supabase local: API en `http://127.0.0.1:55421`, Studio en `:55423` y Mailpit (los emails de confirmación) en `:55424`.

## Conceptos y reglas de dominio

- **El día siempre es el de la timezone del usuario** (`profiles.timezone`), nunca UTC. En SQL se usa `public.user_today(uid)`.
- **Las rachas no se guardan.** Se calculan en SQL: `build_streaks()`, `quit_streaks()` y la vista `habit_streaks` (con `security_invoker`). La app solo lee la vista.
- **build:** un registro por día en `habit_checks(fecha date)`, que es la fecha local en el momento de marcar.
  - Hoy sin marcar no rompe la racha: se cuenta hasta ayer.
  - `daily`: días consecutivos con check.
  - `weekdays` (`dias_semana`, ISO 1 = lunes … 7 = domingo): solo cuentan los días programados. Los demás no suman ni rompen. Un check en un día no programado se guarda, pero no suma.
  - `times_per_week` (`veces_por_semana`): la semana va de lunes a domingo y se cumple con al menos X checks. La racha es el número de **días marcados** dentro de semanas cumplidas consecutivas, más los de la semana en curso, aunque aún no esté cumplida.
- **quit:** no tiene checks. Tiene `start_date` y `relapses(ocurrido_en timestamptz)`.
  - Racha actual = hoy − fecha local de la última recaída (o `start_date` si no hay ninguna). Una recaída hoy deja la racha en 0.
  - Mejor racha = mayor hueco entre puntos consecutivos (`start_date`, recaídas, hoy).
  - Las recaídas anteriores a `start_date` se rechazan.
- **Cambio de timezone:** `habit_checks.fecha` no cambia. Las recaídas se reinterpretan con la timezone actual. Está asumido y testeado.
- **Marcar días pasados:** se permite hasta 7 días atrás y nunca en el futuro. Lo valida `toggle_check()`.
- **Integridad:**
  - FK compuesta `(habit_id, user_id) → habits(id, user_id)`.
  - Unos triggers impiden checks en hábitos `quit` y recaídas en hábitos `build`.
- **Timezone al registrarse:**
  - Email: `signUp` envía la timezone del navegador en `options.data.timezone`, y el trigger `handle_new_user` la guarda.
  - Google: `TimezoneSync` (en el layout protegido) la fija si el perfil sigue en `UTC`.

## Convenciones

- El código va en inglés. Los textos de la UI y los commits, en español. Las columnas de BD siguen el modelo acordado (`nombre`, `tipo`, `fecha`…).
- **Todas las tablas llevan RLS.** Cada migración nueva debe activar RLS y crear sus políticas, y añadir sus tests en `supabase/tests`.
- **Mutaciones:**
  - Van en Server Actions (`src/actions/*`), validadas con zod (`src/lib/validation`).
  - Se ejecutan con el cliente de Supabase del usuario, nunca con la service role.
- Lógica de fechas o rachas: va en SQL, con su test pgTAP. No se duplica en TS.
- Secretos solo en `.env.local`. `.env.example` documenta las variables y `src/lib/env.ts` las valida.
- Commits pequeños, en español, con prefijo convencional (`feat`, `fix`, `chore`, `test`, `docs`…).

## Particularidades técnicas (aprendidas en la fase 1)

- **Cache Components está activo** (`next.config.ts`). Cualquier lectura de cookies, sesión, `params` o `searchParams` debe ir tras `<Suspense>`, o la build falla. Patrón: la página exportada es síncrona y envuelve un componente async interno (`<Suspense fallback={<PageSkeleton />}>`). El layout `(app)` es estático y solo `ProfileTimezone` lee la sesión.
- **La protección de rutas está en `src/proxy.ts`** (`updateSession`). Los datos los protege el RLS. No hace falta comprobar la sesión en cada página.
- **Formularios:** React 19 resetea `<form action>` tras cada envío, lo que borra lo escrito si hay un error. Usa `onSubmit={submitWithoutReset(action)}` (`src/lib/forms.ts`) junto con `action`.
- **Next 16 mantiene ocultas en el DOM las rutas visitadas.** En tests de navegador, filtra por elementos visibles.
- **Formularios de edición:** llevan `key` con sus datos. Al volver desde la caché del router se remontan con los valores nuevos.
- **Mutaciones:** revalidan todo el árbol (`revalidatePath("/", "layout")`), porque todas las páginas dependen de los mismos datos.
- **`src/types/database.ts` se genera** con `npm run db:types` tras cada migración. No lo edites a mano.
- **Puertos de Supabase local: 5542x.** Hay otro proyecto en esta máquina que usa los 5432x por defecto.

## Estado de las fases

- [x] **Fase 1** (2026-12-14): setup, Auth (email + Google, pendiente de credenciales), perfiles con timezone automática, CRUD de hábitos y rachas de ambos tipos, con tests.
- [x] **Fase 2** (2026-12-14): vista Hoy (`/today`), marcar con un toque, recaída con confirmación, detalle con heatmap de 6 meses, PWA (manifest, iconos, `public/sw.js` con modo offline), navegación inferior en móvil.
- [x] **Fase 3** (2026-12-14): Web Push con VAPID, `push_subscriptions`, `reminders` (uno por hábito, creado por trigger), recordatorios a hora fija, Edge Function `push-dispatch`.
- [x] **Fase 4** (2026-12-14): motor en SQL `due_notifications` / `claim_notifications` (reglas 1 a 5) + pg_cron cada 15 min → pg_net → `push-dispatch`.
- [x] **Fase 5** (2026-12-14): Progreso (`/stats`: `habit_stats`, `checks_by_weekday`), logros (`src/lib/achievements.ts`), modo oscuro y proyecto Android con Capacitor.

El detalle de lo hecho y las decisiones tomadas está en [SEGUIMIENTO.md](SEGUIMIENTO.md).

## Notificaciones (cómo funciona)

- `public.due_notifications(p_now)` decide qué avisos tocan en el tramo de 15 min. Tiene en cuenta las horas de silencio, el tope `max_notifs_dia` y el deduplicado por (hábito, tipo, día local).
- `public.claim_notifications(p_now)` los inserta en `notification_log`; el `unique` evita duplicados aunque dos ejecuciones se solapen.
- `supabase/functions/push-dispatch`:
  - Con la cabecera `x-cron-secret`, envía lo que se ha reclamado.
  - Con el token del usuario, envía una notificación de prueba.
  - Borra las suscripciones que devuelven 404 o 410.
- pg_cron llama a `invoke_push_dispatch()`, que lee `push_dispatch_url` y `cron_secret` de Vault. En local se configuran con `bash scripts/setup-local-cron.sh`, después de cada `db reset`.
- **Secretos:**
  - La clave VAPID privada solo vive en los secretos de la función (`supabase/functions/.env` en local).
  - La pública va en `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.
- **Para probar push:** Chrome no permite push en incógnito ni en el Chromium de Playwright. Usa Chrome real con un perfil persistente.

### Pendientes y notas

- Fase 1, verificado: 60 tests pgTAP, 10 de Vitest, lint, typecheck, build y un recorrido completo en navegador (registro → hábitos → checks → recaída → borrar → login → aviso de timezone).
- **Capacitor:** el push nativo no está hecho. En la WebView de Android no hay Web Push; haría falta `@capacitor/push-notifications` + FCM y guardar el token como otro tipo de suscripción.
- **Iconos nativos:** los de Android son los de Capacitor por defecto. Se pueden generar con `@capacitor/assets` a partir de `public/icons/icon.svg`.
- No hay `seed.sql`. En local te registras desde `/signup`; la confirmación de email está desactivada en `config.jsonc`.

- Google OAuth: crear las credenciales en Google Cloud, rellenar `SUPABASE_AUTH_EXTERNAL_GOOGLE_*` y poner `enabled: true` en `supabase/config.jsonc` (y en el dashboard del proyecto remoto).
- Todavía no hay un proyecto remoto de Supabase enlazado. Cuando lo haya: `npx supabase link` y `npx supabase db push`.
