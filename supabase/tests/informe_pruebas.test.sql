begin;
select plan(7);

-- Docente T1 con su clase (Aina con una prueba, Leo sin pruebas) y docente T2 con otra clase.
insert into auth.users (id, aud, role, email, email_confirmed_at, is_anonymous) values
  ('a0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 't1@example.com', now(), false),
  ('a0000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 't2@example.com', now(), false);
insert into auth.users (id, aud, role, is_anonymous) values
  ('c0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', true),
  ('c0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', true);
insert into public.children (id, nickname) values
  ('c0000000-0000-0000-0000-000000000001', 'Aina'),
  ('c0000000-0000-0000-0000-000000000002', 'Leo');
insert into public.schools (id, name, join_code_hash) values ('50000000-0000-0000-0000-000000000001', 'Cole', repeat('a', 64));
insert into public.teachers (user_id, school_id, role) values
  ('a0000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', 'docente'),
  ('a0000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000001', 'docente');
insert into public.classes (id, teacher_id, name) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', '2A'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', '2B');
insert into public.class_students (id, class_id, nickname, code_hash, code_hint, animal, child_id) values
  ('d0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'Aina', repeat('1', 64), 'LU', 'fox', 'c0000000-0000-0000-0000-000000000001'),
  ('d0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'Leo', repeat('2', 64), 'SO', 'owl', 'c0000000-0000-0000-0000-000000000002');

-- Aina: prueba del Bosque con 3 preguntas de decenas (1 a la primera, 1 con pista, 1 mal) y una respuesta normal.
insert into public.answers (child_id, skill, seed, given, correct, hints_used, exam_id, exam_region, exam_index) values
  ('c0000000-0000-0000-0000-000000000001', 'tens-units', '1', 1, true, 0, 'e0000000-0000-0000-0000-000000000001', 'bosque-decenas', 0),
  ('c0000000-0000-0000-0000-000000000001', 'tens-units', '2', 1, true, 1, 'e0000000-0000-0000-0000-000000000001', 'bosque-decenas', 1),
  ('c0000000-0000-0000-0000-000000000001', 'tens-units', '3', 1, false, 3, 'e0000000-0000-0000-0000-000000000001', 'bosque-decenas', 2);
insert into public.answers (child_id, skill, seed, given, correct) values
  ('c0000000-0000-0000-0000-000000000001', 'tens-units', '4', 1, true);

create function pg_temp.act(uid text, adult boolean) returns void language plpgsql as $$
begin
  execute 'reset role';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'is_anonymous', not adult)::text, true);
end;
$$;
grant execute on function pg_temp.act(text, boolean) to public;

select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select is((select count(distinct student_id) from public.class_exams('b0000000-0000-0000-0000-000000000001')), 2::bigint, 'el docente ve a sus 2 alumnos');
select is((select questions from public.class_exams('b0000000-0000-0000-0000-000000000001') where skill = 'tens-units'), 3, 'solo cuentan las respuestas de la prueba');
select is((select first_try from public.class_exams('b0000000-0000-0000-0000-000000000001') where skill = 'tens-units'), 1, 'a la primera = acertada y sin pista');
select is((select region from public.class_exams('b0000000-0000-0000-0000-000000000001') where skill = 'tens-units'), 'bosque-decenas', 'lleva la región');
select is((select exam_id from public.class_exams('b0000000-0000-0000-0000-000000000001') where nickname = 'Leo'), null, 'un alumno sin pruebas sale sin prueba');

-- Otro docente no ve nada de esa clase; un niño tampoco.
select pg_temp.act('a0000000-0000-0000-0000-000000000003', true);
select is((select count(*) from public.class_exams('b0000000-0000-0000-0000-000000000001')), 0::bigint, 'otro docente no ve la clase');
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is((select count(*) from public.class_exams('b0000000-0000-0000-0000-000000000001')), 0::bigint, 'un niño no ve la clase');

select * from finish();
rollback;
