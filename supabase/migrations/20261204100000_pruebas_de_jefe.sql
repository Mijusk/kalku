-- El jefe como prueba de bloque (#136). Cada respuesta de la prueba lleva qué prueba es
-- (un uuid por intento), de qué región y qué número de pregunta. Así el informe del
-- docente sale de las mismas respuestas validadas en el servidor, sin datos nuevos del niño.
alter table public.answers
  add column exam_id uuid,
  add column exam_region text check (exam_region ~ '^[a-z0-9-]{1,40}$'),
  add column exam_index smallint check (exam_index between 0 and 31);

-- O las tres o ninguna.
alter table public.answers add constraint answers_exam_complete check (
  (exam_id is null and exam_region is null and exam_index is null)
  or (exam_id is not null and exam_region is not null and exam_index is not null)
);

-- Una pregunta de una prueba solo se responde una vez.
create unique index answers_exam_question_unique on public.answers (child_id, exam_id, exam_index) where exam_id is not null;

-- Igual que antes, leyendo también la marca de prueba (si no viene, queda nula).
create or replace function public.record_answers(p_child uuid, p_answers jsonb, p_progress jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  insert into public.answers (child_id, skill, seed, given, correct, hints_used, exam_id, exam_region, exam_index)
  select p_child, a.skill, a.seed, a.given, a.correct, a.hints_used, a.exam_id, a.exam_region, a.exam_index
  from jsonb_to_recordset(p_answers)
    as a(skill text, seed text, given integer, correct boolean, hints_used smallint, exam_id uuid, exam_region text, exam_index smallint);

  insert into public.progress (child_id, skill, mastery, attempts, correct, updated_at)
  select p_child, p.skill, p.mastery, p.attempts, p.correct, now()
  from jsonb_to_recordset(p_progress)
    as p(skill text, mastery numeric, attempts integer, correct integer)
  on conflict (child_id, skill) do update
    set mastery = excluded.mastery,
        attempts = excluded.attempts,
        correct = excluded.correct,
        updated_at = excluded.updated_at;
end;
$$;

revoke all on function public.record_answers(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.record_answers(uuid, jsonb, jsonb) to service_role;
