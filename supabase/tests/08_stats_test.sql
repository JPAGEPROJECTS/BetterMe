begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 's@test.dev'),
                                          ('00000000-0000-0000-0000-0000000000b2', 'o@test.dev');

insert into habits (id, user_id, nombre, tipo, frecuencia, dias_semana, veces_por_semana, start_date) values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', 'diario', 'build', 'daily', null, null, '2026-11-01'),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000a1', 'reciente', 'build', 'daily', null, null, '2026-12-08'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000a1', 'lxv', 'build', 'weekdays', '{1,3,5}', null, '2026-11-01'),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-0000000000a1', '2x', 'build', 'times_per_week', null, 2, '2026-11-01'),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-0000000000a1', '2x b', 'build', 'times_per_week', null, 2, '2026-11-01'),
  ('00000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-0000000000b2', 'ajeno', 'build', 'daily', null, null, '2026-11-01');

insert into habit_checks (habit_id, user_id, fecha)
select h::uuid, '00000000-0000-0000-0000-0000000000a1', f::date from (values
  ('00000000-0000-0000-0000-000000000001', '2026-11-30'), ('00000000-0000-0000-0000-000000000001', '2026-12-01'),
  ('00000000-0000-0000-0000-000000000001', '2026-12-05'), ('00000000-0000-0000-0000-000000000001', '2026-12-10'),
  ('00000000-0000-0000-0000-000000000003', '2026-12-02'), ('00000000-0000-0000-0000-000000000003', '2026-12-03'),
  ('00000000-0000-0000-0000-000000000003', '2026-12-07'),
  ('00000000-0000-0000-0000-000000000004', '2026-11-28'), ('00000000-0000-0000-0000-000000000004', '2026-11-29'),
  ('00000000-0000-0000-0000-000000000004', '2026-12-01'), ('00000000-0000-0000-0000-000000000004', '2026-12-07'),
  ('00000000-0000-0000-0000-000000000004', '2026-12-08'), ('00000000-0000-0000-0000-000000000004', '2026-12-09'),
  ('00000000-0000-0000-0000-000000000005', '2026-11-28'), ('00000000-0000-0000-0000-000000000005', '2026-11-29'),
  ('00000000-0000-0000-0000-000000000005', '2026-12-01'), ('00000000-0000-0000-0000-000000000005', '2026-12-08')
) v(h, f);
insert into habit_checks (habit_id, user_id, fecha)
values ('00000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-0000000000b2', '2026-12-01');

create function pg_temp.c(h uuid, hoy date, d int) returns text language sql as $$
  select format('%s/%s', hechos, programados) from habit_completion_at(h, hoy, d);
$$;

select is(pg_temp.c('00000000-0000-0000-0000-000000000001', '2026-12-10', 10), '3/10', 'diario: 3 de 10 días (el check del 30-nov queda fuera)');
select is(pg_temp.c('00000000-0000-0000-0000-000000000002', '2026-12-10', 10), '0/3', 'el rango empieza en start_date');
select is(pg_temp.c('00000000-0000-0000-0000-000000000003', '2026-12-10', 10), '2/4', 'L-X-V: 4 días programados; el martes no cuenta');
select is(pg_temp.c('00000000-0000-0000-0000-000000000004', '2026-12-10', 14), '5/6', 'X/semana: tope de 2 por semana; semana en curso cumplida cuenta');
select is(pg_temp.c('00000000-0000-0000-0000-000000000005', '2026-12-10', 14), '3/4', 'X/semana: semana en curso sin cumplir no penaliza');
select is((select count(*) from habit_completion_at('00000000-0000-0000-0000-000000000001', '2026-10-01', 30)), 1::bigint,
  'antes del inicio devuelve una fila');
select is(pg_temp.c('00000000-0000-0000-0000-000000000001', '2026-10-01', 30), '0/0', 'antes del inicio: 0/0');

-- Como usuario autenticado: solo sus hábitos.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*) from habit_stats(30)), 5::bigint, 'habit_stats devuelve solo los hábitos del usuario');
select is((select total_checks from habit_stats(30) where habit_id = '00000000-0000-0000-0000-000000000001'), 4, 'total de checks');
select is((select count(*) from checks_by_weekday(3650)), 7::bigint, 'checks_by_weekday devuelve los 7 días');
reset role;

select * from finish();
rollback;
