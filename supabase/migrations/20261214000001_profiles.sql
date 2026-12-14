-- Perfiles de usuario, zona horaria y utilidades de fecha local.

-- ¿Es un nombre de zona horaria IANA válido para Postgres?
create or replace function public.is_valid_timezone(tz text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select tz is not null and exists (select 1 from pg_catalog.pg_timezone_names where name = tz);
$$;

create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  nombre         text check (nombre is null or char_length(nombre) <= 80),
  timezone       text not null default 'UTC' check (public.is_valid_timezone(timezone)),
  quiet_start    time not null default '22:00',
  quiet_end      time not null default '08:00',
  max_notifs_dia smallint not null default 3 check (max_notifs_dia between 0 and 20),
  created_at     timestamptz not null default now()
);

comment on table public.profiles is 'Un perfil por usuario de auth. id = auth.uid().';
comment on column public.profiles.timezone is 'Zona IANA. Define qué es "hoy" para el usuario.';

alter table public.profiles enable row level security;

create policy "profiles: ver el propio"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: editar el propio"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- El cliente solo puede tocar las columnas editables; el alta la hace el trigger.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (nombre, timezone, quiet_start, quiet_end, max_notifs_dia) on public.profiles to authenticated;

-- Alta automática del perfil al crear el usuario.
-- La timezone llega en raw_user_meta_data.timezone (signUp con email); si falta
-- o no es válida se usa UTC y la app la corrige al primer acceso (TimezoneSync).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tz text := new.raw_user_meta_data ->> 'timezone';
begin
  insert into public.profiles (id, nombre, timezone)
  values (
    new.id,
    left(coalesce(
      new.raw_user_meta_data ->> 'nombre',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    ), 80),
    case when public.is_valid_timezone(tz) then tz else 'UTC' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Fecha local del usuario para un instante dado.
create or replace function public.user_date(p_ts timestamptz, p_uid uuid default auth.uid())
returns date
language sql
stable
set search_path = ''
as $$
  select (p_ts at time zone coalesce(
    (select p.timezone from public.profiles p where p.id = p_uid),
    'UTC'
  ))::date;
$$;

-- "Hoy" en la zona horaria del usuario.
create or replace function public.user_today(p_uid uuid default auth.uid())
returns date
language sql
stable
set search_path = ''
as $$
  select public.user_date(now(), p_uid);
$$;
