begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

-- Día de referencia: jueves 2026-12-10. Todos los usuarios en UTC salvo que se diga.
create function pg_temp.mk_user(uid uuid, tz text default 'UTC', subs boolean default true, maxn smallint default 3)
returns void language plpgsql as $$
begin
  insert into auth.users (id, email) values (uid, uid || '@test.dev');
  update profiles set timezone = tz, quiet_start = '23:00', quiet_end = '07:00', max_notifs_dia = maxn where id = uid;
  if subs then
    insert into push_subscriptions (user_id, endpoint, p256dh, auth) values (uid, 'https://push.example/' || uid, 'k', 'a');
  end if;
end $$;

create function pg_temp.mk_habit(hid uuid, uid uuid, tipo habit_type, hora time default null, start date default '2026-11-01', inteligente boolean default true)
returns void language plpgsql as $$
begin
  insert into habits (id, user_id, nombre, tipo, start_date) values (hid, uid, 'H' || left(hid::text, 4), tipo, start);
  update reminders set hora_fija = hora, inteligente = mk_habit.inteligente where habit_id = hid;
end $$;

-- checks en los n días anteriores a d (sin incluir d), marcados a la hora local 'a'
create function pg_temp.checks_before(hid uuid, uid uuid, d date, n int, a time default '12:00', tz text default 'UTC')
returns void language sql as $$
  insert into habit_checks (habit_id, user_id, fecha, created_at)
  select hid, uid, d - g, ((d - g) + a) at time zone tz from generate_series(1, n) g;
$$;

create function pg_temp.due(uid uuid, ts timestamptz) returns text[] language sql as $$
  select coalesce(array_agg(tipo order by prioridad, tipo), '{}') from due_notifications(ts) where user_id = uid;
$$;

-- Utilidades de ventana y silencio.
select ok(time_in_window('08:05', '08:00'), 'ventana: 08:05 está en [08:00, 08:15)');
select ok(not time_in_window('08:15', '08:00'), 'ventana: 08:15 ya no');
select ok(time_in_window('00:05', '23:55'), 'ventana que cruza medianoche');
select ok(in_quiet_hours('06:30', '23:00', '07:00'), 'silencio nocturno que cruza medianoche');
select ok(not in_quiet_hours('12:00', '23:00', '07:00'), 'mediodía no es silencio');
select ok(not in_quiet_hours('12:00', '08:00', '08:00'), 'inicio = fin: sin silencio');

-- ── Hora fija ──────────────────────────────────────────────
select pg_temp.mk_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-0000000000f1', 'build', '08:00', inteligente => false);
select is(pg_temp.due('00000000-0000-0000-0000-0000000000f1', '2026-12-10 08:05+00'), '{fixed}', 'hora fija: avisa en su tramo');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000f1', '2026-12-10 08:20+00'), '{}', 'hora fija: fuera del tramo, nada');
insert into habit_checks (habit_id, user_id, fecha) values ('00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-0000000000f1', '2026-12-10');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000f1', '2026-12-10 08:05+00'), '{milestone}', 'hora fija: ya marcado, no avisa (y salta el hito de 1 día)');

select pg_temp.mk_user('00000000-0000-0000-0000-0000000000f2');
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000f201', '00000000-0000-0000-0000-0000000000f2', 'build', '06:30', inteligente => false);
select is(pg_temp.due('00000000-0000-0000-0000-0000000000f2', '2026-12-10 06:35+00'), '{}', 'horas de silencio: no avisa');

select pg_temp.mk_user('00000000-0000-0000-0000-0000000000f3', subs => false);
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000f301', '00000000-0000-0000-0000-0000000000f3', 'build', '08:00');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000f3', '2026-12-10 08:05+00'), '{}', 'sin suscripción push: nada');

-- Zona horaria: 08:00 en Panamá son las 13:00 UTC.
select pg_temp.mk_user('00000000-0000-0000-0000-0000000000f4', 'America/Panama');
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000f401', '00000000-0000-0000-0000-0000000000f4', 'build', '08:00', inteligente => false);
select is(pg_temp.due('00000000-0000-0000-0000-0000000000f4', '2026-12-10 13:05+00'), '{fixed}', 'hora fija en la zona del usuario');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000f4', '2026-12-10 08:05+00'), '{}', 'las 08:00 UTC son las 03:00 en Panamá (silencio)');

-- ── (1) Adaptativo ─────────────────────────────────────────
select pg_temp.mk_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000a101', '00000000-0000-0000-0000-0000000000a1', 'build');
-- marcado 4 días (racha 4, sin hito) a las 19:00 → con 4 muestras aún no hay patrón
select pg_temp.checks_before('00000000-0000-0000-0000-00000000a101', '00000000-0000-0000-0000-0000000000a1', '2026-12-10', 4, '19:00');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000a1', '2026-12-10 18:35+00'), '{}', 'adaptativo: con menos de 5 muestras no avisa');
insert into habit_checks (habit_id, user_id, fecha, created_at)
values ('00000000-0000-0000-0000-00000000a101', '00000000-0000-0000-0000-0000000000a1', '2026-12-01', '2026-12-01 19:10+00');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000a1', '2026-12-10 18:35+00'), '{adaptive}', 'adaptativo: 30 min antes de la mediana (19:00)');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000a1', '2026-12-10 18:50+00'), '{}', 'adaptativo: fuera del tramo');
select is((select body from due_notifications('2026-12-10 18:35+00') where user_id = '00000000-0000-0000-0000-0000000000a1'),
  'Sueles hacerlo sobre las 19:00. ¿Hoy también?', 'adaptativo: el mensaje incluye la hora mediana');

-- ── (2) Racha en riesgo ────────────────────────────────────
select pg_temp.mk_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000b101', '00000000-0000-0000-0000-0000000000b1', 'build');
select pg_temp.checks_before('00000000-0000-0000-0000-00000000b101', '00000000-0000-0000-0000-0000000000b1', '2026-12-10', 6, '12:00');
select ok('streak_risk' = any (pg_temp.due('00000000-0000-0000-0000-0000000000b1', '2026-12-10 22:05+00')), 'racha de 6 sin marcar a las 22:00: en riesgo');
select ok(not 'streak_risk' = any (pg_temp.due('00000000-0000-0000-0000-0000000000b1', '2026-12-10 21:30+00')), 'a las 21:30 aún no');

select pg_temp.mk_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000b201', '00000000-0000-0000-0000-0000000000b2', 'build');
select pg_temp.checks_before('00000000-0000-0000-0000-00000000b201', '00000000-0000-0000-0000-0000000000b2', '2026-12-10', 4, '12:00');
select ok(not 'streak_risk' = any (pg_temp.due('00000000-0000-0000-0000-0000000000b2', '2026-12-10 22:05+00')), 'racha de 4: no hay aviso de riesgo');

-- ── (3) Hitos ──────────────────────────────────────────────
select pg_temp.mk_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000c101', '00000000-0000-0000-0000-0000000000c1', 'build');
select pg_temp.checks_before('00000000-0000-0000-0000-00000000c101', '00000000-0000-0000-0000-0000000000c1', '2026-12-10', 6, '12:00');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000c1', '2026-12-10 12:00+00'), '{}', 'build con 6 días sin marcar hoy: sin hito');
insert into habit_checks (habit_id, user_id, fecha) values ('00000000-0000-0000-0000-00000000c101', '00000000-0000-0000-0000-0000000000c1', '2026-12-10');
select is((select title from due_notifications('2026-12-10 12:00+00') where user_id = '00000000-0000-0000-0000-0000000000c1'),
  '🏆 ¡7 días!', 'build: hito de 7 días al marcar hoy');

select pg_temp.mk_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000c201', '00000000-0000-0000-0000-0000000000c2', 'quit', start => '2026-12-07', inteligente => false);
select is(pg_temp.due('00000000-0000-0000-0000-0000000000c2', '2026-12-10 12:00+00'), '{milestone}', 'quit: hito de 3 días');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000c2', '2026-12-11 12:00+00'), '{}', 'quit: el día 4 no es hito');

-- ── (4) Horas de riesgo (quit) ─────────────────────────────
select pg_temp.mk_user('00000000-0000-0000-0000-0000000000d1');
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000d101', '00000000-0000-0000-0000-0000000000d1', 'quit', start => '2026-11-01');
insert into relapses (habit_id, user_id, ocurrido_en) values
  ('00000000-0000-0000-0000-00000000d101', '00000000-0000-0000-0000-0000000000d1', '2026-11-10 20:15+00'),
  ('00000000-0000-0000-0000-00000000d101', '00000000-0000-0000-0000-0000000000d1', '2026-11-15 21:40+00'),
  ('00000000-0000-0000-0000-00000000d101', '00000000-0000-0000-0000-0000000000d1', '2026-11-20 20:50+00'),
  ('00000000-0000-0000-0000-00000000d101', '00000000-0000-0000-0000-0000000000d1', '2026-11-25 09:00+00');
-- 3 de 4 recaídas entre las 20:00 y las 22:00 → aviso a las 19:00. Racha = 15 días (sin hito).
select is(pg_temp.due('00000000-0000-0000-0000-0000000000d1', '2026-12-10 19:05+00'), '{quit_risk}', 'quit: aviso 1 h antes de la franja de riesgo');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000d1', '2026-12-10 20:05+00'), '{}', 'quit: fuera del tramo');

-- ── (5) Antispam ───────────────────────────────────────────
select is((select count(*) from claim_notifications('2026-12-10 22:05+00') where user_id = '00000000-0000-0000-0000-0000000000b1'),
  1::bigint, 'claim registra y devuelve el aviso');
select is((select count(*) from claim_notifications('2026-12-10 22:10+00') where user_id = '00000000-0000-0000-0000-0000000000b1'),
  0::bigint, 'no se repite el mismo tipo para el mismo hábito el mismo día');

-- Tope diario de 1 con dos candidatos: gana la prioridad más alta (riesgo de racha > hito).
select pg_temp.mk_user('00000000-0000-0000-0000-0000000000e1', maxn => 1::smallint);
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000e101', '00000000-0000-0000-0000-0000000000e1', 'build');
select pg_temp.checks_before('00000000-0000-0000-0000-00000000e101', '00000000-0000-0000-0000-0000000000e1', '2026-12-10', 6, '12:00');
select pg_temp.mk_habit('00000000-0000-0000-0000-00000000e102', '00000000-0000-0000-0000-0000000000e1', 'quit', start => '2026-12-07');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000e1', '2026-12-10 22:05+00'), '{streak_risk}', 'max_notifs_dia = 1: solo el más prioritario');
select is((select count(*) from claim_notifications('2026-12-10 22:05+00') where user_id = '00000000-0000-0000-0000-0000000000e1'),
  1::bigint, 'claim respeta el tope');
select is(pg_temp.due('00000000-0000-0000-0000-0000000000e1', '2026-12-10 22:10+00'), '{}', 'tope alcanzado: no hay más avisos hoy');

select * from finish();
rollback;
