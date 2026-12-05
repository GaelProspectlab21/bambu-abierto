-- Aditiva (5-dic-2026). Sugerencias y bugs desde la app: los manda cualquier cuenta (Gael, Ricardo, usuarios) y
-- Claudio los lee después por la Management API (C:\dev\bambu\privado\scripts\leer_sugerencias.py).
-- Privacidad (la usan menores): cada quien inserta y lee SOLO lo suyo; nadie lee lo de otros desde la app.
-- Sin update ni delete para usuarios. Al borrar la cuenta se borran sus sugerencias (on delete cascade).
-- Tope: 20 por día por cuenta, para que nadie llene la tabla.
-- Se revierte con: drop table public.bambu_sugerencias; drop function public.bambu_sugerencia_tope();
begin;

create table public.bambu_sugerencias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('bug', 'idea')),
  texto text not null check (char_length(btrim(texto)) between 3 and 1000),
  seccion text check (seccion is null or char_length(seccion) <= 40),
  version text check (version is null or char_length(version) <= 40),
  estado text not null default 'nueva' check (estado in ('nueva', 'leida', 'hecha', 'descartada')),
  respuesta text check (respuesta is null or char_length(respuesta) <= 500),
  created_at timestamptz not null default now()
);
create index bambu_sugerencias_user on public.bambu_sugerencias (user_id, created_at desc);

alter table public.bambu_sugerencias enable row level security;
alter table public.bambu_sugerencias force row level security;
revoke all on table public.bambu_sugerencias from anon, authenticated;
grant select, insert on table public.bambu_sugerencias to authenticated;
-- Al insertar no se puede elegir estado ni respuesta: esas columnas son de quien las lee.
revoke insert on table public.bambu_sugerencias from authenticated;
grant insert (tipo, texto, seccion, version) on table public.bambu_sugerencias to authenticated;

create policy "sugerencias: inserto las mías" on public.bambu_sugerencias for insert to authenticated
  with check (user_id = auth.uid());
create policy "sugerencias: leo solo las mías" on public.bambu_sugerencias for select to authenticated
  using (user_id = auth.uid());

create or replace function public.bambu_sugerencia_tope()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.bambu_sugerencias s where s.user_id = new.user_id and s.created_at > now() - interval '1 day') >= 20 then
    raise exception 'Ya mandaste 20 hoy. Gracias, mañana sigues.' using errcode = '23514';
  end if;
  new.estado := 'nueva'; new.respuesta := null; new.created_at := now();
  return new;
end;
$$;
revoke all on function public.bambu_sugerencia_tope() from public, anon, authenticated;
create trigger bambu_sugerencia_tope before insert on public.bambu_sugerencias
  for each row execute function public.bambu_sugerencia_tope();

commit;
