-- Sesión corta del docente y clase en directo (#127).
-- El docente marca un rato de clase: una habilidad y 10, 15 o 20 minutos. Los alumnos que entran con su
-- tarjeta juegan esa habilidad (a su nivel: si aún no la tienen abierta, siguen con la suya) y la pizarra
-- enseña el total de aciertos de toda la clase desde que empezó. Nunca por niño: solo un número.

alter table public.classes
  add column session_skill text check (session_skill in (
    'add-within-10',
    'sub-within-10',
    'add-within-20-no-carry',
    'sub-within-20-no-borrow',
    'add-within-20-carry',
    'sub-within-20-borrow',
    'word-problems-within-10',
    'tens-units',
    'add-within-100-no-carry',
    'sub-within-100-no-borrow',
    'add-within-100-carry',
    'sub-within-100-borrow',
    'word-problems-within-100'
  )),
  add column session_minutes smallint check (session_minutes in (10, 15, 20)),
  add column session_started_at timestamptz,
  add column session_ends_at timestamptz,
  add constraint classes_session_times check (session_ends_at is null or session_ends_at >= session_started_at);

-- Empieza la sesión (o la vuelve a empezar). Solo quien lee la clase: su docente y la dirección del centro.
create function public.start_class_session(p_class uuid, p_skill text, p_minutes int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  now_ timestamptz := now();
  ends timestamptz;
begin
  if not public.can_read_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  if p_minutes is null or p_minutes not in (10, 15, 20) or p_skill is null then
    raise exception 'invalid-session' using errcode = 'P0001';
  end if;
  ends := now_ + make_interval(mins => p_minutes);
  begin
    update public.classes
       set session_skill = p_skill, session_minutes = p_minutes, session_started_at = now_, session_ends_at = ends
     where id = p_class;
  exception
    when check_violation then
      raise exception 'invalid-session' using errcode = 'P0001';
  end;
  return jsonb_build_object('started_at', now_, 'ends_at', ends);
end;
$$;

-- Termina la sesión antes de tiempo (la pizarra sigue pudiendo leer su total).
create function public.stop_class_session(p_class uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_read_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  update public.classes
     set session_ends_at = greatest(session_started_at, least(session_ends_at, now()))
   where id = p_class and session_started_at is not null;
end;
$$;

-- Para la pizarra: la última sesión de la clase y cuántos aciertos lleva toda la clase en ella.
-- Solo totales: ni quién ha acertado ni cuánto lleva cada uno.
create function public.class_session_status(p_class uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.classes;
  hits integer;
  students integer;
begin
  if not public.can_read_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  select * into c from public.classes where id = p_class;
  select count(*)::integer into students from public.class_students where class_id = p_class;
  if c.session_started_at is null then
    return jsonb_build_object('active', false, 'students', students);
  end if;
  select count(*)::integer into hits
    from public.answers a
    join public.class_children cc on cc.child_id = a.child_id
   where cc.class_id = p_class
     and a.correct
     and a.created_at >= c.session_started_at
     and a.created_at <= c.session_ends_at;
  return jsonb_build_object(
    'active', now() < c.session_ends_at,
    'skill', c.session_skill,
    'minutes', c.session_minutes,
    'started_at', c.session_started_at,
    'ends_at', c.session_ends_at,
    'hits', hits,
    'students', students
  );
end;
$$;

-- Para el niño (cuenta del alumno de clase): si su clase tiene una sesión en marcha, qué habilidad y hasta cuándo.
-- Devuelve null si no hay. No dice nada de los demás.
create function public.my_class_session()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('skill', c.session_skill, 'ends_at', c.session_ends_at)
    from public.class_children cc
    join public.classes c on c.id = cc.class_id
   where cc.child_id = auth.uid()
     and c.session_started_at <= now()
     and c.session_ends_at > now();
$$;

revoke all on function public.start_class_session(uuid, text, int) from public, anon, authenticated;
revoke all on function public.stop_class_session(uuid) from public, anon, authenticated;
revoke all on function public.class_session_status(uuid) from public, anon, authenticated;
revoke all on function public.my_class_session() from public, anon, authenticated;
grant execute on function public.start_class_session(uuid, text, int) to authenticated;
grant execute on function public.stop_class_session(uuid) to authenticated;
grant execute on function public.class_session_status(uuid) to authenticated;
grant execute on function public.my_class_session() to authenticated;
