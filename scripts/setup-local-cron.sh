#!/usr/bin/env bash
# Configura en el Supabase LOCAL los secretos de Vault que usa pg_cron para llamar a
# la Edge Function push-dispatch cada 15 minutos. Lee CRON_SECRET de supabase/functions/.env.
# En producción, ejecuta el SQL equivalente en el SQL Editor (ver README).
set -euo pipefail
cd "$(dirname "$0")/.."

SECRET=$(grep -E '^CRON_SECRET=' supabase/functions/.env | cut -d= -f2-)
if [ -z "$SECRET" ]; then echo "Falta CRON_SECRET en supabase/functions/.env" >&2; exit 1; fi

PROJECT=$(grep -m1 '"project_id"' supabase/config.jsonc | sed -E 's/.*"project_id": *"([^"]+)".*/\1/')
DB="supabase_db_${PROJECT}"
URL="http://supabase_kong_${PROJECT}:8000/functions/v1/push-dispatch"

docker exec -i "$DB" psql -v ON_ERROR_STOP=1 -U postgres -d postgres -v url="$URL" -v secret="$SECRET" <<'SQL'
select vault.create_secret(:'url', 'push_dispatch_url')
  where not exists (select 1 from vault.secrets where name = 'push_dispatch_url');
select vault.update_secret(id, :'url') from vault.secrets where name = 'push_dispatch_url';
select vault.create_secret(:'secret', 'cron_secret')
  where not exists (select 1 from vault.secrets where name = 'cron_secret');
select vault.update_secret(id, :'secret') from vault.secrets where name = 'cron_secret';
SQL
echo "pg_cron configurado: push-dispatch cada 15 minutos → $URL"
