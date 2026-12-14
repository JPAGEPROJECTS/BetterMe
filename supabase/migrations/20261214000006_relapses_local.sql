-- Recaídas con su fecha y hora local (zona del usuario), para el heatmap y estadísticas.
create view public.relapses_local
with (security_invoker = true)
as
select
  r.id,
  r.habit_id,
  r.user_id,
  r.ocurrido_en,
  r.nota,
  public.user_date(r.ocurrido_en, r.user_id) as fecha_local
from public.relapses r;

revoke all on public.relapses_local from anon;
grant select on public.relapses_local to authenticated;
