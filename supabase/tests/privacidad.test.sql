begin;
select plan(9);

-- Si alguien añade una columna, este test falla y hay que decidirlo a propósito
-- (regla 5: nada de nombre real, correo ni ubicación).
select columns_are('public', 'children', array['id', 'nickname', 'created_at', 'extra', 'last_active_at'],
  'children solo guarda id, apodo, fecha, última actividad y el progreso extra (sin datos personales)');
select columns_are('public', 'progress',
  array['child_id', 'skill', 'mastery', 'attempts', 'correct', 'updated_at'],
  'progress solo guarda el dominio por habilidad');
select columns_are('public', 'answers',
  array['id', 'child_id', 'skill', 'seed', 'given', 'correct', 'hints_used', 'created_at', 'exam_id', 'exam_region', 'exam_index'],
  'answers solo guarda la respuesta, su semilla y, si es de un jefe, la marca de la prueba');

-- Centros y docentes (#51): el correo no se copia, solo ids, nombre del centro y del grupo (sin nombres de niños).
select columns_are('public', 'schools', array['id', 'name', 'join_code_hash', 'created_at'], 'schools: nombre del centro y hash del código');
select columns_are('public', 'teachers', array['user_id', 'school_id', 'role', 'created_at'], 'teachers: solo ids y rol (el correo sigue en auth.users)');
select columns_are('public', 'school_contracts', array['school_id', 'contract_version', 'accepted_by', 'accepted_at'], 'school_contracts: versión, fecha y quién (por id)');
select columns_are('public', 'classes', array['id', 'teacher_id', 'name', 'created_at', 'session_skill', 'session_minutes', 'session_started_at', 'session_ends_at', 'weekly_challenge', 'session_exam', 'week_skill', 'week_ends_at'], 'classes: id, docente, nombre del grupo, el último rato de clase (y si era prueba), el reto de la semana y «lo de esta semana» (sin datos de niños)');
select columns_are('public', 'class_children', array['child_id', 'class_id', 'joined_at'], 'class_children: sin datos personales');
select columns_are('public', 'adult_access_log', array['id', 'at', 'user_id', 'school_id', 'action', 'class_id', 'detail'],
  'adult_access_log (#157): solo ids, la acción, la hora y números (ni correo ni datos de niños)');

select * from finish();
rollback;
