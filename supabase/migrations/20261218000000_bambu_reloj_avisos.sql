-- Aditiva (18-dic-2026). Reloj Garmin y avisos de la versión de Ricardo.
-- No borra ni cambia filas. Lo único que toca de lo que ya existe es el tope del widget (4096 a 8192 bytes).
-- Deshacer: supabase/deshacer/20261218000000_bambu_reloj_avisos.sql
begin;

-- 1. El widget también lleva la rutina, los hábitos y las cuentas que enseña el reloj.
alter table public.bambu_widget drop constraint if exists bambu_widget_estado_check;
alter table public.bambu_widget add constraint bambu_widget_estado_check
  check (jsonb_typeof(estado) = 'object' and octet_length(estado::text) <= 8192);
alter table public.bambu_widget add column if not exists actualizado timestamptz not null default now();

-- Las dos versiones guardan el mismo widget. La que no manda lo del reloj no lo borra si sigue siendo de hoy.
create or replace function public.bambu_widget_reloj()
returns trigger language plpgsql set search_path = '' as $$
declare
  viejo jsonb;
begin
  new.actualizado := now();
  if tg_op = 'UPDATE' and not (new.estado ? 'rt') and old.estado ? 'rt'
    and new.estado ->> 'dia' is not distinct from old.estado ->> 'dia' then
    select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into viejo
      from jsonb_each(old.estado) e where e.key in ('rt', 'hab', 'cu', 'r15', 'r30');
    if octet_length((viejo || new.estado)::text) <= 8192 then new.estado := viejo || new.estado; end if;
  end if;
  return new;
end;
$$;
revoke all on function public.bambu_widget_reloj() from public, anon, authenticated;
drop trigger if exists bambu_widget_reloj on public.bambu_widget;
create trigger bambu_widget_reloj before insert or update on public.bambu_widget
  for each row execute function public.bambu_widget_reloj();

-- 2. Buzón del reloj: lo que haces en la muñeca espera aquí hasta que abres Bambú, que lo guarda y lo borra.
create table public.bambu_reloj (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[0-9]{10,16}$'),
  tipo text not null check (tipo in ('serie', 'habito', 'gasto', 'deporte', 'corta')),
  cantidad integer not null check (cantidad between 0 and 100000000),
  nota text not null default '' check (length(nota) <= 120),
  extra text not null default '' check (length(extra) <= 60),
  dia text not null check (dia ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  hora text not null check (hora ~ '^[0-9]{2}:[0-9]{2}$'),
  creado timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.bambu_reloj enable row level security;
alter table public.bambu_reloj force row level security;
revoke all on public.bambu_reloj from public, anon, authenticated;
grant all on public.bambu_reloj to service_role;
grant select, delete on public.bambu_reloj to authenticated;
create policy bambu_reloj_leer on public.bambu_reloj for select to authenticated
  using (user_id = (select auth.uid()));
create policy bambu_reloj_borrar on public.bambu_reloj for delete to authenticated
  using (user_id = (select auth.uid()));

-- El reloj no tiene sesión: trae la llave del widget. Solo la función bambu-llave (service_role) puede llamar esto.
-- Respuestas: ok, repetido, llave (no existe) y lleno (500 sin recoger).
create function public.bambu_reloj_guardar(p_llave text, p_id text, p_tipo text, p_cantidad integer, p_nota text, p_extra text, p_dia text, p_hora text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  dueno uuid;
begin
  select w.user_id into dueno from public.bambu_widget w where w.llave = p_llave;
  if dueno is null then return 'llave'; end if;
  perform pg_advisory_xact_lock(hashtextextended('bambu_reloj' || dueno::text, 0));
  if exists (select 1 from public.bambu_reloj r where r.user_id = dueno and r.id = p_id) then return 'repetido'; end if;
  if (select count(*) from public.bambu_reloj r where r.user_id = dueno) >= 500 then return 'lleno'; end if;
  insert into public.bambu_reloj (user_id, id, tipo, cantidad, nota, extra, dia, hora)
    values (dueno, p_id, p_tipo, p_cantidad, coalesce(p_nota, ''), coalesce(p_extra, ''), p_dia, p_hora);
  return 'ok';
end;
$$;
revoke all on function public.bambu_reloj_guardar(text, text, text, integer, text, text, text, text) from public, anon, authenticated;
grant execute on function public.bambu_reloj_guardar(text, text, text, integer, text, text, text, text) to service_role;

-- 3. Avisos de la versión de Ricardo. El teléfono se registra en bambu_push_subs como siempre;
-- aquí solo va a qué hora y qué días avisar. Tener fila aquí es tener esos avisos prendidos.
create table public.bambu_avisos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  hora text not null default '19:00' check (hora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  ultimo text not null default '' check (ultimo ~ '^([0-9]{4}-[0-9]{2}-[0-9]{2})?$'),
  hecho boolean not null default false,
  racha integer not null default 0 check (racha between 0 and 100000),
  fijos text[] not null default '{}' check (cardinality(fijos) <= 60 and octet_length(array_to_string(fijos, ',')) <= 700),
  cobros text[] not null default '{}' check (cardinality(cobros) <= 60 and octet_length(array_to_string(cobros, ',')) <= 700),
  pagos text[] not null default '{}' check (cardinality(pagos) <= 60 and octet_length(array_to_string(pagos, ',')) <= 700),
  liga jsonb not null default '{}' check (jsonb_typeof(liga) = 'object' and octet_length(liga::text) <= 16384),
  actualizado timestamptz not null default now()
);
alter table public.bambu_avisos enable row level security;
alter table public.bambu_avisos force row level security;
revoke all on public.bambu_avisos from public, anon, authenticated;
grant all on public.bambu_avisos to service_role;
grant select, delete on public.bambu_avisos to authenticated;
grant insert (user_id, hora, ultimo, hecho, racha, fijos, cobros, pagos),
      update (user_id, hora, ultimo, hecho, racha, fijos, cobros, pagos)
  on public.bambu_avisos to authenticated;
create policy bambu_avisos_propios on public.bambu_avisos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

commit;
