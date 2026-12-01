begin;
select plan(5);

-- Familia F1 (adulto P1) con Aina; adulto P2 con otra familia sin niños.
insert into auth.users (id, aud, role, email, email_confirmed_at, is_anonymous) values
  ('a0000000-0000-0000-0000-000000000011', 'authenticated', 'authenticated', 'p1@example.com', now(), false),
  ('a0000000-0000-0000-0000-000000000012', 'authenticated', 'authenticated', 'p2@example.com', now(), false);
insert into auth.users (id, aud, role, is_anonymous) values
  ('c0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', true);
insert into public.children (id, nickname) values ('c0000000-0000-0000-0000-000000000001', 'Aina');
insert into public.families (id, owner_id) values
  ('f0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000011'),
  ('f0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000012');
insert into public.family_children (child_id, family_id) values
  ('c0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001');

-- Aina: prueba del Bosque con 3 preguntas de decenas (1 a la primera) y una respuesta normal.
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

select pg_temp.act('a0000000-0000-0000-0000-000000000011', true);
select is((select questions from public.family_exams('c0000000-0000-0000-0000-000000000001')), 3, 'su familia ve las 3 preguntas de la prueba (no la respuesta normal)');
select is((select first_try from public.family_exams('c0000000-0000-0000-0000-000000000001')), 1, 'a la primera = acertada y sin pista');
select is((select region from public.family_exams('c0000000-0000-0000-0000-000000000001')), 'bosque-decenas', 'lleva la región');

-- Otra familia y el propio niño (cuenta anónima) no ven nada.
select pg_temp.act('a0000000-0000-0000-0000-000000000012', true);
select is((select count(*) from public.family_exams('c0000000-0000-0000-0000-000000000001')), 0::bigint, 'otra familia no ve nada');
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is((select count(*) from public.family_exams('c0000000-0000-0000-0000-000000000001')), 0::bigint, 'una cuenta de niño no ve nada');

select * from finish();
rollback;
