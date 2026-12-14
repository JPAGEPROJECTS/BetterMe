-- Fase 3: suscripciones Web Push, recordatorios por hábito y registro de notificaciones.

-- ── push_subscriptions ─────────────────────────────────────
create table public.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint     text not null unique check (endpoint ~ '^https://'),
  p256dh       text not null,
  auth         text not null,
  user_agent   text check (user_agent is null or char_length(user_agent) <= 300),
  created_at   timestamptz not null default now(),
  last_used_at timestamptz
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions: ver las propias"
  on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));
create policy "push_subscriptions: borrar las propias"
  on public.push_subscriptions for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;

-- Guarda (o reasigna) la suscripción del navegador actual al usuario autenticado.
-- Un mismo endpoint pertenece a un solo usuario: si otra cuenta lo usó en este
-- dispositivo, pasa a la cuenta actual (el endpoint es un secreto del navegador).
create or replace function public.save_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;

  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (v_uid, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_agent = excluded.user_agent
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;

-- ── reminders ──────────────────────────────────────────────
create table public.reminders (
  id          uuid primary key default gen_random_uuid(),
  habit_id    uuid not null,
  user_id     uuid not null default auth.uid(),
  hora_fija   time,
  inteligente boolean not null default true,
  created_at  timestamptz not null default now(),
  constraint reminders_habit_key unique (habit_id),
  constraint reminders_habit_fk foreign key (habit_id, user_id)
    references public.habits (id, user_id) on delete cascade
);

alter table public.reminders enable row level security;

create policy "reminders: ver los propios"
  on public.reminders for select to authenticated
  using (user_id = (select auth.uid()));
create policy "reminders: crear los propios"
  on public.reminders for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "reminders: editar los propios"
  on public.reminders for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "reminders: borrar los propios"
  on public.reminders for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.reminders from anon, authenticated;
grant select, insert, delete on public.reminders to authenticated;
grant update (hora_fija, inteligente) on public.reminders to authenticated;

-- Cada hábito nace con recordatorios inteligentes activados y sin hora fija.
create or replace function public.habits_create_reminder()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.reminders (habit_id, user_id) values (new.id, new.user_id)
  on conflict (habit_id) do nothing;
  return new;
end;
$$;

create trigger habits_create_reminder
  after insert on public.habits
  for each row execute function public.habits_create_reminder();

insert into public.reminders (habit_id, user_id)
select id, user_id from public.habits
on conflict (habit_id) do nothing;

-- ── notification_log ───────────────────────────────────────
create table public.notification_log (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  habit_id    uuid references public.habits (id) on delete cascade,
  tipo        text not null check (tipo in ('fixed', 'adaptive', 'streak_risk', 'milestone', 'quit_risk')),
  -- Día local del usuario en el que se envió: base del antispam.
  fecha_local date not null,
  enviado_en  timestamptz not null default now(),
  -- Un mismo tipo de aviso, para un mismo hábito, como mucho una vez al día.
  constraint notification_log_unico unique nulls not distinct (user_id, habit_id, tipo, fecha_local)
);

create index notification_log_user_fecha_idx on public.notification_log (user_id, fecha_local);

alter table public.notification_log enable row level security;

create policy "notification_log: ver el propio"
  on public.notification_log for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.notification_log from anon, authenticated;
grant select on public.notification_log to authenticated;
