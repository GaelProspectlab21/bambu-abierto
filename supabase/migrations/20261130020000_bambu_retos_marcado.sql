-- Aditiva (30-nov, issue #15). Cuándo puso su marca cada quien, en milisegundos.
-- Sirve para el aviso "X te superó": solo le llega a quien ya había marcado ANTES que X.
-- No borra ni cambia nada: las filas viejas quedan con marcado = '{}' y la app las sigue leyendo igual.
begin;

alter table public.bambu_retos add column marcado jsonb not null default '{}'
  check (jsonb_typeof(marcado) = 'object' and octet_length(marcado::text) <= 2048);

create or replace function public.bambu_crear_reto(p_rivales uuid[], p_tipo text, p_ejercicio text, p_marca integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  todos uuid[];
  nuevo uuid;
begin
  if yo is null then raise exception 'Inicia sesión para continuar.' using errcode = '28000'; end if;
  if not public.bambu_reto_valido(p_tipo, p_ejercicio, p_marca) then raise exception 'Reto no válido.' using errcode = '23514'; end if;
  select array_agg(distinct r) into todos from unnest(coalesce(p_rivales, '{}')) r where r <> yo;
  if todos is null or cardinality(todos) < 1 or cardinality(todos) > 9 then raise exception 'Elige de 1 a 9 amigos.' using errcode = '23514'; end if;
  if exists (
    select 1 from unnest(todos) r where not exists (
      select 1 from public.bambu_amistades a where a.estado = 'aceptada' and
        ((a.de = yo and a.para = r) or (a.para = yo and a.de = r)))
  ) then raise exception 'Solo puedes retar a tus amigos.' using errcode = '42501'; end if;
  insert into public.bambu_retos (de, participantes, tipo, ejercicio, marcas, marcado)
    values (yo, array_prepend(yo, todos), p_tipo, p_ejercicio, jsonb_build_object(yo::text, p_marca), jsonb_build_object(yo::text, (extract(epoch from now()) * 1000)::bigint))
    returning id into nuevo;
  return nuevo;
end;
$$;

create or replace function public.bambu_marcar_reto(p_id uuid, p_marca integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  r public.bambu_retos;
begin
  if yo is null then raise exception 'Inicia sesión para continuar.' using errcode = '28000'; end if;
  select * into r from public.bambu_retos where id = p_id for update;
  if not found or not (yo = any(r.participantes)) then raise exception 'Ese reto no existe.' using errcode = '42501'; end if;
  if r.marcas ? yo::text then raise exception 'Ya pusiste tu marca.' using errcode = '23505'; end if;
  if r.creado < now() - interval '48 hours' then raise exception 'El reto ya venció.' using errcode = '23514'; end if;
  if not public.bambu_reto_valido(r.tipo, r.ejercicio, p_marca) then raise exception 'Marca no válida.' using errcode = '23514'; end if;
  update public.bambu_retos set marcas = marcas || jsonb_build_object(yo::text, p_marca),
    marcado = marcado || jsonb_build_object(yo::text, (extract(epoch from now()) * 1000)::bigint), movido = now() where id = p_id;
end;
$$;

create or replace function public.bambu_salir_reto(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  r public.bambu_retos;
begin
  if yo is null then raise exception 'Inicia sesión para continuar.' using errcode = '28000'; end if;
  select * into r from public.bambu_retos where id = p_id for update;
  if not found or not (yo = any(r.participantes)) then return; end if;
  if r.de = yo or cardinality(r.participantes) <= 2 then
    delete from public.bambu_retos where id = p_id;
  else
    update public.bambu_retos set participantes = array_remove(participantes, yo), marcas = marcas - yo::text, marcado = marcado - yo::text, movido = now() where id = p_id;
  end if;
end;
$$;

commit;
