-- Entrar con Google o Microsoft (#159): el nombre y la foto no se guardan.
begin;
select plan(3);

insert into auth.users (id, aud, role, email, raw_user_meta_data, is_anonymous) values
  ('a1590000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'profe@example.com',
   '{"sub": "g-123", "email": "profe@example.com", "email_verified": true, "name": "Ana Pérez", "full_name": "Ana Pérez", "picture": "https://x/y.png", "avatar_url": "https://x/y.png"}', false);

select is((select raw_user_meta_data from auth.users where id = 'a1590000-0000-0000-0000-000000000001'),
  '{"sub": "g-123", "email": "profe@example.com", "email_verified": true}'::jsonb,
  'al entrar se quedan solo el id del proveedor y el correo');

update auth.users set raw_user_meta_data = raw_user_meta_data || '{"name": "Ana Pérez", "given_name": "Ana"}'
  where id = 'a1590000-0000-0000-0000-000000000001';
select ok(not ((select raw_user_meta_data from auth.users where id = 'a1590000-0000-0000-0000-000000000001') ?| array['name', 'given_name']),
  'al volver a entrar tampoco se guarda el nombre');

select ok((select raw_user_meta_data from auth.users where id = 'a1590000-0000-0000-0000-000000000001') ? 'email',
  'el correo sigue ahí para reconocer al docente');

select * from finish();
rollback;
