-- Hábitos: build (buen hábito, se marca) y quit (mal hábito, se registran recaídas).

create type public.habit_type as enum ('build', 'quit');
create type public.habit_frequency as enum ('daily', 'weekdays', 'times_per_week');

create table public.habits (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre           text not null check (char_length(btrim(nombre)) between 1 and 80),
  tipo             public.habit_type not null,
  frecuencia       public.habit_frequency not null default 'daily',
  -- Días ISO: 1 = lunes … 7 = domingo. Solo con frecuencia 'weekdays'.
  dias_semana      smallint[],
  -- Solo con frecuencia 'times_per_week'.
  veces_por_semana smallint,
  color            text not null default '#10b981' check (color ~ '^#[0-9a-fA-F]{6}$'),
  icono            text not null default '✅' check (char_length(icono) between 1 and 16),
  start_date       date not null,
  archivado        boolean not null default false,
  created_at       timestamptz not null default now(),

  -- Permite FKs compuestas (habit_id, user_id) desde checks y recaídas.
  constraint habits_id_user_key unique (id, user_id),
  constraint habits_quit_es_diario check (tipo = 'build' or frecuencia = 'daily'),
  constraint habits_frecuencia_campos check (
    (frecuencia = 'daily'
      and dias_semana is null and veces_por_semana is null)
    or (frecuencia = 'weekdays'
      and veces_por_semana is null
      and dias_semana is not null
      and cardinality(dias_semana) between 1 and 7
      and dias_semana <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[])
    or (frecuencia = 'times_per_week'
      and dias_semana is null
      and veces_por_semana between 1 and 7)
  )
);

create index habits_user_idx on public.habits (user_id) where not archivado;

-- Normaliza dias_semana, pone start_date por defecto (hoy local) e impide
-- cambiar el tipo una vez creado (dejaría checks o recaídas huérfanos).
create or replace function public.habits_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.dias_semana is not null then
    new.dias_semana := (select array_agg(distinct d order by d) from unnest(new.dias_semana) d);
  end if;

  if tg_op = 'INSERT' and new.start_date is null then
    new.start_date := public.user_today(new.user_id);
  end if;

  if tg_op = 'UPDATE' and new.tipo is distinct from old.tipo then
    raise exception 'No se puede cambiar el tipo de un hábito' using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger habits_before_write
  before insert or update on public.habits
  for each row execute function public.habits_before_write();

alter table public.habits enable row level security;

create policy "habits: ver los propios"
  on public.habits for select to authenticated
  using (user_id = (select auth.uid()));

create policy "habits: crear los propios"
  on public.habits for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "habits: editar los propios"
  on public.habits for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "habits: borrar los propios"
  on public.habits for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.habits from anon, authenticated;
grant select, insert, delete on public.habits to authenticated;
grant update (nombre, frecuencia, dias_semana, veces_por_semana, color, icono, start_date, archivado)
  on public.habits to authenticated;
