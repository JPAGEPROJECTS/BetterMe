-- Cálculo de rachas. Nunca se guardan: se derivan de habit_checks y relapses.
-- Las funciones *_at reciben "hoy" explícito para poder testearlas; la vista
-- habit_streaks usa el hoy local real de cada usuario.

-- Número de días programados en (2000-01-02, d] para el conjunto de días ISO p_days.
-- Convierte fechas en posiciones consecutivas dentro del calendario del hábito, de
-- modo que "días programados seguidos" equivale a "posiciones seguidas".
create or replace function public.scheduled_ordinal(d date, p_days smallint[])
returns integer
language sql
immutable
set search_path = ''
as $$
  -- 2000-01-03 fue lunes.
  select (floor((d - date '2000-01-03')::numeric / 7)::integer) * cardinality(p_days)
       + (select count(*)::integer from unnest(p_days) s where s <= extract(isodow from d));
$$;

-- Rachas de un hábito build a fecha p_today.
-- Hoy sin marcar no rompe la racha (se cuenta hasta el día programado anterior).
create or replace function public.build_streaks_at(p_habit_id uuid, p_today date)
returns table (current_streak integer, best_streak integer)
language plpgsql
stable
set search_path = ''
as $$
declare
  h public.habits%rowtype;
  v_days smallint[];
  v_today_ord integer;
  v_today_scheduled boolean;
  v_this_week date := date_trunc('week', p_today)::date;
begin
  select * into h from public.habits where id = p_habit_id and tipo = 'build';
  if not found then
    return;
  end if;

  if h.frecuencia in ('daily', 'weekdays') then
    v_days := case when h.frecuencia = 'daily'
                   then array[1, 2, 3, 4, 5, 6, 7]::smallint[]
                   else h.dias_semana end;
    v_today_ord := public.scheduled_ordinal(p_today, v_days);
    v_today_scheduled := extract(isodow from p_today)::smallint = any (v_days);

    return query
    with ords as (
      select public.scheduled_ordinal(c.fecha, v_days) as ord
      from public.habit_checks c
      where c.habit_id = p_habit_id
        and c.fecha <= p_today
        and extract(isodow from c.fecha)::smallint = any (v_days)
    ),
    islands as (
      select ord, ord - row_number() over (order by ord) as grp from ords
    ),
    runs as (
      select max(ord) as last_ord, count(*)::integer as len from islands group by grp
    )
    select
      coalesce((
        select r.len from runs r
        where r.last_ord = v_today_ord
           or (v_today_scheduled and r.last_ord = v_today_ord - 1)
        order by r.last_ord desc limit 1
      ), 0),
      coalesce((select max(r.len) from runs r), 0);

  else -- times_per_week: semanas ISO (lunes a domingo) con al menos X checks.
    return query
    with weeks as (
      select date_trunc('week', c.fecha)::date as wk, count(*)::integer as n
      from public.habit_checks c
      where c.habit_id = p_habit_id and c.fecha <= p_today
      group by 1
    ),
    done as (
      select wk, n, (wk - date '2000-01-03') / 7 as idx
      from weeks
      where wk < v_this_week and n >= h.veces_por_semana
    ),
    islands as (
      select idx, n, idx - row_number() over (order by idx) as grp from done
    ),
    runs as (
      select max(idx) as last_idx, sum(n)::integer as total from islands group by grp
    ),
    cur as (
      select
        coalesce((select n from weeks where wk = v_this_week), 0)
        + coalesce((select r.total from runs r
                    where r.last_idx = (v_this_week - date '2000-01-03') / 7 - 1), 0) as v
    )
    select cur.v, greatest(cur.v, coalesce((select max(r.total) from runs r), 0))
    from cur;
  end if;
end;
$$;

-- Rachas de un hábito quit a fecha p_today: días desde la última recaída (o start_date).
-- La mejor racha es el mayor hueco entre puntos consecutivos (inicio, recaídas, hoy).
create or replace function public.quit_streaks_at(p_habit_id uuid, p_today date)
returns table (current_streak integer, best_streak integer)
language plpgsql
stable
set search_path = ''
as $$
declare
  h public.habits%rowtype;
  v_tz text;
begin
  select * into h from public.habits where id = p_habit_id and tipo = 'quit';
  if not found then
    return;
  end if;

  select coalesce((select p.timezone from public.profiles p where p.id = h.user_id), 'UTC')
    into v_tz;

  return query
  with points as (
    select h.start_date as d
    union all
    select (r.ocurrido_en at time zone v_tz)::date
    from public.relapses r
    where r.habit_id = p_habit_id
  ),
  valid as (
    select d from points where d <= p_today
  ),
  gaps as (
    select lead(d, 1, p_today) over (order by d) - d as gap from valid
  )
  select
    coalesce(greatest(p_today - (select max(d) from valid), 0), 0),
    coalesce((select max(gap) from gaps), 0);
end;
$$;

create or replace function public.habit_streaks_at(p_habit_id uuid, p_today date)
returns table (current_streak integer, best_streak integer)
language sql
stable
set search_path = ''
as $$
  select * from public.build_streaks_at(p_habit_id, p_today)
  union all
  select * from public.quit_streaks_at(p_habit_id, p_today);
$$;

-- Vista que usa la app. security_invoker: respeta el RLS de quien consulta.
create view public.habit_streaks
with (security_invoker = true)
as
select
  h.id as habit_id,
  h.user_id,
  h.tipo,
  t.hoy,
  coalesce(s.current_streak, 0) as current_streak,
  coalesce(s.best_streak, 0) as best_streak,
  case when h.tipo = 'build' then exists (
    select 1 from public.habit_checks c where c.habit_id = h.id and c.fecha = t.hoy
  ) end as completado_hoy,
  case when h.tipo = 'quit' then (
    select max(r.ocurrido_en) from public.relapses r where r.habit_id = h.id
  ) end as ultima_recaida
from public.habits h
cross join lateral (select public.user_today(h.user_id) as hoy) t
left join lateral public.habit_streaks_at(h.id, t.hoy) s on true;

revoke all on public.habit_streaks from anon;
grant select on public.habit_streaks to authenticated;

-- Marca o desmarca un día de un hábito build. Devuelve true si queda marcado.
-- Se permite hasta 7 días atrás y nunca en el futuro (según el hoy local).
create or replace function public.toggle_check(p_habit_id uuid, p_fecha date default null)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_today date := public.user_today(auth.uid());
  v_fecha date := coalesce(p_fecha, v_today);
begin
  if v_fecha > v_today then
    raise exception 'No puedes marcar días futuros' using errcode = 'check_violation';
  end if;
  if v_fecha < v_today - 7 then
    raise exception 'Solo puedes marcar hasta 7 días atrás' using errcode = 'check_violation';
  end if;

  delete from public.habit_checks where habit_id = p_habit_id and fecha = v_fecha;
  if found then
    return false;
  end if;

  insert into public.habit_checks (habit_id, user_id, fecha)
  values (p_habit_id, auth.uid(), v_fecha);
  return true;
end;
$$;

revoke execute on function public.toggle_check(uuid, date) from public, anon;
grant execute on function public.toggle_check(uuid, date) to authenticated;
