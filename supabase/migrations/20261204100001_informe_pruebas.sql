-- Informe por criterio para el docente (#137). Por alumno y prueba de jefe: la región, cuándo se
-- hizo y, por habilidad, cuántas preguntas y cuántas acertó a la primera (sin pista). Solo números
-- agregados: el docente sigue sin ver las respuestas sueltas. Un alumno sin pruebas sale con
-- `exam_id` nulo para que no desaparezca de la lista. Lee quien lee la clase (`can_read_class`).
create function public.class_exams(p_class uuid)
returns table (student_id uuid, nickname text, exam_id uuid, region text, taken_at timestamptz, skill text, questions integer, first_try integer)
language sql
stable
security definer
set search_path = ''
as $$
  with per_skill as (
    select s.id as sid, s.nickname, s.created_at as since, a.exam_id, a.exam_region, a.skill,
           count(a.id)::integer as questions,
           (count(a.id) filter (where a.correct and a.hints_used = 0))::integer as first_try,
           min(a.created_at) as first_at
      from public.class_students s
      left join public.answers a on a.child_id = s.child_id and a.exam_id is not null
     where s.class_id = p_class
       and public.can_read_class(p_class)
     group by s.id, s.nickname, s.created_at, a.exam_id, a.exam_region, a.skill
  )
  select sid, nickname, exam_id, exam_region, min(first_at) over (partition by sid, exam_id), skill, questions, first_try
    from per_skill
   order by nickname, since, exam_id, skill;
$$;

revoke all on function public.class_exams(uuid) from public, anon, authenticated;
grant execute on function public.class_exams(uuid) to authenticated;
