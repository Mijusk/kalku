-- Registro de accesos de los adultos (#157). El ENS pide poder saber quién ha visto o tocado datos y
-- cuándo. Solo se apunta lo que hacen los adultos (docentes y dirección): entrar en el panel, ver el
-- progreso o las pruebas de una clase, exportarla y borrar datos. Los niños nunca generan registro
-- y aquí no se guarda ninguna respuesta, apodo ni nombre: solo ids, la acción, la hora y números.

create table public.adult_access_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete set null,
  -- Sin clave ajena: el apunte de «borrar el centro» tiene que quedar después de borrarlo.
  school_id uuid,
  action text not null check (action in ('panel_open', 'report_view', 'class_export', 'class_end', 'school_delete')),
  class_id uuid,
  -- Solo números (cuántos alumnos, cuántas cuentas se borraron…), nunca datos de personas.
  detail jsonb not null default '{}'::jsonb check (jsonb_typeof(detail) = 'object')
);

create index adult_access_log_school_idx on public.adult_access_log (school_id, at desc);
create index adult_access_log_user_idx on public.adult_access_log (user_id, at desc);

alter table public.adult_access_log enable row level security;
alter table public.adult_access_log force row level security;
revoke all on public.adult_access_log from anon, authenticated;
-- Sin políticas ni permisos: se escribe y se lee solo con las funciones de abajo.

-- Apunte interno. Lo llaman las funciones del servidor (exportar, terminar el curso, borrar el centro).
create function public.write_access_log(p_action text, p_class uuid, p_detail jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.adult_access_log (user_id, school_id, action, class_id, detail)
  values (
    auth.uid(),
    (select t.school_id from public.teachers t where t.user_id = auth.uid()),
    p_action,
    p_class,
    coalesce(p_detail, '{}'::jsonb)
  );
end;
$$;

-- ¿Puede este adulto gestionar la clase? Su docente, o la dirección del centro de ese docente.
create function public.can_manage_class(p_class uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_adult()
     and exists (
       select 1 from public.classes c
        where c.id = p_class
          and (c.teacher_id = auth.uid() or public.is_school_director_of(c.teacher_id))
     );
$$;

-- Lo que apunta el propio panel: que se ha entrado y que se ha visto el progreso de una clase.
create function public.log_adult_access(p_action text, p_class uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_adult() then
    raise exception 'not-adult' using errcode = '42501';
  end if;
  if p_action not in ('panel_open', 'report_view') then
    raise exception 'invalid-action' using errcode = 'P0001';
  end if;
  if p_class is not null and not public.can_manage_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  -- Entrar en el panel se apunta como mucho una vez por hora, para no llenar el registro.
  if p_action = 'panel_open' and exists (
    select 1 from public.adult_access_log l
     where l.user_id = auth.uid() and l.action = 'panel_open' and l.at > now() - interval '1 hour'
  ) then
    return;
  end if;
  perform public.write_access_log(p_action, p_class, '{}'::jsonb);
end;
$$;

-- El registro que ve cada adulto: la dirección, el de todo su centro; un docente, solo lo suyo.
-- `who` es una etiqueta corta y fija por adulto (4 letras del id), nunca el correo.
create function public.my_access_log(p_limit integer default 200)
returns table (at timestamptz, action text, class_id uuid, detail jsonb, is_me boolean, role text, who text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  my_school uuid;
  my_role text;
begin
  if not public.is_adult() then
    raise exception 'not-adult' using errcode = '42501';
  end if;
  select t.school_id, t.role into my_school, my_role from public.teachers t where t.user_id = auth.uid();
  return query
    select l.at, l.action, l.class_id, l.detail,
           coalesce(l.user_id = auth.uid(), false),
           coalesce(t.role, 'docente'),
           case when l.user_id is null then null else upper(left(replace(l.user_id::text, '-', ''), 4)) end
      from public.adult_access_log l
      left join public.teachers t on t.user_id = l.user_id
     where l.user_id = auth.uid()
        or (my_role = 'director' and my_school is not null and l.school_id = my_school)
     order by l.at desc
     limit least(greatest(coalesce(p_limit, 200), 1), 500);
end;
$$;

-- Se guarda 2 años y se borra solo (tarea diaria).
create function public.purge_old_access_log()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  delete from public.adult_access_log where at < now() - interval '2 years';
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.write_access_log(text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.can_manage_class(uuid) from public, anon, authenticated;
revoke all on function public.log_adult_access(text, uuid) from public, anon, authenticated;
revoke all on function public.my_access_log(integer) from public, anon, authenticated;
revoke all on function public.purge_old_access_log() from public, anon, authenticated;
grant execute on function public.log_adult_access(text, uuid) to authenticated;
grant execute on function public.my_access_log(integer) to authenticated;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname = 'purge-old-access-log';
    perform cron.schedule('purge-old-access-log', '20 3 * * *', 'select public.purge_old_access_log()');
  else
    raise notice 'pg_cron no está disponible: el borrado del registro de accesos no se ha programado';
  end if;
end;
$$;
