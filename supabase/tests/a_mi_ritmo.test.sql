begin;
select plan(12);

-- «A mi ritmo» (#262): un sí/no por alumno, que solo escribe su docente y que el niño lee de sí mismo.
insert into auth.users (id, aud, role, email, email_confirmed_at, is_anonymous) values
  ('a0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 't1@example.com', now(), false),
  ('a0000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 't2@example.com', now(), false);
insert into auth.users (id, aud, role, is_anonymous) values
  ('c0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', true),
  ('c0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', true);
insert into public.children (id, nickname) values
  ('c0000000-0000-0000-0000-000000000001', 'Zorro'),
  ('c0000000-0000-0000-0000-000000000002', 'Búho');
insert into public.classes (id, teacher_id, name) values
  ('c1000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', '3A');
insert into public.class_students (id, class_id, nickname, code_hash, code_hint, animal, child_id) values
  ('51000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'Zorro', repeat('1', 64), 'LU', 'fox', 'c0000000-0000-0000-0000-000000000001'),
  ('51000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', 'Búho', repeat('2', 64), 'SO', 'owl', 'c0000000-0000-0000-0000-000000000002');

create function pg_temp.act(uid text, adult boolean) returns void language plpgsql as $$
begin
  execute 'reset role';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'is_anonymous', not adult)::text, true);
end;
$$;
grant execute on function pg_temp.act(text, boolean) to public;

-- Empieza apagado.
reset role;
select is((select count(*) from public.class_students where own_pace), 0::bigint, 'empieza apagado para todos');

-- El docente lo enciende y lo ve en su lista.
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select lives_ok($$select public.set_student_own_pace('51000000-0000-0000-0000-000000000001', true)$$, 'el docente lo enciende');
select is((select own_pace from public.class_students where id = '51000000-0000-0000-0000-000000000001'), true, 'el docente lo ve en la fila del alumno');
select is((select own_pace from public.class_students where id = '51000000-0000-0000-0000-000000000002'), false, 'solo cambia ese alumno');

-- Otro docente, un niño o alguien sin sesión no lo tocan.
select pg_temp.act('a0000000-0000-0000-0000-000000000003', true);
select throws_ok($$select public.set_student_own_pace('51000000-0000-0000-0000-000000000002', true)$$, 'P0001', 'not-your-class', 'otro docente no lo enciende');
select pg_temp.act('c0000000-0000-0000-0000-000000000002', false);
select throws_ok($$select public.set_student_own_pace('51000000-0000-0000-0000-000000000002', true)$$, 'P0001', 'not-your-class', 'un niño no se lo enciende');
reset role;
set local role anon;
select ok(not has_function_privilege('anon', 'public.set_student_own_pace(uuid, boolean)', 'execute'), 'sin sesión no se puede llamar');
select ok(not has_function_privilege('anon', 'public.my_own_pace()', 'execute'), 'sin sesión no se lee');

-- Cada niño lee solo lo suyo.
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is(public.my_own_pace(), true, 'el niño con «a mi ritmo» lo lee');
select is((public.export_my_data() -> 'class_students' -> 0 ->> 'own_pace')::boolean, true, 'va en el export de sus datos');
select pg_temp.act('c0000000-0000-0000-0000-000000000002', false);
select is(public.my_own_pace(), false, 'otro niño de la clase no lo tiene');

-- Apagarlo.
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select public.set_student_own_pace('51000000-0000-0000-0000-000000000001', false);
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is(public.my_own_pace(), false, 'el docente lo apaga y el niño deja de tenerlo');

select * from finish();
rollback;
