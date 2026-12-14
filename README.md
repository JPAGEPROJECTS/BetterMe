# BetterMe

Rachas de hábitos buenos y malos con recordatorios inteligentes. Next.js 16 + Supabase. Funciona como web y como PWA instalable, y hay un proyecto Android con Capacitor.

## Puesta en marcha local

Requisitos: Node 24 y Docker.

```bash
npm install
npm run db:start                  # Supabase local (API :55421, Studio :55423, Mailpit :55424)
cp .env.example .env.local        # NEXT_PUBLIC_SUPABASE_ANON_KEY = PUBLISHABLE_KEY de `npx supabase status`
cp supabase/functions/.env.example supabase/functions/.env
npx web-push generate-vapid-keys  # pública → .env.local y functions/.env; privada → solo functions/.env
bash scripts/setup-local-cron.sh  # pg_cron → Edge Function cada 15 min
npm run dev
```

Si cambias `supabase/functions/.env`, reinicia Supabase (`npm run db:stop && npm run db:start`).

## Tests

```bash
npm run db:test   # pgTAP: rachas, timezones, RLS, vista Hoy, motor de avisos, estadísticas
npm test          # Vitest: validación, heatmap, logros
npm run lint && npm run typecheck && npm run build
```

## Despliegue

### Supabase (producción)

1. Crea el proyecto y enlázalo: `npx supabase link --project-ref <ref>`.
2. Aplica las migraciones: `npx supabase db push`.
3. Despliega la función: `npx supabase functions deploy push-dispatch --no-verify-jwt`.
4. Sube sus secretos: `npx supabase secrets set --env-file supabase/functions/.env` (con valores de producción).
5. En el SQL Editor, guarda en Vault la URL de la función y el mismo `CRON_SECRET`:
   ```sql
   select vault.create_secret('https://<ref>.supabase.co/functions/v1/push-dispatch', 'push_dispatch_url');
   select vault.create_secret('<CRON_SECRET>', 'cron_secret');
   ```
6. En Auth → URL Configuration, añade `https://<tu-dominio>/auth/callback`. Activa Google en Auth → Providers.

### Vercel

Importa el repo y define estas variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`

### Android (Capacitor)

```bash
CAPACITOR_SERVER_URL=https://<tu-dominio> npm run cap:sync
npm run cap:open   # abre Android Studio
```

La app nativa carga la web desplegada, porque usa Server Actions y no puede exportarse como estática.

El contexto del proyecto está en [CLAUDE.md](CLAUDE.md) y el estado detallado en [SEGUIMIENTO.md](SEGUIMIENTO.md).
