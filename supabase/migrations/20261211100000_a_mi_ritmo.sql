-- «A mi ritmo» (#262, corrección 17 del debate de cuatro): el docente lo enciende en la fila del
-- alumno del panel. Datos mínimos: solo un sí/no, sin motivo ni diagnóstico. El niño lo lee con
-- `my_own_pace()` desde su aparato; la familia lo enciende en «Para adultos» y va en la partida.

alter table public.class_students add column own_pace boolean not null default false;

-- El docente lo ve en la lista de su clase (como las demás columnas, nunca el hash).
grant select (own_pace) on public.class_students to authenticated;

-- Encender o apagar «a mi ritmo» de un alumno: solo quien creó la clase.
create function public.set_student_own_pace(p_student uuid, p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid;
begin
  select class_id into cid from public.class_students where id = p_student;
  if cid is null or not public.owns_class(cid) then
    raise exception 'not-your-class' using errcode = 'P0001';
  end if;
  update public.class_students set own_pace = coalesce(p_on, false) where id = p_student;
end;
$$;

revoke all on function public.set_student_own_pace(uuid, boolean) from public, anon, authenticated;
grant execute on function public.set_student_own_pace(uuid, boolean) to authenticated;

-- Para el niño: ¿algún docente le ha puesto «a mi ritmo»? Solo un sí/no de sí mismo.
create function public.my_own_pace()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.class_students cs where cs.child_id = auth.uid() and cs.own_pace);
$$;

revoke all on function public.my_own_pace() from public, anon, authenticated;
grant execute on function public.my_own_pace() to authenticated;

-- El export del niño (RGPD) incluye también el interruptor: es un dato suyo.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Sin sesión' using errcode = '28000';
  end if;
  return jsonb_build_object(
    'exported_at', now(),
    'children', coalesce((select jsonb_agg(to_jsonb(c)) from public.children c where c.id = uid), '[]'::jsonb),
    'progress', coalesce((select jsonb_agg(to_jsonb(p) order by p.skill) from public.progress p where p.child_id = uid), '[]'::jsonb),
    'answers', coalesce((select jsonb_agg(to_jsonb(a) order by a.id) from public.answers a where a.child_id = uid), '[]'::jsonb),
    'family_children', coalesce((select jsonb_agg(to_jsonb(fc)) from public.family_children fc where fc.child_id = uid), '[]'::jsonb),
    'link_codes', coalesce((select jsonb_agg(jsonb_build_object('created_at', lc.created_at, 'expires_at', lc.expires_at)) from public.link_codes lc where lc.child_id = uid), '[]'::jsonb),
    'parental_consents', coalesce((select jsonb_agg(jsonb_build_object('child_id', pc.child_id, 'policy_version', pc.policy_version, 'consented_at', pc.consented_at)) from public.parental_consents pc where pc.child_id = uid), '[]'::jsonb),
    'class_children', coalesce((select jsonb_agg(to_jsonb(cc)) from public.class_children cc where cc.child_id = uid), '[]'::jsonb),
    'class_students', coalesce((select jsonb_agg(jsonb_build_object('class_id', cs.class_id, 'nickname', cs.nickname, 'animal', cs.animal, 'own_pace', cs.own_pace, 'created_at', cs.created_at)) from public.class_students cs where cs.child_id = uid), '[]'::jsonb)
  );
end;
$$;
