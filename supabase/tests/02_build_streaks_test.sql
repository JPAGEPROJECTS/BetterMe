begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

-- 2026-12-14 es lunes. Semanas ISO: 2026-11-30, 2026-12-07, 2026-12-14.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b1', 'b@test.dev');

create temp table t_habits (k text primary key, id uuid);

create function pg_temp.mk(k text, freq habit_frequency, dias smallint[] default null, veces smallint default null)
returns void language sql as $$
  with ins as (
    insert into habits (user_id, nombre, tipo, frecuencia, dias_semana, veces_por_semana, start_date)
    values ('00000000-0000-0000-0000-0000000000b1', k, 'build', freq, dias, veces, '2026-11-01')
    returning id
  )
  insert into t_habits select k, id from ins;
$$;

create function pg_temp.chk(k text, fechas date[]) returns void language sql as $$
  insert into habit_checks (habit_id, user_id, fecha)
  select (select id from t_habits where t_habits.k = chk.k), '00000000-0000-0000-0000-0000000000b1', unnest(fechas);
$$;

create function pg_temp.s(k text, hoy date) returns text language sql as $$
  select format('%s/%s', current_streak, best_streak)
  from build_streaks_at((select id from t_habits where t_habits.k = s.k), hoy);
$$;

-- ── Diario ──────────────────────────────────────────────
select pg_temp.mk('vacio', 'daily');
select is(pg_temp.s('vacio', '2026-12-14'), '0/0', 'diario sin checks: 0/0');

select pg_temp.mk('d', 'daily');
select pg_temp.chk('d', array['2026-12-12', '2026-12-13']::date[]);
select is(pg_temp.s('d', '2026-12-14'), '2/2', 'hoy sin marcar no rompe la racha');
select pg_temp.chk('d', array['2026-12-14']::date[]);
select is(pg_temp.s('d', '2026-12-14'), '3/3', 'marcar hoy suma a la racha');
select is(pg_temp.s('d', '2026-12-15'), '3/3', 'al día siguiente sin marcar sigue viva');
select is(pg_temp.s('d', '2026-12-16'), '0/3', 'un día entero saltado rompe la racha');

select pg_temp.mk('gaps', 'daily');
select pg_temp.chk('gaps', array['2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05',
                                 '2026-12-10','2026-12-11','2026-12-13']::date[]);
select is(pg_temp.s('gaps', '2026-12-14'), '1/5', 'días saltados: racha actual 1, mejor 5');

select pg_temp.mk('futuro', 'daily');
select pg_temp.chk('futuro', array['2026-12-13','2026-12-20']::date[]);
select is(pg_temp.s('futuro', '2026-12-14'), '1/1', 'los checks posteriores a hoy se ignoran');

-- ── Días de la semana (lunes, miércoles, viernes) ────────
select pg_temp.mk('lmv', 'weekdays', array[5, 1, 3, 3]::smallint[]);
select is((select dias_semana from habits where id = (select id from t_habits where k = 'lmv')),
  array[1, 3, 5]::smallint[], 'dias_semana se normaliza (orden y sin duplicados)');
select pg_temp.chk('lmv', array['2026-12-07','2026-12-09','2026-12-11']::date[]);
select is(pg_temp.s('lmv', '2026-12-14'), '3/3', 'L-X-V: el fin de semana no rompe la racha');
select pg_temp.chk('lmv', array['2026-12-12']::date[]); -- sábado, no programado
select is(pg_temp.s('lmv', '2026-12-14'), '3/3', 'un check en día no programado no suma');
select is(pg_temp.s('lmv', '2026-12-15'), '0/3', 'martes tras un lunes sin marcar: racha rota');
select pg_temp.chk('lmv', array['2026-12-14']::date[]);
select is(pg_temp.s('lmv', '2026-12-15'), '4/4', 'martes (no programado) tras marcar el lunes: 4');

select pg_temp.mk('lmv2', 'weekdays', array[1, 3, 5]::smallint[]);
select pg_temp.chk('lmv2', array['2026-12-07','2026-12-11']::date[]);
select is(pg_temp.s('lmv2', '2026-12-14'), '1/1', 'saltarse el miércoles rompe la racha');

-- ── X veces por semana (3) ──────────────────────────────
select pg_temp.mk('x3', 'times_per_week', null, 3::smallint);
select pg_temp.chk('x3', array['2026-11-30','2026-12-01','2026-12-02',                -- semana 1: 3
                               '2026-12-07','2026-12-08','2026-12-09','2026-12-10',   -- semana 2: 4
                               '2026-12-14']::date[]);                                -- semana actual: 1
select is(pg_temp.s('x3', '2026-12-14'), '8/8', 'X/semana: suma días de semanas cumplidas + semana en curso');
select is(pg_temp.s('x3', '2026-12-13'), '7/7', 'X/semana: el domingo cuenta la semana en curso completa');

select pg_temp.mk('x3b', 'times_per_week', null, 3::smallint);
select pg_temp.chk('x3b', array['2026-11-30','2026-12-01','2026-12-02',   -- cumplida: 3
                                '2026-12-08','2026-12-09',                -- incumplida: 2
                                '2026-12-15']::date[]);
select is(pg_temp.s('x3b', '2026-12-15'), '1/3', 'X/semana: una semana incumplida rompe la racha');
select is(pg_temp.s('x3b', '2026-12-09'), '5/5', 'X/semana: la semana en curso sin cumplir aún no rompe');
select is(pg_temp.s('x3b', '2026-12-14'), '0/3', 'X/semana: lunes sin marcar tras semana incumplida: 0');

-- Un hábito quit no tiene rachas de build.
insert into habits (id, user_id, nombre, tipo, start_date)
values ('00000000-0000-0000-0000-00000000bbbb', '00000000-0000-0000-0000-0000000000b1', 'q', 'quit', '2026-12-01');
select is((select count(*) from build_streaks_at('00000000-0000-0000-0000-00000000bbbb', '2026-12-14')),
  0::bigint, 'build_streaks_at no devuelve nada para hábitos quit');

select * from finish();
rollback;
