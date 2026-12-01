begin;
select plan(7);

-- Docente T1 con su clase (alumna C1) y docente T2 sin relación.
insert into auth.users (id, aud, role, email, email_confirmed_at, is_anonymous) values
  ('a0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 't1@example.com', now(), false),
  ('a0000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 't2@example.com', now(), false);
insert into auth.users (id, aud, role, is_anonymous) values
  ('c0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', true);
insert into public.children (id, nickname) values ('c0000000-0000-0000-0000-000000000001', 'Aina');
insert into public.schools (id, name, join_code_hash) values ('50000000-0000-0000-0000-000000000001', 'Cole', repeat('a', 64));
insert into public.teachers (user_id, school_id, role) values
  ('a0000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', 'docente'),
  ('a0000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000001', 'docente');
insert into public.classes (id, teacher_id, name) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', '2A');
insert into public.class_children (child_id, class_id) values
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001');

create function pg_temp.act(uid text, adult boolean) returns void language plpgsql as $$
begin
  execute 'reset role';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'is_anonymous', not adult)::text, true);
end;
$$;
grant execute on function pg_temp.act(text, boolean) to public;

-- Otro docente no puede lanzarla.
select pg_temp.act('a0000000-0000-0000-0000-000000000003', true);
select throws_ok($$select public.start_class_exam('b0000000-0000-0000-0000-000000000001', 'bosque-decenas', 'tens-units')$$,
  'P0001', 'not-your-class', 'otro docente no lanza la prueba');

-- Su docente la lanza; una región rara se rechaza.
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select throws_ok($$select public.start_class_exam('b0000000-0000-0000-0000-000000000001', 'Bosque!', 'tens-units')$$,
  'P0001', 'invalid-session', 'una región rara se rechaza');
select lives_ok($$select public.start_class_exam('b0000000-0000-0000-0000-000000000001', 'bosque-decenas', 'tens-units')$$,
  'su docente lanza la prueba del Bosque');

-- La alumna ve la prueba en su rato de clase.
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is(public.my_class_session() ->> 'exam', 'bosque-decenas', 'la alumna sabe que hay prueba y de qué región');
select ok(public.my_class_session() ->> 'started_at' is not null, 'y cuándo empezó (para hacerla una vez)');

-- Un rato de clase normal ya no es prueba.
select pg_temp.act('a0000000-0000-0000-0000-000000000002', true);
select lives_ok($$select public.start_class_session('b0000000-0000-0000-0000-000000000001', 'add-within-10', 10)$$, 'empieza un rato normal');
select pg_temp.act('c0000000-0000-0000-0000-000000000001', false);
select is(public.my_class_session() ->> 'exam', null, 'el rato normal no es prueba');

select * from finish();
rollback;
