-- «Lo de esta semana» (revisión con niños simulados del 13 dic 2026, cambio 4 del comité).
-- El docente elige una habilidad (la unidad que trabaja en clase) y hasta qué día. Mientras dura,
-- esa habilidad lleva la mezcla del niño (en vez de «lo que aprende»), siempre a su nivel: si aún
-- no la tiene abierta, sigue con la suya. No obliga como el rato de clase: es lo que más sale.
-- Datos: solo la habilidad y la fecha, de la clase; nada por niño.

alter table public.classes
  add column week_skill text,
  add column week_ends_at timestamptz;

alter table public.classes add constraint classes_week_skill_check check (week_skill is null or week_skill in (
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
  'word-problems-within-100',
  'count-within-199',
  'compare-within-199',
  'money-within-50',
  'mult-2-5-10',
  'mult-3-4',
  'mult-6-7',
  'mult-8-9',
  'word-problems-mult',
  'div-share',
  'div-tables',
  'div-remainder',
  'word-problems-div'
));

-- Elegir (o quitar, con p_skill null) lo de esta semana. Solo quien lee la clase: su docente y la dirección.
-- p_ends: el último día (incluido), de hoy a 3 semanas. Acaba al terminar ese día en Madrid.
create function public.set_class_week(p_class uuid, p_skill text, p_ends date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  ends timestamptz;
  today date := (now() at time zone 'Europe/Madrid')::date;
begin
  if not public.can_read_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  if p_skill is null then
    update public.classes set week_skill = null, week_ends_at = null where id = p_class;
    return jsonb_build_object('skill', null, 'ends_at', null);
  end if;
  if p_ends is null or p_ends < today or p_ends > today + 21 then
    raise exception 'invalid-week' using errcode = 'P0001';
  end if;
  ends := ((p_ends + 1)::timestamp at time zone 'Europe/Madrid');
  begin
    update public.classes set week_skill = p_skill, week_ends_at = ends where id = p_class;
  exception
    when check_violation then
      raise exception 'invalid-week' using errcode = 'P0001';
  end;
  return jsonb_build_object('skill', p_skill, 'ends_at', ends);
end;
$$;

-- Para el docente: lo de esta semana de su clase (null si no hay o ya acabó).
create function public.class_week(p_class uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.classes;
begin
  if not public.can_read_class(p_class) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  select * into c from public.classes where id = p_class;
  if c.week_skill is null or c.week_ends_at <= now() then
    return null;
  end if;
  return jsonb_build_object('skill', c.week_skill, 'ends_at', c.week_ends_at);
end;
$$;

-- Para el niño (cuenta del alumno de clase): lo de esta semana de su clase, si sigue. Nada de los demás.
create function public.my_class_week()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('skill', c.week_skill, 'ends_at', c.week_ends_at)
    from public.class_children cc
    join public.classes c on c.id = cc.class_id
   where cc.child_id = auth.uid()
     and c.week_skill is not null
     and c.week_ends_at > now()
   limit 1;
$$;

revoke all on function public.set_class_week(uuid, text, date) from public, anon, authenticated;
revoke all on function public.class_week(uuid) from public, anon, authenticated;
revoke all on function public.my_class_week() from public, anon, authenticated;
grant execute on function public.set_class_week(uuid, text, date) to authenticated;
grant execute on function public.class_week(uuid) to authenticated;
grant execute on function public.my_class_week() to authenticated;
