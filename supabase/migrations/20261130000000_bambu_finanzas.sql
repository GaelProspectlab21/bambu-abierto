-- Finanzas (30-nov-2026): cinco colecciones nuevas con el formato de la versión de Ricardo
-- (cuenta, movimiento, fijo, ahorro, deuda). Solo amplía la lista permitida; no toca filas.
alter table public.bambu_records drop constraint if exists bambu_records_collection;
alter table public.bambu_records add constraint bambu_records_collection check (collection in (
  'reading', 'focus', 'task', 'bible', 'work', 'set', 'activity',
  'checkin', 'body', 'exercise', 'meal', 'habit', 'meta',
  'cuenta', 'movimiento', 'fijo', 'ahorro', 'deuda'));
