-- Deshace 20261218000000_bambu_reloj_avisos.sql. Antes de correrlo, regresa las funciones bambu-llave y bambu-remind a la versión anterior.
-- Borra lo que el reloj mandó y nadie ha recogido, y la hora de los avisos de la versión de Ricardo. No toca registros, perfiles, retos ni rachas.
begin;
drop trigger if exists bambu_widget_reloj on public.bambu_widget;
drop function if exists public.bambu_widget_reloj();
drop function if exists public.bambu_reloj_guardar(text, text, text, integer, text, text, text, text);
drop table if exists public.bambu_reloj;
drop table if exists public.bambu_avisos;
update public.bambu_widget set estado = estado - 'rt' - 'hab' - 'cu' - 'r15' - 'r30';
alter table public.bambu_widget drop column if exists actualizado;
alter table public.bambu_widget drop constraint if exists bambu_widget_estado_check;
alter table public.bambu_widget add constraint bambu_widget_estado_check
  check (jsonb_typeof(estado) = 'object' and octet_length(estado::text) <= 4096);
commit;
