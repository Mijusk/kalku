-- Docentes: entrar con Google o Microsoft (#159).
-- Google y Microsoft mandan, además del correo, el nombre y la foto de la cuenta.
-- Kalku solo necesita el correo (regla 5: datos mínimos), así que se quitan antes
-- de guardarse, en el usuario y en su identidad. Se queda lo que Auth necesita
-- para reconocer a la persona: el id del proveedor (sub), el correo y si está verificado.

create or replace function public.strip_oauth_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'users' then
    if new.raw_user_meta_data is not null then
      new.raw_user_meta_data := new.raw_user_meta_data
        - array['name', 'full_name', 'given_name', 'family_name', 'nickname', 'preferred_username', 'avatar_url', 'picture', 'custom_claims'];
    end if;
  elsif new.identity_data is not null then
    new.identity_data := new.identity_data
      - array['name', 'full_name', 'given_name', 'family_name', 'nickname', 'preferred_username', 'avatar_url', 'picture', 'custom_claims'];
  end if;
  return new;
end;
$$;

revoke execute on function public.strip_oauth_profile() from public, anon, authenticated;

drop trigger if exists strip_oauth_profile on auth.users;
create trigger strip_oauth_profile
  before insert or update of raw_user_meta_data on auth.users
  for each row execute function public.strip_oauth_profile();

do $$
begin
  if to_regclass('auth.identities') is not null then
    execute 'drop trigger if exists strip_oauth_profile on auth.identities';
    execute 'create trigger strip_oauth_profile before insert or update of identity_data on auth.identities for each row execute function public.strip_oauth_profile()';
  end if;
end;
$$;
