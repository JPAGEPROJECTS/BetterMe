begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- Fechas de 2025 para que las recaídas estén siempre en el pasado.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', 'q@test.dev', '{"timezone":"America/Panama"}');

insert into habits (id, user_id, nombre, tipo, start_date) values
  ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-0000000000c1', 'sin recaídas', 'quit', '2025-12-01'),
  ('00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-0000000000c1', 'con recaídas', 'quit', '2025-12-01'),
  ('00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-0000000000c1', 'empieza hoy', 'quit', '2025-12-14'),
  ('00000000-0000-0000-0000-00000000c004', '00000000-0000-0000-0000-0000000000c1', 'tz', 'quit', '2025-12-01');
insert into habits (id, user_id, nombre, tipo, start_date) values
  ('00000000-0000-0000-0000-00000000c0b1', '00000000-0000-0000-0000-0000000000c1', 'build', 'build', '2025-12-01');

create function pg_temp.s(h uuid, hoy date) returns text language sql as $$
  select format('%s/%s', current_streak, best_streak) from quit_streaks_at(h, hoy);
$$;

select is(pg_temp.s('00000000-0000-0000-0000-00000000c001', '2025-12-14'), '13/13',
  'sin recaídas: días desde start_date');
select is(pg_temp.s('00000000-0000-0000-0000-00000000c003', '2025-12-14'), '0/0',
  'start_date hoy: 0');

-- 2025-12-10 03:00 UTC = 2025-12-09 22:00 en Panamá.
insert into relapses (habit_id, user_id, ocurrido_en) values
  ('00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-0000000000c1', '2025-12-10 03:00+00');
select is(pg_temp.s('00000000-0000-0000-0000-00000000c002', '2025-12-14'), '5/8',
  'la recaída cuenta en el día local (9), no en el UTC (10)');

-- Dos recaídas el mismo día local.
insert into relapses (habit_id, user_id, ocurrido_en) values
  ('00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-0000000000c1', '2025-12-14 15:00+00'),
  ('00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-0000000000c1', '2025-12-14 18:00+00');
select is(pg_temp.s('00000000-0000-0000-0000-00000000c002', '2025-12-14'), '0/8',
  'recaídas el mismo día: racha 0, la mejor se conserva');
select is(pg_temp.s('00000000-0000-0000-0000-00000000c002', '2025-12-15'), '1/8',
  'al día siguiente la racha vuelve a 1');
select is(pg_temp.s('00000000-0000-0000-0000-00000000c002', '2025-12-12'), '3/8',
  'las recaídas posteriores a "hoy" se ignoran');

-- Cambio de timezone: 2025-12-10 11:00 UTC es día 10 en Panamá y día 11 en Kiritimati (UTC+14).
insert into relapses (habit_id, user_id, ocurrido_en) values
  ('00000000-0000-0000-0000-00000000c004', '00000000-0000-0000-0000-0000000000c1', '2025-12-10 11:00+00');
select is(pg_temp.s('00000000-0000-0000-0000-00000000c004', '2025-12-14'), '4/9',
  'en Panamá la recaída cae el día 10');
update profiles set timezone = 'Pacific/Kiritimati' where id = '00000000-0000-0000-0000-0000000000c1';
select is(pg_temp.s('00000000-0000-0000-0000-00000000c004', '2025-12-14'), '3/10',
  'tras cambiar a UTC+14 la misma recaída cae el día 11');
update profiles set timezone = 'America/Panama' where id = '00000000-0000-0000-0000-0000000000c1';

-- Validaciones.
select throws_ok($$
  insert into relapses (habit_id, user_id, ocurrido_en) values
  ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-0000000000c1', '2025-11-20 12:00+00')
$$, '23514', 'Una recaída no puede ser anterior al inicio del hábito', 'recaída anterior a start_date');
select throws_ok($$
  insert into relapses (habit_id, user_id, ocurrido_en) values
  ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-0000000000c1', now() + interval '1 day')
$$, '23514', 'Una recaída no puede estar en el futuro', 'recaída en el futuro');
select throws_ok($$
  insert into relapses (habit_id, user_id) values
  ('00000000-0000-0000-0000-00000000c0b1', '00000000-0000-0000-0000-0000000000c1')
$$, '23514', 'Solo los hábitos de tipo quit tienen recaídas', 'no hay recaídas en hábitos build');
select throws_ok($$
  insert into habit_checks (habit_id, user_id, fecha) values
  ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-0000000000c1', '2025-12-05')
$$, '23514', 'Solo los hábitos de tipo build se marcan', 'no hay checks en hábitos quit');

select * from finish();
rollback;
