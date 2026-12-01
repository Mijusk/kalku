begin;
select plan(16);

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

-- Respuestas: C1 dos aciertos y un fallo esta semana, C2 un acierto de hace 8 días (otra semana),
-- C3 (otra clase) y C9 (sin clase) aciertan.
insert into public.answers (child_id, skill, seed, given, correct, created_at) values
  ('c0000000-0000-0000-0000-000000000001', 'add-within-10', 's1', 1, true, now()),
  ('c0000000-0000-0000-0000-000000000001', 'add-within-10', 's2', 1, true, now()),
  ('c0000000-0000-0000-0000-000000000001', 'add-within-10', 's3', 1, false, now()),
  ('c0000000-0000-0000-0000-000000000002', 'add-within-10', 'old', 1, true, now() - interval '8 days'),
  ('c0000000-0000-0000-0000-000000000003', 'add-within-10', 'x1', 1, true, now()),
  ('c0000000-0000-0000-0000-000000000009', 'add-within-10', 'y1', 1, true, now());

create function pg_temp.act(uid text, adult boolean) returns void language plpgsql as $$
begin
  execute 'reset role';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'is_anonymous', not adult)::text, true);
end;
$$;
grant execute on function pg_temp.act(text, boolean) to public;

-- Viene apagado: el niño no ve nada y el docente sabe que está apagado.
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is(public.my_weekly_challenge(), null, 'apagado: el niño no ve nada');
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select is(public.class_weekly_challenge('b0000000-0000-0000-0000-000000000001'), '{"on": false, "students": 3}'::jsonb, 'apagado: el docente lo ve apagado');

-- Ni otro docente ni un niño pueden encenderlo ni verlo.
select pg_temp.act('a0000000-0000-0000-0000-000000000003', true);
select throws_ok($$ select public.set_weekly_challenge('b0000000-0000-0000-0000-000000000001', true) $$, 'P0001', 'not-your-class', 'otro docente no lo enciende');
select throws_ok($$ select public.class_weekly_challenge('b0000000-0000-0000-0000-000000000001') $$, 'P0001', 'not-your-class', 'ni lo ve');
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select throws_ok($$ select public.set_weekly_challenge('b0000000-0000-0000-0000-000000000001', true) $$, 'P0001', 'not-your-class', 'un niño no lo enciende');
select throws_ok($$ select public.class_weekly_challenge('b0000000-0000-0000-0000-000000000001') $$, 'P0001', 'not-your-class', 'ni ve el panel del docente');

-- El docente lo enciende.
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select lives_ok($$ select public.set_weekly_challenge('b0000000-0000-0000-0000-000000000001', true) $$, 'el docente lo enciende');
select is((public.class_weekly_challenge('b0000000-0000-0000-0000-000000000001') ->> 'hits')::int, 2, 'el docente ve el total: aciertos de esta semana de su clase');
select pg_temp.act('a0000000-0000-0000-0000-000000000001', true);
select is((public.class_weekly_challenge('b0000000-0000-0000-0000-000000000001') ->> 'hits')::int, 2, 'la dirección también');

-- El niño ve solo el total de su clase: ni fallos, ni otras semanas, ni otras clases, ni nada por niño.
select pg_temp.act('c0000000-0000-0000-0000-000000000002', false);
select is((public.my_weekly_challenge() ->> 'hits')::int, 2, 'el niño ve el total de su clase');
select is((public.my_weekly_challenge() ->> 'students')::int, 3, 'y cuántos son en la clase');
select is(
  (select array_agg(k order by k) from jsonb_object_keys(public.my_weekly_challenge()) k),
  array['hits', 'on', 'students', 'week_start'],
  'solo totales: nada por niño');
select pg_temp.act('c0000000-0000-0000-0000-000000000003', false);
select is(public.my_weekly_challenge(), null, 'otra clase con el reto apagado: nada');
select pg_temp.act('c0000000-0000-0000-0000-000000000009', false);
select is(public.my_weekly_challenge(), null, 'un niño sin clase: nada');

-- Se apaga y deja de verse.
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select public.set_weekly_challenge('b0000000-0000-0000-0000-000000000001', false);
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is(public.my_weekly_challenge(), null, 'apagado otra vez: el niño ya no lo ve');

-- La semana empieza el lunes a las 00:00 en Madrid.
reset role;
select is(extract(isodow from public.class_week_start() at time zone 'Europe/Madrid')::int, 1, 'la semana empieza en lunes (hora de Madrid)');

select * from finish();
rollback;
