-- Registros diarios (hábitos build) y recaídas (hábitos quit).

create table public.habit_checks (
  id         uuid primary key default gen_random_uuid(),
  habit_id   uuid not null,
  user_id    uuid not null default auth.uid(),
  -- Fecha LOCAL del usuario en el momento de marcar. No cambia si cambia su timezone.
  fecha      date not null,
  created_at timestamptz not null default now(),
  constraint habit_checks_habit_fecha_key unique (habit_id, fecha),
  constraint habit_checks_habit_fk foreign key (habit_id, user_id)
    references public.habits (id, user_id) on delete cascade
);

create table public.relapses (
  id          uuid primary key default gen_random_uuid(),
  habit_id    uuid not null,
  user_id     uuid not null default auth.uid(),
  ocurrido_en timestamptz not null default now(),
  nota        text check (nota is null or char_length(nota) <= 500),
  constraint relapses_habit_fk foreign key (habit_id, user_id)
    references public.habits (id, user_id) on delete cascade
);

create index relapses_habit_ocurrido_idx on public.relapses (habit_id, ocurrido_en desc);
create index habit_checks_user_fecha_idx on public.habit_checks (user_id, fecha);

-- Solo hábitos build tienen checks.
create or replace function public.habit_checks_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select h.tipo from public.habits h where h.id = new.habit_id) is distinct from 'build' then
    raise exception 'Solo los hábitos de tipo build se marcan' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger habit_checks_validate
  before insert or update on public.habit_checks
  for each row execute function public.habit_checks_validate();

-- Solo hábitos quit tienen recaídas, nunca antes de start_date ni en el futuro.
create or replace function public.relapses_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  h record;
begin
  select tipo, start_date into h from public.habits where id = new.habit_id;

  if h.tipo is distinct from 'quit' then
    raise exception 'Solo los hábitos de tipo quit tienen recaídas' using errcode = 'check_violation';
  end if;

  if new.ocurrido_en > now() + interval '5 minutes' then
    raise exception 'Una recaída no puede estar en el futuro' using errcode = 'check_violation';
  end if;

  if public.user_date(new.ocurrido_en, new.user_id) < h.start_date then
    raise exception 'Una recaída no puede ser anterior al inicio del hábito' using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger relapses_validate
  before insert or update on public.relapses
  for each row execute function public.relapses_validate();

alter table public.habit_checks enable row level security;
alter table public.relapses enable row level security;

create policy "habit_checks: ver los propios"
  on public.habit_checks for select to authenticated
  using (user_id = (select auth.uid()));
create policy "habit_checks: crear los propios"
  on public.habit_checks for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "habit_checks: borrar los propios"
  on public.habit_checks for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "relapses: ver las propias"
  on public.relapses for select to authenticated
  using (user_id = (select auth.uid()));
create policy "relapses: crear las propias"
  on public.relapses for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "relapses: editar las propias"
  on public.relapses for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "relapses: borrar las propias"
  on public.relapses for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.habit_checks, public.relapses from anon, authenticated;
grant select, insert, delete on public.habit_checks to authenticated;
grant select, insert, delete on public.relapses to authenticated;
grant update (ocurrido_en, nota) on public.relapses to authenticated;
