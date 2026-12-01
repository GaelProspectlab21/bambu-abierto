-- Registro abierto (30-nov-2026, voto de Gael en "Bambú lado a lado"): cualquiera crea cuenta, con correo
-- o con Google, aunque no traiga código. Si trae un código válido se marca como usado (así se sabe quién
-- invitó a quién); si no trae o no sirve, la cuenta se crea igual. El trigger y sus permisos no cambian.
create or replace function public.bambu_check_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  given text := upper(btrim(coalesce(new.raw_user_meta_data ->> 'invitation_code', '')));
begin
  if given <> '' then
    update public.bambu_invites set used_by = new.id, used_at = now()
      where code = given and used_by is null and expires_at > now();
  end if;
  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb) - 'invitation_code';
  return new;
end;
$$;
revoke all on function public.bambu_check_invite() from public, anon, authenticated;
