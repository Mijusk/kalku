-- Informe del currículo para la familia (decisión de Luis del 1 dic 2026: la familia ve el resultado de su
-- hijo por bloque y criterio). Lo mismo que `class_exams` del docente, pero de un solo niño y solo para el
-- adulto de su familia: por prueba (del jefe o de clase) y habilidad, cuántas preguntas y cuántas acertó a la
-- primera sin pista. Nunca las respuestas sueltas. De otro niño no devuelve nada.
create function public.family_exams(p_child uuid)
returns table (exam_id uuid, region text, taken_at timestamptz, skill text, questions integer, first_try integer)
language sql
stable
security definer
set search_path = ''
as $$
  with per_skill as (
    select a.exam_id, a.exam_region, a.skill,
           count(a.id)::integer as questions,
           (count(a.id) filter (where a.correct and a.hints_used = 0))::integer as first_try,
           min(a.created_at) as first_at
      from public.answers a
     where a.child_id = p_child
       and a.exam_id is not null
       and public.is_adult()
       and exists (
         select 1 from public.family_children fc
           join public.families f on f.id = fc.family_id
          where fc.child_id = p_child and f.owner_id = auth.uid()
       )
     group by a.exam_id, a.exam_region, a.skill
  )
  select exam_id, exam_region, min(first_at) over (partition by exam_id), skill, questions, first_try
    from per_skill
   order by exam_id, skill;
$$;

revoke all on function public.family_exams(uuid) from public, anon, authenticated;
grant execute on function public.family_exams(uuid) to authenticated;
