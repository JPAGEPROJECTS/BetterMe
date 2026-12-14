begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e1', 'e@test.dev');

-- Día ISO de hoy para el usuario (UTC) y uno que no es hoy.
create temp table t_dow as
  select extract(isodow from user_today('00000000-0000-0000-0000-0000000000e1'))::smallint as hoy,
         (extract(isodow from user_today('00000000-0000-0000-0000-0000000000e1'))::smallint % 7 + 1)::smallint as otro;

insert into habits (id, user_id, nombre, tipo, frecuencia, dias_semana, veces_por_semana, start_date) values
  ('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-0000000000e1', 'diario', 'build', 'daily', null, null, '2026-01-01'),
  ('00000000-0000-0000-0000-00000000e002', '00000000-0000-0000-0000-0000000000e1', 'otro día', 'build', 'weekdays', array[(select otro from t_dow)], null, '2026-01-01'),
  ('00000000-0000-0000-0000-00000000e003', '00000000-0000-0000-0000-0000000000e1', 'hoy toca', 'build', 'weekdays', array[(select hoy from t_dow)], null, '2026-01-01'),
  ('00000000-0000-0000-0000-00000000e004', '00000000-0000-0000-0000-0000000000e1', '1x semana', 'build', 'times_per_week', null, 1, '2026-01-01'),
  ('00000000-0000-0000-0000-00000000e005', '00000000-0000-0000-0000-0000000000e1', '1x hecho', 'build', 'times_per_week', null, 1, '2026-01-01'),
  ('00000000-0000-0000-0000-00000000e006', '00000000-0000-0000-0000-0000000000e1', 'quit', 'quit', 'daily', null, null, '2026-01-01');

insert into habit_checks (habit_id, user_id, fecha) values
  ('00000000-0000-0000-0000-00000000e005', '00000000-0000-0000-0000-0000000000e1', user_today('00000000-0000-0000-0000-0000000000e1'));

create function pg_temp.st(h uuid) returns habit_streaks language sql as $$
  select * from habit_streaks where habit_id = h;
$$;

select is((pg_temp.st('00000000-0000-0000-0000-00000000e001')).pendiente_hoy, true, 'diario sin marcar: pendiente');
select is((pg_temp.st('00000000-0000-0000-0000-00000000e002')).programado_hoy, false, 'weekdays de otro día: no toca hoy');
select is((pg_temp.st('00000000-0000-0000-0000-00000000e002')).pendiente_hoy, false, 'weekdays de otro día: no pendiente');
select is((pg_temp.st('00000000-0000-0000-0000-00000000e003')).pendiente_hoy, true, 'weekdays de hoy: pendiente');
select is((pg_temp.st('00000000-0000-0000-0000-00000000e004')).pendiente_hoy, true, 'X/semana sin cumplir: pendiente');
select is((pg_temp.st('00000000-0000-0000-0000-00000000e005')).pendiente_hoy, false, 'X/semana marcado hoy: no pendiente');
select is((pg_temp.st('00000000-0000-0000-0000-00000000e005')).programado_hoy, true, 'X/semana marcado hoy: sigue visible hoy');
select is((pg_temp.st('00000000-0000-0000-0000-00000000e005')).checks_semana, 1, 'cuenta los checks de la semana');
select is((pg_temp.st('00000000-0000-0000-0000-00000000e005')).completado_hoy, true, 'completado_hoy');
select is((pg_temp.st('00000000-0000-0000-0000-00000000e006')).pendiente_hoy, false, 'quit nunca está pendiente');

select * from finish();
rollback;
