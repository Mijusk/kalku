-- Dividir (Lago del Reparto, #165): repartir por igual, con las tablas, con resto y problemas.
-- Mismos ids que SkillId en packages/exercises/src/types.ts (el test skillsDb.test.ts lo comprueba).
-- Se cambian las tres listas de habilidades: progreso, respuestas y rato de clase del docente.
alter table public.progress drop constraint progress_skill_check;
alter table public.progress add constraint progress_skill_check check (skill in (
  'add-within-10',
  'sub-within-10',
  'add-within-20-no-carry',
  'sub-within-20-no-borrow',
  'add-within-20-carry',
  'sub-within-20-borrow',
  'word-problems-within-10',
  'tens-units',
  'add-within-100-no-carry',
  'sub-within-100-no-borrow',
  'add-within-100-carry',
  'sub-within-100-borrow',
  'word-problems-within-100',
  'count-within-199',
  'compare-within-199',
  'money-within-50',
  'mult-2-5-10',
  'mult-3-4',
  'mult-6-7',
  'mult-8-9',
  'word-problems-mult',
  'div-share',
  'div-tables',
  'div-remainder',
  'word-problems-div'
));

alter table public.answers drop constraint answers_skill_check;
alter table public.answers add constraint answers_skill_check check (skill in (
  'add-within-10',
  'sub-within-10',
  'add-within-20-no-carry',
  'sub-within-20-no-borrow',
  'add-within-20-carry',
  'sub-within-20-borrow',
  'word-problems-within-10',
  'tens-units',
  'add-within-100-no-carry',
  'sub-within-100-no-borrow',
  'add-within-100-carry',
  'sub-within-100-borrow',
  'word-problems-within-100',
  'count-within-199',
  'compare-within-199',
  'money-within-50',
  'mult-2-5-10',
  'mult-3-4',
  'mult-6-7',
  'mult-8-9',
  'word-problems-mult',
  'div-share',
  'div-tables',
  'div-remainder',
  'word-problems-div'
));

alter table public.classes drop constraint classes_session_skill_check;
alter table public.classes add constraint classes_session_skill_check check (session_skill in (
  'add-within-10',
  'sub-within-10',
  'add-within-20-no-carry',
  'sub-within-20-no-borrow',
  'add-within-20-carry',
  'sub-within-20-borrow',
  'word-problems-within-10',
  'tens-units',
  'add-within-100-no-carry',
  'sub-within-100-no-borrow',
  'add-within-100-carry',
  'sub-within-100-borrow',
  'word-problems-within-100',
  'count-within-199',
  'compare-within-199',
  'money-within-50',
  'mult-2-5-10',
  'mult-3-4',
  'mult-6-7',
  'mult-8-9',
  'word-problems-mult',
  'div-share',
  'div-tables',
  'div-remainder',
  'word-problems-div'
));
