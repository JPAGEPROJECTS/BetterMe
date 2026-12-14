-- Fase 5: estadísticas por hábito y por día de la semana.
-- Todo se calcula con el "hoy" local del usuario y respeta RLS (security invoker).

-- Cumplimiento de un hábito build en los últimos p_days días (incluido hoy), desde start_date.
--   daily / weekdays: días programados del rango y cuántos se marcaron.
--   times_per_week: objetivo = veces × semanas ISO del rango; se cuentan como máximo
--   `veces` checks por semana. La semana en curso solo entra si ya está cumplida
--   (para no penalizar una semana que aún no ha terminado).
create or replace function public.habit_completion_at(p_habit_id uuid, p_today date, p_days integer default 30)
returns table (programados integer, hechos integer)
language plpgsql
stable
set search_path = ''
as $$
declare
  h public.habits%rowtype;
  v_from date;
  v_week date := date_trunc('week', p_today)::date;
begin
  select * into h from public.habits where id = p_habit_id and tipo = 'build';
  if not found then
    return;
  end if;
  v_from := greatest(p_today - (p_days - 1), h.start_date);
  if v_from > p_today then
    return query select 0, 0;
    return;
  end if;

  if h.frecuencia in ('daily', 'weekdays') then
    return query
    with dias as (
      select d::date as d
      from generate_series(v_from, p_today, interval '1 day') d
      where h.frecuencia = 'daily' or extract(isodow from d)::smallint = any (h.dias_semana)
    )
    select
      (select count(*)::integer from dias),
      (select count(*)::integer from dias join public.habit_checks c on c.habit_id = p_habit_id and c.fecha = dias.d);
  else
    return query
    with semanas as (
      select w::date as wk
      from generate_series(date_trunc('week', v_from), v_week, interval '7 days') w
    ),
    cuenta as (
      select s.wk,
        least(
          (select count(*) from public.habit_checks c
           where c.habit_id = p_habit_id and c.fecha between greatest(s.wk, v_from) and least(s.wk + 6, p_today)),
          h.veces_por_semana
        )::integer as n
      from semanas s
    )
    select
      coalesce(sum(h.veces_por_semana) filter (where wk < v_week or n >= h.veces_por_semana), 0)::integer,
      coalesce(sum(n) filter (where wk < v_week or n >= h.veces_por_semana), 0)::integer
    from cuenta;
  end if;
end;
$$;

-- Estadísticas de los hábitos del usuario autenticado.
create or replace function public.habit_stats(p_days integer default 30)
returns table (
  habit_id uuid,
  tipo public.habit_type,
  programados integer,
  hechos integer,
  total_checks integer,
  recaidas_total integer,
  recaidas_periodo integer,
  current_streak integer,
  best_streak integer
)
language sql
stable
set search_path = ''
as $$
  select
    h.id,
    h.tipo,
    coalesce(c.programados, 0),
    coalesce(c.hechos, 0),
    (select count(*)::integer from public.habit_checks k where k.habit_id = h.id),
    (select count(*)::integer from public.relapses r where r.habit_id = h.id),
    (select count(*)::integer from public.relapses r
     where r.habit_id = h.id and public.user_date(r.ocurrido_en, h.user_id) > t.hoy - p_days),
    coalesce(s.current_streak, 0),
    coalesce(s.best_streak, 0)
  from public.habits h
  cross join lateral (select public.user_today(h.user_id) as hoy) t
  left join lateral public.habit_completion_at(h.id, t.hoy, p_days) c on true
  left join lateral public.habit_streaks_at(h.id, t.hoy) s on true
  where h.user_id = auth.uid();
$$;

-- Checks por día de la semana (1 = lunes) en los últimos p_days días.
create or replace function public.checks_by_weekday(p_days integer default 90)
returns table (dia smallint, total integer)
language sql
stable
set search_path = ''
as $$
  select g.d::smallint, count(c.id)::integer
  from generate_series(1, 7) g(d)
  left join public.habit_checks c
    on c.user_id = auth.uid()
   and extract(isodow from c.fecha) = g.d
   and c.fecha > public.user_today(auth.uid()) - p_days
  group by g.d
  order by g.d;
$$;

revoke execute on function public.habit_stats(integer) from public, anon;
revoke execute on function public.checks_by_weekday(integer) from public, anon;
grant execute on function public.habit_stats(integer) to authenticated;
grant execute on function public.checks_by_weekday(integer) to authenticated;
