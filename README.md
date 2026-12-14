# BetterMe

Rachas de hábitos buenos y malos con recordatorios inteligentes. Next.js 16 + Supabase.

## Puesta en marcha local

Requisitos: Node 24 y Docker.

```bash
npm install
npm run db:start          # Supabase local (API :55421, Studio :55423, Mailpit :55424)
cp .env.example .env.local
# Pon en NEXT_PUBLIC_SUPABASE_ANON_KEY la PUBLISHABLE_KEY que muestra `npx supabase status`
npm run dev
```

## Tests

```bash
npm run db:test   # pgTAP: rachas, timezones y RLS
npm test          # Vitest: validación
```

El contexto del proyecto, las convenciones y el estado de las fases están en [CLAUDE.md](CLAUDE.md).
