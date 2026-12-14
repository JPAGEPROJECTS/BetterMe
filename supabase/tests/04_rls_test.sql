begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'a@test.dev'),
  ('00000000-0000-0000-0000-0000000000d2', 'b@test.dev');

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- ── Usuario A crea sus datos ────────────────────────────
select pg_temp.login('00000000-0000-0000-0000-0000000000d1');

select lives_ok($$
  insert into habits (id, nombre, tipo) values
    ('00000000-0000-0000-0000-00000000d0a1', 'Leer', 'build'),
    ('00000000-0000-0000-0000-00000000d0a2', 'Fumar', 'quit')
$$, 'A crea hábitos sin indicar user_id');
select is((select start_date from habits where id = '00000000-0000-0000-0000-00000000d0a1'),
  user_today(), 'start_date por defecto es hoy en la zona del usuario');

select is(toggle_check('00000000-0000-0000-0000-00000000d0a1'), true, 'toggle_check marca hoy');
select is((select current_streak from habit_streaks where habit_id = '00000000-0000-0000-0000-00000000d0a1'),
  1, 'la vista refleja la racha');
select is((select completado_hoy from habit_streaks where habit_id = '00000000-0000-0000-0000-00000000d0a1'),
  true, 'la vista indica completado hoy');
select is(toggle_check('00000000-0000-0000-0000-00000000d0a1'), false, 'toggle_check desmarca hoy');
select throws_ok($$ select toggle_check('00000000-0000-0000-0000-00000000d0a1', user_today() + 1) $$,
  '23514', 'No puedes marcar días futuros', 'no se marcan días futuros');
select throws_ok($$ select toggle_check('00000000-0000-0000-0000-00000000d0a1', user_today() - 8) $$,
  '23514', 'Solo puedes marcar hasta 7 días atrás', 'no más de 7 días atrás');
select lives_ok($$ select toggle_check('00000000-0000-0000-0000-00000000d0a1', user_today() - 7) $$,
  'se puede marcar hasta 7 días atrás');

select throws_ok($$ update habits set user_id = '00000000-0000-0000-0000-0000000000d2'
                    where id = '00000000-0000-0000-0000-00000000d0a1' $$,
  '42501', null, 'user_id no se puede modificar');
select throws_ok($$ update habits set tipo = 'quit' where id = '00000000-0000-0000-0000-00000000d0a1' $$,
  '42501', null, 'tipo no se puede modificar');

select lives_ok($$ insert into relapses (habit_id) values ('00000000-0000-0000-0000-00000000d0a2') $$,
  'A registra una recaída en su hábito quit');

-- ── Usuario B no ve ni toca nada de A ───────────────────
select pg_temp.login('00000000-0000-0000-0000-0000000000d2');

select is((select count(*) from habits), 0::bigint, 'B no ve los hábitos de A');
select is((select count(*) from habit_checks), 0::bigint, 'B no ve los checks de A');
select is((select count(*) from habit_streaks), 0::bigint, 'B no ve las rachas de A');
select is((select count(*) from profiles), 1::bigint, 'B solo ve su propio perfil');
select is((select count(*) from relapses_local), 0::bigint, 'B no ve las recaídas de A (vista local)');

select throws_ok($$ insert into habit_checks (habit_id, fecha)
                    values ('00000000-0000-0000-0000-00000000d0a1', current_date) $$,
  null, null, 'B no puede marcar un hábito de A');
select throws_ok($$ insert into relapses (habit_id) values ('00000000-0000-0000-0000-00000000d0a2') $$,
  null, null, 'B no puede registrar recaídas en un hábito de A');

update habits set nombre = 'hackeado' where id = '00000000-0000-0000-0000-00000000d0a1';
delete from habits where id = '00000000-0000-0000-0000-00000000d0a1';
reset role;
select is((select nombre from habits where id = '00000000-0000-0000-0000-00000000d0a1'),
  'Leer', 'B no puede editar ni borrar hábitos de A');

-- ── Anónimo ─────────────────────────────────────────────
set local role anon;
select throws_ok($$ select count(*) from habits $$, '42501', null, 'anon no tiene acceso a habits');
reset role;

select * from finish();
rollback;
