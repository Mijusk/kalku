-- Prueba de clase (decisión de Luis del 1 dic 2026). El docente lanza la prueba de una región para toda
-- la clase durante 20 minutos. Reutiliza el rato de clase (#127): mientras dura, el siguiente combate de
-- cada alumno empieza con la prueba de esa región, igual que la del jefe (#136), y su resultado sale en el
-- informe por criterio (#137). La prueba es la misma para todos: el docente la elige a sabiendas.
alter table public.classes
  add column session_exam text check (session_exam ~ '^[a-z0-9-]{1,40}$');

-- Un rato de clase normal ya no es una prueba.
create or replace function public.start_class_session(p_class uuid, p_skill text, p_minutes int)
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
       set session_skill = p_skill, session_minutes = p_minutes, session_started_at = now_, session_ends_at = ends, session_exam = null
     where id = p_class;
  exception
    when check_violation then
      raise exception 'invalid-session' using errcode = 'P0001';
  end;
  return jsonb_build_object('started_at', now_, 'ends_at', ends);
end;
$$;

-- Lanza la prueba de una región durante 20 minutos. `p_skill` es una habilidad de esa región: la que
-- juegan los que ya la han hecho mientras dura el rato (el servidor no sabe qué hay en cada región).
create function public.start_class_exam(p_class uuid, p_region text, p_skill text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  now_ timestamptz := now();
  ends timestamptz := now() + interval '20 minutes';
begin
  if not public.can_read_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  if p_region is null or p_skill is null then
    raise exception 'invalid-session' using errcode = 'P0001';
  end if;
  begin
    update public.classes
       set session_skill = p_skill, session_minutes = 20, session_started_at = now_, session_ends_at = ends, session_exam = p_region
     where id = p_class;
  exception
    when check_violation then
      raise exception 'invalid-session' using errcode = 'P0001';
  end;
  return jsonb_build_object('started_at', now_, 'ends_at', ends);
end;
$$;

-- Para el niño: también si el rato es una prueba, de qué región y cuándo empezó (para hacerla una sola vez).
create or replace function public.my_class_session()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('skill', c.session_skill, 'ends_at', c.session_ends_at, 'exam', c.session_exam, 'started_at', c.session_started_at)
    from public.class_children cc
    join public.classes c on c.id = cc.class_id
   where cc.child_id = auth.uid()
     and c.session_started_at <= now()
     and c.session_ends_at > now();
$$;

revoke all on function public.start_class_exam(uuid, text, text) from public, anon, authenticated;
grant execute on function public.start_class_exam(uuid, text, text) to authenticated;
revoke all on function public.my_class_session() from public, anon, authenticated;
grant execute on function public.my_class_session() to authenticated;
