begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

-- Alta: la timezone viaja en la metadata del signUp.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'pa@test.dev', '{"timezone":"America/Panama","nombre":"Ana"}'),
  ('00000000-0000-0000-0000-0000000000a2', 'ki@test.dev', '{"timezone":"Pacific/Kiritimati"}'),
  ('00000000-0000-0000-0000-0000000000a3', 'bad@test.dev', '{"timezone":"Marte/Olympus"}'),
  ('00000000-0000-0000-0000-0000000000a4', 'go@test.dev', '{"full_name":"Google User"}'),
  ('00000000-0000-0000-0000-0000000000a5', 'hn@test.dev', '{"timezone":"Pacific/Honolulu"}');

select is((select timezone from profiles where id = '00000000-0000-0000-0000-0000000000a1'),
  'America/Panama', 'el trigger guarda la timezone de la metadata');
select is((select nombre from profiles where id = '00000000-0000-0000-0000-0000000000a1'),
  'Ana', 'el trigger guarda el nombre');
select is((select timezone from profiles where id = '00000000-0000-0000-0000-0000000000a3'),
  'UTC', 'una timezone inválida cae a UTC');
select is((select nombre from profiles where id = '00000000-0000-0000-0000-0000000000a4'),
  'Google User', 'usa full_name de Google si no hay nombre');
select is((select max_notifs_dia from profiles where id = '00000000-0000-0000-0000-0000000000a4'),
  3::smallint, 'max_notifs_dia por defecto es 3');

select throws_ok(
  $$update profiles set timezone = 'No/Existe' where id = '00000000-0000-0000-0000-0000000000a1'$$,
  '23514', null, 'no se puede guardar una timezone inválida');

-- Fecha local: el mismo instante cae en días distintos según la zona.
select is(user_date('2026-12-14 03:00+00', '00000000-0000-0000-0000-0000000000a1'),
  '2026-12-13'::date, 'Panamá (UTC-5): las 03:00 UTC aún son el día anterior');
select is(user_date('2026-12-14 03:00+00', '00000000-0000-0000-0000-0000000000a2'),
  '2026-12-14'::date, 'Kiritimati (UTC+14): ya es el día 14');
select is(user_date('2026-12-14 09:59+00', '00000000-0000-0000-0000-0000000000a5'),
  '2026-12-13'::date, 'Honolulu (UTC-10): 09:59 UTC es el día 13');
select is(user_date('2026-12-14 10:00+00', '00000000-0000-0000-0000-0000000000a5'),
  '2026-12-14'::date, 'Honolulu (UTC-10): 10:00 UTC ya es el día 14');

select * from finish();
rollback;
