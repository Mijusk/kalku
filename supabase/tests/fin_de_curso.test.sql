-- Fin de curso (#156) y registro de accesos (#157).
begin;
select plan(33);

-- Adultos: D (dirección del centro 1), T (docente del centro 1), O (dirección del centro 2), F (familia).
insert into auth.users (id, aud, role, email, email_confirmed_at, is_anonymous) values
  ('a1000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'd@example.com', now(), false),
  ('a1000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 't@example.com', now(), false),
  ('a1000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'o@example.com', now(), false),
  ('a1000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated', 'f@example.com', now(), false);
-- Niños: k1 y k2 en la clase A (k2 además en una familia), k3 en la clase B (de D), k4 en la clase Z del otro centro.
insert into auth.users (id, aud, role, is_anonymous)
select ('c1000000-0000-0000-0000-00000000000' || n)::uuid, 'authenticated', 'authenticated', true from generate_series(1, 4) n;
insert into public.children (id, nickname)
select id, 'Niño ' || right(id::text, 1) from auth.users where is_anonymous and id::text like 'c1%';
insert into public.progress (child_id, skill, mastery, attempts, correct) values
  ('c1000000-0000-0000-0000-000000000001', 'add-within-10', 40, 5, 4),
  ('c1000000-0000-0000-0000-000000000002', 'add-within-10', 70, 9, 8);
insert into public.answers (child_id, skill, seed, given, correct) values
  ('c1000000-0000-0000-0000-000000000001', 'add-within-10', '1', 7, true);

insert into public.schools (id, name, join_code_hash) values
  ('5c000000-0000-0000-0000-000000000001', 'Cole Uno', repeat('1', 64)),
  ('5c000000-0000-0000-0000-000000000002', 'Cole Dos', repeat('2', 64));
insert into public.teachers (user_id, school_id, role) values
  ('a1000000-0000-0000-0000-000000000001', '5c000000-0000-0000-0000-000000000001', 'director'),
  ('a1000000-0000-0000-0000-000000000002', '5c000000-0000-0000-0000-000000000001', 'docente'),
  ('a1000000-0000-0000-0000-000000000003', '5c000000-0000-0000-0000-000000000002', 'director');
insert into public.classes (id, teacher_id, name) values
  ('cb000000-0000-0000-0000-00000000000a', 'a1000000-0000-0000-0000-000000000002', 'A'),
  ('cb000000-0000-0000-0000-00000000000b', 'a1000000-0000-0000-0000-000000000001', 'B'),
  ('cb000000-0000-0000-0000-00000000000f', 'a1000000-0000-0000-0000-000000000003', 'Z');
insert into public.class_students (class_id, nickname, code_hash, code_hint, animal, child_id) values
  ('cb000000-0000-0000-0000-00000000000a', 'Uno', repeat('a', 64), 'AB', 'fox', 'c1000000-0000-0000-0000-000000000001'),
  ('cb000000-0000-0000-0000-00000000000a', 'Dos', repeat('b', 64), 'CD', 'owl', 'c1000000-0000-0000-0000-000000000002'),
  ('cb000000-0000-0000-0000-00000000000a', 'Sin entrar', repeat('c', 64), 'EF', 'frog', null),
  ('cb000000-0000-0000-0000-00000000000b', 'Tres', repeat('d', 64), 'GH', 'fox', 'c1000000-0000-0000-0000-000000000003'),
  ('cb000000-0000-0000-0000-00000000000f', 'Cuatro', repeat('e', 64), 'JK', 'fox', 'c1000000-0000-0000-0000-000000000004');
insert into public.class_children (child_id, class_id) values
  ('c1000000-0000-0000-0000-000000000001', 'cb000000-0000-0000-0000-00000000000a'),
  ('c1000000-0000-0000-0000-000000000002', 'cb000000-0000-0000-0000-00000000000a'),
  ('c1000000-0000-0000-0000-000000000003', 'cb000000-0000-0000-0000-00000000000b'),
  ('c1000000-0000-0000-0000-000000000004', 'cb000000-0000-0000-0000-00000000000f');
insert into public.families (id, owner_id) values ('fa000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000004');
insert into public.family_children (child_id, family_id) values ('c1000000-0000-0000-0000-000000000002', 'fa000000-0000-0000-0000-000000000001');

create function pg_temp.act(uid text, adult boolean) returns void language plpgsql as $$
begin
  execute 'reset role';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'is_anonymous', not adult)::text, true);
end;
$$;
grant execute on function pg_temp.act(text, boolean) to public;

-- Sin sesión, nada.
set local role anon;
select throws_ok($$select public.export_class('cb000000-0000-0000-0000-00000000000a')$$, '42501', null, 'anon no exporta');
select throws_ok($$select public.end_class('cb000000-0000-0000-0000-00000000000a')$$, '42501', null, 'anon no borra clases');
select throws_ok($$select public.delete_school_data()$$, '42501', null, 'anon no borra centros');
select throws_ok($$select * from public.my_access_log()$$, '42501', null, 'anon no lee el registro');

-- Un niño (anónimo) no hace nada de esto.
select pg_temp.act('c1000000-0000-0000-0000-000000000001', false);
select throws_ok($$select public.export_class('cb000000-0000-0000-0000-00000000000a')$$, 'P0001', 'not-your-class', 'un niño no exporta su clase');
select throws_ok($$select public.log_adult_access('panel_open')$$, '42501', 'not-adult', 'un niño no genera registro');

-- El otro centro no toca la clase A.
select pg_temp.act('a1000000-0000-0000-0000-000000000003', true);
select throws_ok($$select public.export_class('cb000000-0000-0000-0000-00000000000a')$$, 'P0001', 'not-your-class', 'otra dirección no exporta la clase');
select throws_ok($$select public.end_class('cb000000-0000-0000-0000-00000000000a')$$, 'P0001', 'not-your-class', 'otra dirección no borra la clase');

-- El docente: exporta su clase (apodos y números, nada de respuestas ni ids de niños).
select pg_temp.act('a1000000-0000-0000-0000-000000000002', true);
select throws_ok($$select public.export_class('cb000000-0000-0000-0000-00000000000b')$$, 'P0001', 'not-your-class', 'un docente no exporta la clase de otro');
select throws_ok($$select public.delete_school_data()$$, 'P0001', 'not-director', 'un docente no borra el centro');
select throws_ok($$select public.log_adult_access('class_end')$$, 'P0001', 'invalid-action', 'el panel no puede apuntar acciones del servidor');
select lives_ok($$select public.log_adult_access('panel_open')$$, 'el docente apunta que entra al panel');
select lives_ok($$select public.log_adult_access('panel_open')$$, 'entrar otra vez en menos de una hora no falla');
select lives_ok($$select public.log_adult_access('report_view', 'cb000000-0000-0000-0000-00000000000a')$$, 'el docente apunta que ve el progreso');
create temp table export_a as select public.export_class('cb000000-0000-0000-0000-00000000000a') as d;
select is((select jsonb_array_length(d -> 'students') from export_a), 3, 'el export lleva los tres alumnos');
select is((select d -> 'students' -> 0 -> 'progress' -> 0 ->> 'mastery' from export_a), '40', 'el export lleva el dominio');
select ok((select d::text not like '%c1000000%' and d::text not like '%seed%' from export_a), 'el export no lleva ids de niños ni respuestas');

-- Termina el curso de la clase A: k1 se borra entero; k2 sigue (es de una familia) pero sin clase.
create temp table end_a as select public.end_class('cb000000-0000-0000-0000-00000000000a') as d;
select is((select d ->> 'students' from end_a), '3', 'justificante: tres alumnos');
select is((select d ->> 'deleted_accounts' from end_a), '1', 'justificante: una cuenta borrada');
select is((select d ->> 'kept_family_accounts' from end_a), '1', 'justificante: una cuenta de familia se queda');

reset role;
select is((select count(*) from auth.users where id = 'c1000000-0000-0000-0000-000000000001')
        + (select count(*) from public.progress where child_id = 'c1000000-0000-0000-0000-000000000001')
        + (select count(*) from public.answers where child_id = 'c1000000-0000-0000-0000-000000000001'), 0::bigint,
  'del alumno sin familia no queda nada');
select is((select count(*) from public.children where id = 'c1000000-0000-0000-0000-000000000002'), 1::bigint, 'el alumno de una familia sigue');
select is((select count(*) from public.class_children where child_id = 'c1000000-0000-0000-0000-000000000002'), 0::bigint, 'pero ya no está en la clase');
select is((select count(*) from public.classes where id = 'cb000000-0000-0000-0000-00000000000a')
        + (select count(*) from public.class_students where class_id = 'cb000000-0000-0000-0000-00000000000a'), 0::bigint, 'la clase y su lista ya no existen');

-- El registro: el docente ve lo suyo (una entrada al panel, ver progreso, exportar y terminar).
select pg_temp.act('a1000000-0000-0000-0000-000000000002', true);
select is((select count(*) from public.my_access_log()), 4::bigint, 'el docente ve sus cuatro apuntes');

-- La dirección borra el centro: la clase B y su alumno desaparecen; el otro centro sigue igual.
select pg_temp.act('a1000000-0000-0000-0000-000000000001', true);
select is((select count(*) from public.my_access_log() where not is_me), 4::bigint, 'la dirección ve los apuntes de su docente');
create temp table del_s as select public.delete_school_data() as d;
select is((select d ->> 'classes' from del_s), '1', 'justificante del centro: una clase');

reset role;
select is((select count(*) from public.schools where id = '5c000000-0000-0000-0000-000000000001')
        + (select count(*) from auth.users where id = 'c1000000-0000-0000-0000-000000000003'), 0::bigint, 'el centro y su alumno ya no existen');
select is((select count(*) from public.class_students where class_id = 'cb000000-0000-0000-0000-00000000000f'), 1::bigint, 'el otro centro sigue intacto');
select is((select count(*) from public.adult_access_log where action = 'school_delete' and school_id = '5c000000-0000-0000-0000-000000000001'), 1::bigint,
  'el borrado del centro queda en el registro');
select ok(not exists (select 1 from public.adult_access_log where user_id::text like 'c1%'), 'los niños nunca generan registro');

-- Purga de 12 meses: solo alumnos de clase sin familia. k4 (clase Z) lleva 13 meses sin jugar.
update public.children set last_active_at = now() - interval '13 months' where id = 'c1000000-0000-0000-0000-000000000004';
update public.children set last_active_at = now() - interval '13 months' where id = 'c1000000-0000-0000-0000-000000000002';
select is(public.purge_inactive_class_children(), 1, 'se borra el alumno de clase inactivo');
select is((select count(*) from public.children where id = 'c1000000-0000-0000-0000-000000000002'), 1::bigint, 'el de una familia no se toca aunque lleve un año sin jugar');

select * from finish();
rollback;
