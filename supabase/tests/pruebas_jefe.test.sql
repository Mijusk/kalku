begin;
select plan(5);

-- Prueba del jefe (#136): las respuestas llevan la marca de prueba y se guardan una sola vez.
insert into auth.users (id, aud, role, is_anonymous)
values ('11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated', true);
insert into public.children (id, nickname) values ('11111111-1111-1111-1111-111111111111', 'Aina');

set local role service_role;
select lives_ok(
  $$select public.record_answers('11111111-1111-1111-1111-111111111111',
    '[{"skill":"tens-units","seed":"10","given":4,"correct":true,"hints_used":0,"exam_id":"0b6c9a52-3f1e-4d2a-9c7b-1e2f3a4b5c6d","exam_region":"bosque-decenas","exam_index":0},
      {"skill":"add-within-10","seed":"11","given":4,"correct":true,"hints_used":0}]',
    '[]')$$,
  'guarda una respuesta de prueba y otra normal');
select throws_ok(
  $$select public.record_answers('11111111-1111-1111-1111-111111111111',
    '[{"skill":"tens-units","seed":"12","given":4,"correct":true,"hints_used":0,"exam_id":"0b6c9a52-3f1e-4d2a-9c7b-1e2f3a4b5c6d","exam_region":"bosque-decenas","exam_index":0}]',
    '[]')$$,
  '23505', null, 'la misma pregunta de la misma prueba no se guarda dos veces');
select throws_ok(
  $$select public.record_answers('11111111-1111-1111-1111-111111111111',
    '[{"skill":"tens-units","seed":"13","given":4,"correct":true,"hints_used":0,"exam_id":"0b6c9a52-3f1e-4d2a-9c7b-1e2f3a4b5c6d"}]',
    '[]')$$,
  '23514', null, 'una marca de prueba a medias se rechaza');
reset role;

select is((select exam_region from public.answers where seed = '10'), 'bosque-decenas', 'la región de la prueba queda guardada');
select is((select exam_id from public.answers where seed = '11'), null, 'una respuesta normal no lleva marca');

select * from finish();
rollback;
