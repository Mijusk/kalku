begin;
select plan(11);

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

-- «Lo de esta semana» (revisión del 13 dic, cambio 4): una habilidad y hasta qué día.
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select is(public.class_week('b0000000-0000-0000-0000-000000000001'), null, 'sin elegir: nada');
select throws_ok($$ select public.set_class_week('b0000000-0000-0000-0000-000000000001', 'volar', current_date + 3) $$, 'P0001', 'invalid-week', 'habilidad que no existe');
select throws_ok($$ select public.set_class_week('b0000000-0000-0000-0000-000000000001', 'mult-3-4', current_date + 40) $$, 'P0001', 'invalid-week', 'más de 3 semanas');
select throws_ok($$ select public.set_class_week('b0000000-0000-0000-0000-000000000001', 'mult-3-4', current_date - 2) $$, 'P0001', 'invalid-week', 'un día que ya pasó');
select is(public.set_class_week('b0000000-0000-0000-0000-000000000001', 'mult-3-4', current_date + 4) ->> 'skill', 'mult-3-4', 'el docente elige lo de esta semana');
select is(public.class_week('b0000000-0000-0000-0000-000000000001') ->> 'skill', 'mult-3-4', 'y lo ve');

-- Otro docente, no.
select pg_temp.act('a0000000-0000-0000-0000-000000000003', true);
select throws_ok($$ select public.set_class_week('b0000000-0000-0000-0000-000000000001', 'mult-3-4', current_date + 2) $$, 'P0001', 'not-your-class', 'otro docente no lo cambia');

-- El niño de la clase lo sabe; el de otra clase, no.
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is(public.my_class_week() ->> 'skill', 'mult-3-4', 'el alumno sabe lo de esta semana');
select pg_temp.act('c0000000-0000-0000-0000-000000000003', false);
select is(public.my_class_week(), null, 'otra clase: nada');

-- Quitarlo.
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select is(public.set_class_week('b0000000-0000-0000-0000-000000000001', null, null) ->> 'skill', null, 'se quita');
select is(public.class_week('b0000000-0000-0000-0000-000000000001'), null, 'y ya no hay');

select * from finish();
rollback;
