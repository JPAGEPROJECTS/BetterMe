begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@test.dev'),
  ('00000000-0000-0000-0000-0000000000b2', 'b@test.dev');

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
insert into habits (id, nombre, tipo) values ('00000000-0000-0000-0000-0000000000f1', 'Leer', 'build');
select is((select count(*) from reminders where habit_id = '00000000-0000-0000-0000-0000000000f1'), 1::bigint,
  'cada hábito nuevo tiene su fila de recordatorio');
select is((select inteligente from reminders where habit_id = '00000000-0000-0000-0000-0000000000f1'), true,
  'los recordatorios inteligentes vienen activados');
select lives_ok($$ select save_push_subscription('https://push.example/abc', 'k', 'a', 'UA') $$, 'A guarda su suscripción');
select lives_ok($$ update reminders set hora_fija = '08:00' where habit_id = '00000000-0000-0000-0000-0000000000f1' $$,
  'A edita su recordatorio');
select throws_ok($$ insert into push_subscriptions (endpoint, p256dh, auth) values ('https://x', 'k', 'a') $$,
  '42501', null, 'no se insertan suscripciones directamente (solo por la RPC)');
select throws_ok($$ select * from claim_notifications() $$, '42501', null, 'un usuario no puede ejecutar el motor');
select throws_ok($$ select invoke_push_dispatch() $$, '42501', null, 'un usuario no puede invocar el cron');

select pg_temp.login('00000000-0000-0000-0000-0000000000b2');
select is((select count(*) from push_subscriptions), 0::bigint, 'B no ve las suscripciones de A');
select is((select count(*) from reminders), 0::bigint, 'B no ve los recordatorios de A');
-- El mismo navegador pasa a B si B inicia sesión en él.
select lives_ok($$ select save_push_subscription('https://push.example/abc', 'k2', 'a2') $$, 'B reutiliza el endpoint');
reset role;
select is((select user_id from push_subscriptions where endpoint = 'https://push.example/abc'),
  '00000000-0000-0000-0000-0000000000b2'::uuid, 'el endpoint queda asignado solo a B');

select * from finish();
rollback;
