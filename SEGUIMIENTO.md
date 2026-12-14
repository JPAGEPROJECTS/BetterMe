# Seguimiento del trabajo

Registro vivo de lo hecho y lo pendiente, para poder retomar en cualquier momento.
El contexto estable del proyecto está en [CLAUDE.md](CLAUDE.md); aquí va el estado del día a día.

_Última actualización: 2026-12-14 (despliegue en curso)_

## Cómo retomar

1. Docker en marcha → `npm run db:start` (Supabase local, puertos 5542x).
2. `bash scripts/setup-local-cron.sh` (secretos de Vault para pg_cron; solo hace falta tras un `db reset`).
3. `npm run dev` → http://localhost:3000.
4. Verificar: `npm run db:test`, `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.
5. `git log --oneline` para ver el último paso hecho y seguir con la lista de abajo.

## Fase 1: setup, Auth, perfiles, CRUD y rachas ✅

- [x] Proyecto Next.js 16 + Tailwind 4 + Supabase CLI
- [x] Migraciones `profiles`, `habits`, `habit_checks`, `relapses` con RLS
- [x] Funciones de rachas (`build_streaks_at`, `quit_streaks_at`) y vista `habit_streaks`
- [x] Auth email + botón de Google, callback, proxy de sesión
- [x] Timezone automática (alta por email y `TimezoneSync` para Google)
- [x] CRUD de hábitos, marcar días y registrar recaídas
- [x] Tests pgTAP (rachas, timezones, RLS) + Vitest (validación) + prueba en navegador

## Fase 2: interfaz y PWA ✅

- [x] Columnas de "hoy" en `habit_streaks` (`programado_hoy`, `pendiente_hoy`, `checks_semana`) con tests
- [x] Vista **Hoy**: progreso del día, marcar con un toque, recaída con confirmación
- [x] Navegación inferior en móvil y superior en escritorio
- [x] Detalle: racha actual y mejor, última semana editable, **heatmap de 6 meses**, borrar recaídas
- [x] Vista `relapses_local` (fecha local de cada recaída)
- [x] PWA: `manifest.ts`, iconos (192, 512, maskable, apple), `sw.js` con página offline
- [x] Cabeceras de seguridad
- [x] Prueba en navegador: Hoy, heatmap, manifest, service worker y modo offline

## Fase 3: Web Push y hora fija ✅

- [x] Migración `push_subscriptions`, `reminders` (uno por hábito, creado por trigger) y `notification_log`, con RLS
- [x] RPC `save_push_subscription` (reasigna el endpoint si cambia de cuenta)
- [x] Edge Function `push-dispatch` (modo cron con `x-cron-secret` y modo prueba con el token del usuario; borra las suscripciones 404/410)
- [x] pg_cron cada 15 min → `invoke_push_dispatch()` → pg_net → función (verificado en local)
- [x] Claves VAPID en `.env.local` y `supabase/functions/.env` (git las ignora)
- [x] Ajustes: activar o desactivar push, enviar prueba, horas de silencio, máximo diario
- [x] Formulario de hábito: hora fija + casilla de recordatorios inteligentes
- [x] Fallo corregido: las mutaciones revalidan todo el árbol (la edición mostraba datos antiguos)
- [x] Prueba con Chrome real: suscripción, envío de prueba (aceptado por el servicio push de Google) y desactivar
- [x] Commits de la fase 3
- Nota: Chrome no admite push en incógnito ni en el Chromium de Playwright (sin claves de Google); para pruebas automáticas, usa Chrome del sistema con un perfil persistente.

## Fase 4: recordatorios inteligentes ✅

- [x] Motor en SQL: `due_notifications(p_now)` y `claim_notifications(p_now)` con las reglas 1 a 5 y la hora fija
- [x] 31 tests pgTAP del motor (cada regla, silencio, tope diario, deduplicado, zonas horarias)
- [x] Prueba de extremo a extremo: cron → `claim_notifications` → push real (`sent: 1`) y la segunda ejecución no repite
- [x] Commit

## Fase 5: estadísticas, logros, modo oscuro y Capacitor ✅

- [x] Modo oscuro (tokens CSS que invierten `slate`, script sin parpadeo, selector en Ajustes)
- [x] SQL `habit_completion_at`, `habit_stats` y `checks_by_weekday`, con 10 tests pgTAP
- [x] Página **Progreso** (`/stats`): cumplimiento a 30 días, mejor racha, marcas, días sin recaer, gráfico por día de la semana
- [x] 11 logros (`src/lib/achievements.ts`) con tests de Vitest
- [x] Capacitor: `capacitor.config.ts` (carga la URL desplegada), proyecto `android/`, scripts `cap:sync` y `cap:open`

## Despliegue 🟡 (en curso)

- [x] Código en GitHub: https://github.com/JPAGEPROJECTS/BetterMe (rama `main`), sin secretos versionados
- [x] Proyecto Supabase en la nube creado por el usuario: ref `yjhnaxnglurcairnqtir`
- [x] Secretos de producción generados, distintos de los locales y fuera de git:
  - `supabase/functions/.env.production`: claves VAPID y `CRON_SECRET` de producción
  - `.env.production.local`: URL, publishable key y clave VAPID pública, para Vercel
- [ ] **Esperando al usuario:** `npx supabase login` + `npx supabase link --project-ref yjhnaxnglurcairnqtir` en su propia terminal. La CLI aquí no tiene TTY y la sesión actual es de otra cuenta (org JPAGEPROJECTS).
- [ ] `npx supabase db push`: las 9 migraciones
- [ ] `npx supabase functions deploy push-dispatch --no-verify-jwt`
- [ ] `npx supabase secrets set --env-file supabase/functions/.env.production`
- [ ] Vault en producción: `push_dispatch_url` = `https://yjhnaxnglurcairnqtir.supabase.co/functions/v1/push-dispatch` y `cron_secret`
- [ ] Verificar en la nube: el cron llama a la función, RLS y registro
- [ ] Vercel: `npx vercel login` (el usuario, en su terminal), variables de `.env.production.local` y `NEXT_PUBLIC_SITE_URL`
- [ ] Supabase Auth: Site URL y redirect `https://<dominio>/auth/callback`
- [ ] **El usuario debe rotar la secret key de Supabase**: se pegó en el chat el 2026-12-14. La app no la usa.
- [ ] Email de contacto para `VAPID_SUBJECT` (de momento `admin@betterme.local`)

## Pendientes conocidos

- [ ] Recorrido en navegador de `/stats` y del modo oscuro. El servidor de pruebas se cerró por falta de memoria del sistema; sí pasan build, tipos, lint y tests.
- [ ] Credenciales de Google OAuth (botón listo, proveedor desactivado en `config.jsonc`)
- [ ] Push nativo en Android (`@capacitor/push-notifications` + FCM); la WebView no admite Web Push
- [ ] Iconos y splash nativos con `@capacitor/assets`

## Decisiones tomadas sin preguntar

- "X veces por semana": la racha cuenta los días marcados; la semana va de lunes a domingo.
- Se pueden marcar hasta 7 días atrás.
- Supabase solo en local hasta que haya un proyecto remoto.
- La regla 2 (racha en riesgo) se evalúa a las 22:00 locales. En hábitos X/semana solo avisa si hoy es imprescindible para cumplir la semana.
- La regla 4 usa franjas de 2 h con al menos 3 recaídas y al menos el 50 % del total de los últimos 90 días; avisa 1 h antes.
- Prioridad cuando se llega al tope diario: racha en riesgo > horas de riesgo > hora fija > adaptativo > hito.
- Las horas de silencio se aplican a todos los avisos, también a los de hora fija.
- Los hitos se envían siempre; las reglas 1, 2 y 4 solo si el hábito tiene activados los recordatorios inteligentes (vienen activados por defecto).
