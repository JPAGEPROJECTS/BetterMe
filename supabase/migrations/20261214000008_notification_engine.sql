-- Fases 3 y 4: motor de recordatorios.
-- due_notifications(p_now) decide QUÉ avisos tocan en este tramo de 15 minutos;
-- claim_notifications(p_now) los registra en notification_log de forma atómica
-- (el unique del log impide duplicados) y devuelve los que hay que enviar.
-- La Edge Function push-dispatch solo envía lo que devuelve claim_notifications.
--
-- Reglas:
--   fixed       hora fija del recordatorio (build: si está pendiente; quit: ánimo diario)
--   adaptive    (1) 30 min antes de la hora mediana a la que el usuario suele marcar
--   streak_risk (2) racha >= 5, pendiente y crítico, a las 22:00 locales (~2 h antes del fin del día)
--   milestone   (3) racha en 1, 3, 7, 14, 30, 60, 100 o 365 días (build: al marcar; quit: ese día)
--   quit_risk   (4) 1 h antes de la franja de 2 h en la que se concentran las recaídas
--   antispam    (5) horas de silencio, max_notifs_dia y un aviso por tipo, hábito y día

-- ¿Está t dentro de [p_start, p_start + p_minutes)? Contempla el paso por medianoche.
create or replace function public.time_in_window(t time, p_start time, p_minutes integer default 15)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_start + make_interval(mins => p_minutes) > p_start
      then t >= p_start and t < p_start + make_interval(mins => p_minutes)
    else t >= p_start or t < p_start + make_interval(mins => p_minutes)
  end;
$$;

-- ¿Es t hora de silencio? Si inicio = fin no hay silencio. Admite tramos que cruzan medianoche.
create or replace function public.in_quiet_hours(t time, p_start time, p_end time)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_start = p_end then false
    when p_start < p_end then t >= p_start and t < p_end
    else t >= p_start or t < p_end
  end;
$$;

create or replace function public.due_notifications(p_now timestamptz default now())
returns table (
  user_id uuid,
  habit_id uuid,
  tipo text,
  title text,
  body text,
  url text,
  fecha_local date,
  prioridad integer
)
language sql
stable
set search_path = ''
as $$
  with u as (
    select
      p.id as user_id,
      p.timezone,
      p.max_notifs_dia,
      (p_now at time zone p.timezone)::date as hoy,
      (p_now at time zone p.timezone)::time as ahora,
      public.in_quiet_hours((p_now at time zone p.timezone)::time, p.quiet_start, p.quiet_end) as silencio
    from public.profiles p
    where exists (select 1 from public.push_subscriptions s where s.user_id = p.id)
  ),
  hab as (
    select
      h.id, h.user_id, h.nombre, h.icono, h.tipo, h.frecuencia, h.dias_semana, h.veces_por_semana,
      u.timezone, u.hoy, u.ahora,
      r.hora_fija,
      coalesce(r.inteligente, false) as inteligente,
      st.current_streak,
      w.hecho_hoy,
      w.checks_semana
    from public.habits h
    join u on u.user_id = h.user_id and not u.silencio
    left join public.reminders r on r.habit_id = h.id
    cross join lateral public.habit_streaks_at(h.id, u.hoy) st
    cross join lateral (
      select
        coalesce(bool_or(c.fecha = u.hoy), false) as hecho_hoy,
        count(*)::integer as checks_semana
      from public.habit_checks c
      where c.habit_id = h.id
        and c.fecha between date_trunc('week', u.hoy)::date and u.hoy
    ) w
    where not h.archivado and h.start_date <= u.hoy
  ),
  hab2 as (
    select
      hab.*,
      -- Pendiente hoy (solo build).
      hab.tipo = 'build' and not hab.hecho_hoy and case hab.frecuencia
        when 'daily' then true
        when 'weekdays' then extract(isodow from hab.hoy)::smallint = any (hab.dias_semana)
        else hab.checks_semana < hab.veces_por_semana
      end as pendiente,
      -- Crítico: si hoy no se marca, la racha se rompe.
      hab.tipo = 'build' and not hab.hecho_hoy and case hab.frecuencia
        when 'daily' then true
        when 'weekdays' then extract(isodow from hab.hoy)::smallint = any (hab.dias_semana)
        else hab.veces_por_semana - hab.checks_semana >= 8 - extract(isodow from hab.hoy)::integer
      end as critico
    from hab
  ),
  candidatos as (
    -- Hora fija.
    select h.user_id, h.id as habit_id, 'fixed'::text as tipo, 3 as prioridad,
      format('%s %s', h.icono, h.nombre) as title,
      case when h.tipo = 'build'
        then 'Es tu momento. ¡A por ello!'
        else format('Llevas %s %s. Sigue así 💪', h.current_streak, case when h.current_streak = 1 then 'día' else 'días' end)
      end as body,
      '/today'::text as url, h.hoy
    from hab2 h
    where h.hora_fija is not null
      and public.time_in_window(h.ahora, h.hora_fija)
      and (h.tipo = 'quit' or h.pendiente)

    union all
    -- (1) Adaptativo: 30 min antes de la hora mediana de marcado (mínimo 5 muestras).
    select h.user_id, h.id, 'adaptive', 4,
      format('%s %s', h.icono, h.nombre),
      format('Sueles hacerlo sobre las %s. ¿Hoy también?', to_char(m.mediana, 'HH24:MI')),
      '/today', h.hoy
    from hab2 h
    cross join lateral (
      select
        time '00:00' + make_interval(secs => percentile_cont(0.5) within group (order by x.segundos)) as mediana,
        count(*) as n
      from (
        select extract(epoch from (c.created_at at time zone h.timezone)::time) as segundos
        from public.habit_checks c
        where c.habit_id = h.id
          and (c.created_at at time zone h.timezone)::date = c.fecha  -- marcado el mismo día
        order by c.fecha desc
        limit 30
      ) x
    ) m
    where h.inteligente and h.pendiente and h.hora_fija is null
      and m.n >= 5
      and public.time_in_window(h.ahora, (m.mediana - interval '30 minutes')::time)

    union all
    -- (2) Racha en riesgo.
    select h.user_id, h.id, 'streak_risk', 1,
      format('🔥 Tu racha de %s días está en riesgo', h.current_streak),
      format('Marca %s %s antes de medianoche.', h.icono, h.nombre),
      '/today', h.hoy
    from hab2 h
    where h.inteligente and h.critico and h.current_streak >= 5
      and public.time_in_window(h.ahora, time '22:00')

    union all
    -- (3) Hitos.
    select h.user_id, h.id, 'milestone', 5,
      case when h.current_streak = 1 then '🌱 ¡Primer día!' else format('🏆 ¡%s días!', h.current_streak) end,
      case when h.tipo = 'build'
        then format('%s %s: %s %s seguidos. ¡Sigue así!', h.icono, h.nombre, h.current_streak, case when h.current_streak = 1 then 'día' else 'días' end)
        else format('%s %s %s sin %s. ¡Increíble!', h.icono, h.current_streak, case when h.current_streak = 1 then 'día' else 'días' end, h.nombre)
      end,
      '/habits/' || h.id, h.hoy
    from hab2 h
    where h.current_streak in (1, 3, 7, 14, 30, 60, 100, 365)
      and (h.tipo = 'quit' or h.hecho_hoy)

    union all
    -- (4) Horas de riesgo de los hábitos quit (recaídas de los últimos 90 días).
    select h.user_id, h.id, 'quit_risk', 2,
      format('💙 %s %s', h.icono, h.nombre),
      'Se acerca una hora difícil. Respira hondo: tú puedes con esto.',
      '/habits/' || h.id, h.hoy
    from hab2 h
    cross join lateral (
      with rl as (
        select extract(hour from r.ocurrido_en at time zone h.timezone)::integer as hr
        from public.relapses r
        where r.habit_id = h.id and r.ocurrido_en > p_now - interval '90 days'
      ),
      franjas as (
        select g.hr as inicio, (select count(*) from rl where (rl.hr - g.hr + 24) % 24 < 2) as n
        from generate_series(0, 23) g(hr)
      )
      select f.inicio, f.n, (select count(*) from rl) as total
      from franjas f
      order by f.n desc, f.inicio
      limit 1
    ) z
    where h.inteligente and h.tipo = 'quit'
      and z.n >= 3 and z.n * 2 >= z.total
      and public.time_in_window(h.ahora, make_time(z.inicio, 0, 0) - interval '1 hour')
  ),
  -- (5) Antispam: fuera lo ya enviado hoy y tope diario por usuario.
  nuevos as (
    select c.*
    from candidatos c
    where not exists (
      select 1 from public.notification_log l
      where l.user_id = c.user_id and l.habit_id = c.habit_id and l.tipo = c.tipo and l.fecha_local = c.hoy
    )
  ),
  ranked as (
    select n.*,
      row_number() over (partition by n.user_id order by n.prioridad, n.habit_id) as pos,
      u.max_notifs_dia - (
        select count(*) from public.notification_log l where l.user_id = n.user_id and l.fecha_local = n.hoy
      ) as restantes
    from nuevos n
    join u on u.user_id = n.user_id
  )
  select r.user_id, r.habit_id, r.tipo, r.title, r.body, r.url, r.hoy, r.prioridad
  from ranked r
  where r.pos <= r.restantes
  order by r.user_id, r.prioridad;
$$;

create or replace function public.claim_notifications(p_now timestamptz default now())
returns table (user_id uuid, habit_id uuid, tipo text, title text, body text, url text)
language sql
volatile
set search_path = ''
as $$
  with due as (
    select * from public.due_notifications(p_now)
  ),
  ins as (
    insert into public.notification_log (user_id, habit_id, tipo, fecha_local, enviado_en)
    select d.user_id, d.habit_id, d.tipo, d.fecha_local, p_now from due d
    on conflict on constraint notification_log_unico do nothing
    returning notification_log.user_id, notification_log.habit_id, notification_log.tipo
  )
  select d.user_id, d.habit_id, d.tipo, d.title, d.body, d.url
  from due d
  join ins on ins.user_id = d.user_id and ins.habit_id is not distinct from d.habit_id and ins.tipo = d.tipo;
$$;

-- Solo el backend (service_role) evalúa y reclama avisos.
revoke execute on function public.due_notifications(timestamptz) from public, anon, authenticated;
revoke execute on function public.claim_notifications(timestamptz) from public, anon, authenticated;
grant execute on function public.due_notifications(timestamptz) to service_role;
grant execute on function public.claim_notifications(timestamptz) to service_role;

-- ── Programación con pg_cron + pg_net ──────────────────────
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Llama a la Edge Function push-dispatch. La URL y el secreto viven en Vault
-- (push_dispatch_url y cron_secret); si no están configurados, no hace nada.
create or replace function public.invoke_push_dispatch()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_dispatch_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'cron_secret';
  if v_url is null or v_secret is null then
    return null;
  end if;

  return net.http_post(
    url := v_url,
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_secret),
    timeout_milliseconds := 30000
  );
end;
$$;

revoke execute on function public.invoke_push_dispatch() from public, anon, authenticated;

select cron.schedule('push-dispatch', '*/15 * * * *', 'select public.invoke_push_dispatch()');
