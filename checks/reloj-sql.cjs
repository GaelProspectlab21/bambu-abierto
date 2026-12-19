// Todas las migraciones en PostgreSQL de verdad (PGlite, en memoria) y después la del reloj y los avisos.
// Igual que social-sql.cjs: SOCIAL_PGLITE_PATH apunta al paquete instalado en una carpeta temporal.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { PGlite } = require(process.env.SOCIAL_PGLITE_PATH || '@electric-sql/pglite')

const MIA = '20261218000000_bambu_reloj_avisos.sql'
const sql = f => fs.readFileSync(path.join(__dirname, '../supabase', f), 'utf8')
const CIMIENTOS = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema vault; create schema cron; create schema net; create schema extensions;
grant usage on schema public, auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text unique, raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}', created_at timestamptz default now(), last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table vault.decrypted_secrets (name text, decrypted_secret text);
create table cron.job (jobname text primary key, schedule text, command text);
create function cron.schedule(a text, b text, c text) returns bigint language sql as $$ insert into cron.job values (a, b, c) on conflict (jobname) do update set command = excluded.command; select 1::bigint $$;
create function cron.unschedule(a text) returns boolean language sql as $$ delete from cron.job where jobname = a; select true $$;`
const FORMA = `
select 'col' t, table_name || '.' || column_name n, data_type || coalesce(column_default, '') d from information_schema.columns where table_schema = 'public'
union all select 'con', conrelid::regclass || '.' || conname, pg_get_constraintdef(oid) from pg_constraint where connamespace = 'public'::regnamespace
union all select 'pol', tablename || '.' || policyname, coalesce(qual, '') || coalesce(with_check, '') || cmd from pg_policies where schemaname = 'public'
union all select 'fn', oid::regprocedure::text, md5(prosrc) || prosecdef || coalesce(proacl::text, '') from pg_proc where pronamespace = 'public'::regnamespace
union all select 'trg', tgrelid::regclass || '.' || tgname, pg_get_triggerdef(oid) from pg_trigger where not tgisinternal
union all select 'acl', relname, coalesce(relacl::text, '') from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1, 2`

async function main() {
  const pg = new PGlite()
  const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b', LLAVE = 'abcdefghijklmnopqrstuvwx'
  let count = 0
  const check = (name, ok) => { assert.ok(ok, name); count++; console.log('PASA ' + name) }
  const como = (quien, q, args = []) => pg.transaction(async tx => {
    await tx.exec(`set local role ${quien === 'servidor' ? 'service_role' : quien ? 'authenticated' : 'anon'}`)
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [quien && quien !== 'servidor' ? quien : ''])
    return (await tx.query(q, args)).rows
  })
  const negado = async (quien, q, args = []) => { try { await como(quien, q, args); return false } catch (e) { if (!['42501', '23514'].includes(e.code)) throw e; return true } }
  await pg.exec(CIMIENTOS)
  const dir = path.join(__dirname, '../supabase/migrations')
  for (const f of fs.readdirSync(dir).sort()) if (f < MIA) await pg.exec(sql(`migrations/${f}`).replace(/create extension if not exists [^;]+;/g, ''))
  await pg.query('insert into auth.users (id) values ($1), ($2)', [A, B])
  const widget = (quien, estado) => [quien, 'insert into public.bambu_widget (llave, user_id, estado) values ($1, $2, $3) on conflict (llave) do update set user_id = excluded.user_id, estado = excluded.estado', [LLAVE, quien, estado]]
  await como(...widget(A, { dia: '2026-12-18', racha: 4 }))
  const forma = async () => JSON.stringify((await pg.query(FORMA)).rows), filas = async () => JSON.stringify((await pg.query('select llave, user_id, estado from public.bambu_widget')).rows)
  const antes = await forma(), datos = await filas()
  await pg.exec(sql(`migrations/${MIA}`))
  check('la migración no cambia lo guardado', await filas() === datos)
  await pg.exec(sql(`deshacer/${MIA}`))
  check('deshacer deja la base igual y con los datos', await forma() === antes && await filas() === datos)
  await pg.exec(sql(`migrations/${MIA}`))

  const estado = async () => (await como(A, 'select estado from public.bambu_widget'))[0].estado
  await como(...widget(A, { dia: '2026-12-18', racha: 5, rt: 'Empuje|3|60' }))
  await como(...widget(A, { dia: '2026-12-18', racha: 6 }))
  check('la versión que no manda lo del reloj no lo borra el mismo día', (await estado()).rt === 'Empuje|3|60' && (await estado()).racha === 6)
  await como(...widget(A, { dia: '2026-12-19', racha: 7 }))
  check('al otro día no arrastra la rutina vieja', !('rt' in await estado()))
  check('el widget tiene tope de 8 KB', await negado(...widget(A, { rt: 'a'.repeat(9000) })))
  check('B no escribe el widget de A', await negado(...widget(B, { dia: 'x' })))

  const dejar = (quien, llave, id, x = {}) => [quien, 'select public.bambu_reloj_guardar($1, $2, $3, $4, $5, $6, $7, $8) r', [llave, id, x.tipo ?? 'serie', x.cantidad ?? 12, x.nota ?? 'Fondos', '', x.dia ?? '2026-12-18', '08:30']]
  const r = async (...x) => (await como(...dejar(...x)))[0].r
  check('el reloj guarda una vez y no duplica', await r('servidor', LLAVE, '1766066400123') === 'ok' && await r('servidor', LLAVE, '1766066400123') === 'repetido')
  check('una llave que no existe no guarda nada', await r('servidor', 'z'.repeat(24), '1766066400124') === 'llave')
  check('nadie llama la función desde la app', await negado(...dejar(A, LLAVE, '1766066400125')) && await negado(...dejar(null, LLAVE, '1766066400125')))
  check('la base rechaza tipo, cantidad, nota, día e id raros', (await Promise.all([{ tipo: 'otro' }, { cantidad: -1 }, { nota: 'a'.repeat(121) }, { dia: 'hoy' }].map(x => negado(...dejar('servidor', LLAVE, '1766066400125', x))))).every(Boolean) && await negado(...dejar('servidor', LLAVE, 'abc')))
  check('A ve lo suyo y B no', (await como(A, 'select id from public.bambu_reloj')).length === 1 && (await como(B, 'select id from public.bambu_reloj')).length === 0)
  check('B no borra lo de A', (await como(B, 'delete from public.bambu_reloj returning id')).length === 0)
  check('la app no inserta directo', await negado(A, "insert into public.bambu_reloj (user_id, id, tipo, cantidad, dia, hora) values ($1, '1766066400999', 'serie', 5, '2026-12-18', '08:00')", [A]))
  await pg.query("insert into public.bambu_reloj (user_id, id, tipo, cantidad, dia, hora) select $1, (1766000000000 + g)::text, 'serie', 1, '2026-12-18', '08:00' from generate_series(1, 499) g", [A])
  check('con 500 sin recoger deja de aceptar', await r('servidor', LLAVE, '1766066499999') === 'lleno')

  const avisos = (quien, uid, hora) => [quien, 'insert into public.bambu_avisos (user_id, hora, racha) values ($1, $2, 3) on conflict (user_id) do update set hora = excluded.hora', [uid, hora]]
  await como(...avisos(A, A, '19:00'))
  check('cada quien prende solo los suyos', await negado(...avisos(B, A, '20:00')) && (await como(B, 'select 1 from public.bambu_avisos')).length === 0)
  check('una hora imposible se rechaza', await negado(...avisos(A, A, '25:00')))
  check('la liga solo la mueve el servidor', await negado(A, "update public.bambu_avisos set liga = '{}'"))
  await pg.query('delete from auth.users where id = $1', [A])
  check('al borrar la cuenta se va todo', Number((await pg.query('select (select count(*) from public.bambu_reloj) + (select count(*) from public.bambu_avisos) + (select count(*) from public.bambu_widget) n')).rows[0].n) === 0)
  console.log(`PASS ${count} comprobaciones del reloj y los avisos`)
  await pg.close()
}
main().catch(e => { console.error(e); process.exit(1) })
