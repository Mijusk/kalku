-- Reto de clase de la semana (#128).
-- Un jefe de toda la clase por semana (de lunes a domingo, hora de Madrid). Cada acierto de un alumno de la
-- clase, en clase o en casa con su tarjeta, es un golpe. Solo se cuenta el total: nunca quién ni cuánto cada uno.
-- Viene apagado: lo enciende el docente para su clase.

alter table public.classes
  add column weekly_challenge boolean not null default false;

-- Lunes a las 00:00 de esta semana en Madrid.
create function public.class_week_start()
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select date_trunc('week', now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid';
$$;

-- Aciertos de toda la clase desde el lunes. Fallar no resta: solo se cuentan aciertos.
create function public.class_week_hits(p_class uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
    from public.answers a
    join public.class_children cc on cc.child_id = a.child_id
   where cc.class_id = p_class
     and a.correct
     and a.created_at >= public.class_week_start();
$$;

-- El docente (o la dirección del centro) lo enciende o lo apaga.
create function public.set_weekly_challenge(p_class uuid, p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_read_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  update public.classes set weekly_challenge = coalesce(p_on, false) where id = p_class;
end;
$$;

-- Para «Mis clases»: si está encendido y, entonces, el total de la semana. Solo totales.
create function public.class_weekly_challenge(p_class uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  is_on boolean;
  students integer;
begin
  if not public.can_read_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  select weekly_challenge into is_on from public.classes where id = p_class;
  select count(*)::integer into students from public.class_students where class_id = p_class;
  if not coalesce(is_on, false) then
    return jsonb_build_object('on', false, 'students', students);
  end if;
  return jsonb_build_object(
    'on', true,
    'students', students,
    'hits', public.class_week_hits(p_class),
    'week_start', (public.class_week_start() at time zone 'Europe/Madrid')::date
  );
end;
$$;

-- Para el niño: el total de su clase esta semana, solo si el docente lo ha encendido. Si no, null.
-- No dice nada de los demás niños.
create function public.my_weekly_challenge()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
           'on', true,
           'students', (select count(*)::integer from public.class_students s where s.class_id = c.id),
           'hits', public.class_week_hits(c.id),
           'week_start', (public.class_week_start() at time zone 'Europe/Madrid')::date
         )
    from public.class_children cc
    join public.classes c on c.id = cc.class_id
   where cc.child_id = auth.uid()
     and c.weekly_challenge;
$$;

revoke all on function public.class_week_start() from public, anon, authenticated;
revoke all on function public.class_week_hits(uuid) from public, anon, authenticated;
revoke all on function public.set_weekly_challenge(uuid, boolean) from public, anon, authenticated;
revoke all on function public.class_weekly_challenge(uuid) from public, anon, authenticated;
revoke all on function public.my_weekly_challenge() from public, anon, authenticated;
grant execute on function public.set_weekly_challenge(uuid, boolean) to authenticated;
grant execute on function public.class_weekly_challenge(uuid) to authenticated;
grant execute on function public.my_weekly_challenge() to authenticated;
