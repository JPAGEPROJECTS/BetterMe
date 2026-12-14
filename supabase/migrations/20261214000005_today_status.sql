-- Fase 2: estado de "hoy" de cada hábito para la vista Hoy.
-- Se añaden columnas al final de habit_streaks (create or replace lo permite).

create or replace view public.habit_streaks
with (security_invoker = true)
as
select
  h.id as habit_id,
  h.user_id,
  h.tipo,
  t.hoy,
  coalesce(s.current_streak, 0) as current_streak,
  coalesce(s.best_streak, 0) as best_streak,
  case when h.tipo = 'build' then w.hecho_hoy end as completado_hoy,
  case when h.tipo = 'quit' then (
    select max(r.ocurrido_en) from public.relapses r where r.habit_id = h.id
  ) end as ultima_recaida,
  -- Checks en la semana ISO actual (lunes a domingo).
  case when h.tipo = 'build' then w.checks_semana end as checks_semana,
  -- ¿Toca hoy? Para X/semana: mientras no se haya cumplido el objetivo semanal (o ya se marcó hoy).
  case
    when h.tipo = 'quit' then true
    when h.frecuencia = 'daily' then true
    when h.frecuencia = 'weekdays' then extract(isodow from t.hoy)::smallint = any (h.dias_semana)
    else w.hecho_hoy or w.checks_semana < h.veces_por_semana
  end as programado_hoy,
  -- ¿Está pendiente de marcar hoy? (solo build)
  case
    when h.tipo = 'quit' then false
    when w.hecho_hoy then false
    when h.frecuencia = 'daily' then true
    when h.frecuencia = 'weekdays' then extract(isodow from t.hoy)::smallint = any (h.dias_semana)
    else w.checks_semana < h.veces_por_semana
  end as pendiente_hoy
from public.habits h
cross join lateral (select public.user_today(h.user_id) as hoy) t
cross join lateral (
  select
    coalesce(bool_or(c.fecha = t.hoy), false) as hecho_hoy,
    count(*)::integer as checks_semana
  from public.habit_checks c
  where c.habit_id = h.id
    and c.fecha between date_trunc('week', t.hoy)::date and t.hoy
) w
left join lateral public.habit_streaks_at(h.id, t.hoy) s on true;
