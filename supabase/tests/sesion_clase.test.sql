begin;
select plan(18);

-- Adultos: D1 (dirección del centro de T1), T1 y T2 (docentes). Niños C1 y C2 (clase de T1), C3 (clase de T2), C9 (sin clase).
insert into auth.users (id, aud, role, email, email_confirmed_at, is_anonymous) values
  ('a0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'd1@example.com', now(), false),
  ('a0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 't1@example.com', now(), false),
  ('a0000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 't2@example.com', now(), false);
insert into auth.users (id, aud, role, is_anonymous)
select ('c0000000-0000-0000-0000-00000000000' || n)::uuid, 'authenticated', 'authenticated', true from generate_series(1, 9) n;
insert into public.children (id, nickname)
select ('c0000000-0000-0000-0000-00000000000' || n)::uuid, 'Niño ' || n from generate_series(1, 9) n;
insert into public.schools (id, name, join_code_hash) values ('50000000-0000-0000-0000-000000000001', 'Cole', repeat('a', 64));
insert into public.teachers (user_id, school_id, role) values
  ('a0000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'director'),
  ('a0000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', 'docente');
insert into public.classes (id, teacher_id, name) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', '3A'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', '4B');
insert into public.class_students (id, class_id, nickname, code_hash, code_hint, animal, child_id) values
  ('d0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'Zoe', repeat('1', 64), 'LU', 'fox', 'c0000000-0000-0000-0000-000000000001'),
  ('d0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'Ana', repeat('2', 64), 'SO', 'owl', 'c0000000-0000-0000-0000-000000000002'),
  ('d0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'Leo', repeat('3', 64), 'MA', 'frog', null),
  ('d0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000002', 'Otro', repeat('4', 64), 'PA', 'whale', 'c0000000-0000-0000-0000-000000000003');
insert into public.class_children (child_id, class_id) values
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001'),
  ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001'),
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002');

create function pg_temp.act(uid text, adult boolean) returns void language plpgsql as $$
begin
  execute 'reset role';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'is_anonymous', not adult)::text, true);
end;
$$;
grant execute on function pg_temp.act(text, boolean) to public;

-- Sin sesión, la pizarra solo sabe cuántos alumnos tiene la clase.
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select is(public.class_session_status('b0000000-0000-0000-0000-000000000001'), '{"active": false, "students": 3}'::jsonb, 'sin sesión: apagada y cuántos alumnos');

-- Solo valen 10, 15 o 20 minutos y una habilidad del currículo.
select throws_ok($$ select public.start_class_session('b0000000-0000-0000-0000-000000000001', 'add-within-10', 7) $$, 'P0001', 'invalid-session', 'minutos que no valen');
select throws_ok($$ select public.start_class_session('b0000000-0000-0000-0000-000000000001', 'volar', 10) $$, 'P0001', 'invalid-session', 'habilidad que no existe');

-- El docente empieza la sesión de su clase.
select ok((public.start_class_session('b0000000-0000-0000-0000-000000000001', 'add-within-20-carry', 15) ->> 'ends_at') is not null, 'el docente empieza la sesión');

-- Respuestas: C1 dos aciertos y un fallo, C2 un acierto de antes de la sesión, C3 (otra clase) y C9 (sin clase) aciertan.
reset role;
insert into public.answers (child_id, skill, seed, given, correct, created_at) values
  ('c0000000-0000-0000-0000-000000000001', 'add-within-20-carry', 's1', 1, true, now()),
  ('c0000000-0000-0000-0000-000000000001', 'add-within-20-carry', 's2', 1, true, now() + interval '2 minutes'),
  ('c0000000-0000-0000-0000-000000000001', 'add-within-20-carry', 's3', 1, false, now() + interval '3 minutes'),
  ('c0000000-0000-0000-0000-000000000002', 'add-within-20-carry', 'old', 1, true, now() - interval '1 hour'),
  ('c0000000-0000-0000-0000-000000000003', 'add-within-20-carry', 'x1', 1, true, now()),
  ('c0000000-0000-0000-0000-000000000009', 'add-within-20-carry', 'y1', 1, true, now());

select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select is((public.class_session_status('b0000000-0000-0000-0000-000000000001') ->> 'hits')::int, 2, 'cuenta solo los aciertos de la clase durante la sesión');
select is((public.class_session_status('b0000000-0000-0000-0000-000000000001') ->> 'active')::boolean, true, 'la sesión está en marcha');
select is((public.class_session_status('b0000000-0000-0000-0000-000000000001') ->> 'skill'), 'add-within-20-carry', 'con la habilidad elegida');
select is(
  (select array_agg(k order by k) from jsonb_object_keys(public.class_session_status('b0000000-0000-0000-0000-000000000001')) k),
  array['active', 'ends_at', 'hits', 'minutes', 'skill', 'started_at', 'students'],
  'solo totales: nada por niño');

-- La dirección también lo ve; otro docente no puede ni verlo ni empezarlo.
select pg_temp.act('a0000000-0000-0000-0000-000000000001', true);
select is((public.class_session_status('b0000000-0000-0000-0000-000000000001') ->> 'hits')::int, 2, 'la dirección ve el total');
select pg_temp.act('a0000000-0000-0000-0000-000000000003', true);
select throws_ok($$ select public.class_session_status('b0000000-0000-0000-0000-000000000001') $$, 'P0001', 'not-your-class', 'otro docente no ve el total');
select throws_ok($$ select public.start_class_session('b0000000-0000-0000-0000-000000000001', 'add-within-10', 10) $$, 'P0001', 'not-your-class', 'ni empieza la sesión');

-- El niño de la clase sabe qué toca y hasta cuándo; los demás, nada.
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is(public.my_class_session() ->> 'skill', 'add-within-20-carry', 'el alumno sabe la habilidad de la sesión');
select throws_ok($$ select public.class_session_status('b0000000-0000-0000-0000-000000000001') $$, 'P0001', 'not-your-class', 'un niño no ve el total de la pizarra');
select throws_ok($$ select public.start_class_session('b0000000-0000-0000-0000-000000000001', 'add-within-10', 10) $$, 'P0001', 'not-your-class', 'ni empieza una sesión');
select pg_temp.act('c0000000-0000-0000-0000-000000000003', false);
select is(public.my_class_session(), null, 'otra clase sin sesión: nada');
select pg_temp.act('c0000000-0000-0000-0000-000000000009', false);
select is(public.my_class_session(), null, 'un niño sin clase: nada');

-- El docente la termina: ya no está en marcha y los niños vuelven a jugar lo suyo.
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select public.stop_class_session('b0000000-0000-0000-0000-000000000001');
select is((public.class_session_status('b0000000-0000-0000-0000-000000000001') ->> 'active')::boolean, false, 'terminada');
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is(public.my_class_session(), null, 'el alumno ya no tiene sesión');

select * from finish();
rollback;
