-- Fin de curso (#156). La guía de las autoridades de protección de datos (marzo de 2026) pide que, al
-- terminar, el centro pueda recuperar sus datos y que se borren. Tres funciones para adultos:
--   export_class(clase)  → el progreso de la clase en números, con apodos (nada de respuestas sueltas).
--   end_class(clase)     → borra la clase y las cuentas de sus alumnos.
--   delete_school_data() → la dirección borra todas las clases del centro y el propio centro.
-- Un alumno que además está en una cuenta de familia NO se borra: la familia es quien decide sobre
-- esa cuenta (tiene su consentimiento). Solo se le quita de la clase.
-- Cada acción queda en el registro de accesos (#157) con los números, que sirven de justificante.

create function public.export_class(p_class uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not public.can_manage_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  select jsonb_build_object(
    'class', c.name,
    'exported_at', now(),
    'students', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nickname', s.nickname,
        'joined', s.child_id is not null,
        'progress', coalesce((
          select jsonb_agg(jsonb_build_object('skill', p.skill, 'mastery', p.mastery, 'attempts', p.attempts, 'correct', p.correct) order by p.skill)
            from public.progress p where p.child_id = s.child_id
        ), '[]'::jsonb)
      ) order by s.created_at)
        from public.class_students s where s.class_id = c.id
    ), '[]'::jsonb)
  ) into result
    from public.classes c where c.id = p_class;
  perform public.write_access_log('class_export', p_class, jsonb_build_object('students', jsonb_array_length(result -> 'students')));
  return result;
end;
$$;

-- Borra una clase. Devuelve los números para el justificante.
create function public.end_class(p_class uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  n_students integer;
  n_deleted integer;
  n_kept integer;
  kids uuid[];
begin
  if not public.can_manage_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  perform 1 from public.classes where id = p_class for update;
  select count(*) into n_students from public.class_students where class_id = p_class;

  -- Niños de la clase: los de la lista de tarjetas y los que entraron (normalmente son los mismos).
  select coalesce(array_agg(distinct k), '{}') into kids from (
    select child_id as k from public.class_students where class_id = p_class and child_id is not null
    union
    select child_id from public.class_children where class_id = p_class
  ) q;

  select count(*) into n_kept from public.family_children f where f.child_id = any (kids);
  -- Borrar el usuario borra en cascada al niño, su progreso y sus respuestas.
  delete from auth.users u
   where u.id = any (kids)
     and not exists (select 1 from public.family_children f where f.child_id = u.id);
  get diagnostics n_deleted = row_count;

  -- La clase arrastra la lista de alumnos, los enlaces que queden, el rato de clase y los límites.
  delete from public.classes where id = p_class;

  perform public.write_access_log('class_end', p_class, jsonb_build_object('students', n_students, 'deleted_accounts', n_deleted, 'kept_family_accounts', n_kept));
  return jsonb_build_object('students', n_students, 'deleted_accounts', n_deleted, 'kept_family_accounts', n_kept, 'at', now());
end;
$$;

-- Solo la dirección: todas las clases de los docentes del centro, y el centro. Los docentes se quedan
-- sin centro (sus cuentas de adulto no se tocan; cada uno puede borrar la suya).
create function public.delete_school_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  sid uuid;
  cls record;
  r jsonb;
  n_classes integer := 0;
  n_students integer := 0;
  n_deleted integer := 0;
  n_kept integer := 0;
begin
  if not public.is_adult() then
    raise exception 'not-adult' using errcode = '42501';
  end if;
  select t.school_id into sid from public.teachers t where t.user_id = auth.uid() and t.role = 'director';
  if sid is null then
    raise exception 'not-director' using errcode = 'P0001';
  end if;
  for cls in
    select c.id from public.classes c join public.teachers t on t.user_id = c.teacher_id where t.school_id = sid
  loop
    r := public.end_class(cls.id);
    n_classes := n_classes + 1;
    n_students := n_students + (r ->> 'students')::integer;
    n_deleted := n_deleted + (r ->> 'deleted_accounts')::integer;
    n_kept := n_kept + (r ->> 'kept_family_accounts')::integer;
  end loop;
  perform public.write_access_log('school_delete', null, jsonb_build_object('classes', n_classes, 'students', n_students, 'deleted_accounts', n_deleted, 'kept_family_accounts', n_kept));
  -- El contrato aceptado se borra con el centro; los docentes quedan sin centro (on delete set null).
  delete from public.schools where id = sid;
  return jsonb_build_object('classes', n_classes, 'students', n_students, 'deleted_accounts', n_deleted, 'kept_family_accounts', n_kept, 'at', now());
end;
$$;

-- El contrato de encargo promete que la cuenta de un alumno de clase se borra tras 12 meses sin jugar
-- (la purga de 30 días es solo para niños sin consentimiento y sin clase). Los de una familia no:
-- esos los decide la familia. Tarea diaria.
create function public.purge_inactive_class_children()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  with gone as (
    delete from auth.users u
     using public.children c
     where c.id = u.id
       and c.last_active_at < now() - interval '12 months'
       and exists (select 1 from public.class_children cc where cc.child_id = c.id)
       and not exists (select 1 from public.family_children f where f.child_id = c.id)
    returning u.id
  )
  select count(*) into n from gone;
  return n;
end;
$$;

revoke all on function public.purge_inactive_class_children() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname = 'purge-inactive-class-children';
    perform cron.schedule('purge-inactive-class-children', '40 3 * * *', 'select public.purge_inactive_class_children()');
  else
    raise notice 'pg_cron no está disponible: el borrado de alumnos inactivos no se ha programado';
  end if;
end;
$$;

revoke all on function public.export_class(uuid) from public, anon, authenticated;
revoke all on function public.end_class(uuid) from public, anon, authenticated;
revoke all on function public.delete_school_data() from public, anon, authenticated;
grant execute on function public.export_class(uuid) to authenticated;
grant execute on function public.end_class(uuid) to authenticated;
grant execute on function public.delete_school_data() to authenticated;
