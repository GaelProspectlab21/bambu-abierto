import { supabase } from './supabase'
import { type Dir, type Perfil } from './perfil'
import { MAX_PERSONAS, retoDesdeFila, type FilaReto, type Reto, type TipoReto } from './retos'
import { codigoAmigo, enlaceLlave, llaveSocial, perfilDesdeFila, perfilFila, type Amistad, type EstadoWidget } from './nubeSocialFormato'
export type { EstadoWidget } from './nubeSocialFormato'

function db() {
  if (!supabase) throw new Error('Inicia sesión para usar amigos, duelos y enlaces.')
  return supabase
}
function revisar(error: { code?: string } | null): void {
  if (!error) return
  if (error.code === '23505') throw new Error('Ese registro ya existe. Actualiza e intenta de nuevo.')
  if (error.code === '23514' || error.code === '22P02') throw new Error('Revisa los datos e intenta de nuevo.')
  if (error.code === '42501' || error.code === '28000') throw new Error('Tu cuenta no tiene permiso para hacer eso.')
  throw new Error('No se pudo completar. Revisa tu conexión e intenta de nuevo.')
}
async function yo(uid?: string) {
  const { data, error } = await db().auth.getUser()
  if (error || !data.user) throw new Error('Inicia sesión para continuar.')
  if (uid !== undefined && uid !== data.user.id) throw new Error('Solo puedes cambiar los datos de tu cuenta.')
  return data.user.id
}
async function amistades(): Promise<Amistad[]> {
  const result: Amistad[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from('bambu_amistades').select('de,para,estado').order('de').order('para').range(from, from + 999)
    revisar(error)
    result.push(...(data ?? []) as Amistad[])
    if (!data || data.length < 1000) return result
  }
}

let turno: Promise<unknown> = Promise.resolve()
export function enTurno<T>(f: () => Promise<T>): Promise<T> {
  const r = turno.then(f, f)
  turno = r.catch(() => undefined)
  return r
}
export const publicarPerfil = (p: Perfil): Promise<void> => enTurno(() => publicar(p))
async function publicar(p: Perfil): Promise<void> {
  await yo(p.uid)
  // No publicar listas locales de permisos: la amistad se acepta en el servidor.
  const { data: ya, error: e1 } = await db().from('bambu_perfiles').select('estadisticas').eq('user_id', p.uid).maybeSingle()
  revisar(e1)
  const previo = ya?.estadisticas && typeof ya.estadisticas === 'object' ? ya.estadisticas as Record<string, unknown> : {}
  const { racha, ...resto } = perfilFila(p), fila = ya ? resto : { ...resto, racha }
  const { error } = await db().from('bambu_perfiles').upsert({ ...fila, estadisticas: { ...previo, ...fila.estadisticas } }, { onConflict: 'user_id' })
  revisar(error)
}
export async function borrarPerfil(uid: string): Promise<void> {
  await yo(uid)
  revisar((await db().from('bambu_perfiles').delete().eq('user_id', uid)).error)
}
export async function directorio(): Promise<Dir[]> {
  await yo()
  const result: Dir[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().rpc('bambu_directorio').order('uid').range(from, from + 999)
    revisar(error)
    result.push(...(data ?? []) as Dir[])
    if (!data || data.length < 1000) return result
  }
}
export async function perfilesPublicos(): Promise<Perfil[]> {
  const uid = await yo(), friends = await amistades()
  const result: Perfil[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from('bambu_perfiles').select('*').neq('user_id', uid).order('user_id').range(from, from + 999)
    revisar(error)
    for (const row of data ?? []) { const p = perfilDesdeFila(row, friends); if (p) result.push(p) }
    if (!data || data.length < 1000) return result
  }
}
export async function perfilDe(uid: string): Promise<Perfil | null> {
  await yo()
  const { data, error } = await db().from('bambu_perfiles').select('*').eq('user_id', uid).maybeSingle()
  revisar(error)
  return data ? perfilDesdeFila(data, await amistades()) : null
}
export async function buscarPorCodigo(codigo: string): Promise<{ apodo: string; avatar: number } | null> {
  const { data, error } = await db().rpc('bambu_buscar_por_codigo', { p_codigo: codigoAmigo(codigo) })
  revisar(error)
  return data?.[0] ?? null
}
/** v12: por apodo EXACTO (sin listar desconocidos: lo encuentras si sabes cómo se llama). */
export async function buscarPorApodo(apodo: string): Promise<{ apodo: string; avatar: number; codigo: string }[]> {
  const q = apodo.trim()
  if (q.length < 2) return []
  const { data, error } = await db().rpc('bambu_buscar_por_apodo', { p_apodo: q.slice(0, 24) })
  revisar(error)
  return (data ?? []) as { apodo: string; avatar: number; codigo: string }[]
}
export async function miCodigoAmigo(): Promise<string | null> {
  const { data, error } = await db().from('bambu_perfiles').select('codigo_amigo').eq('user_id', await yo()).maybeSingle()
  revisar(error)
  return data?.codigo_amigo ?? null
}
export async function solicitudes(uid: string): Promise<{ entrantes: string[]; salientes: string[] }> {
  await yo(uid)
  const rows = (await amistades()).filter(a => a.estado === 'pendiente')
  return { entrantes: rows.filter(a => a.para === uid).map(a => a.de), salientes: rows.filter(a => a.de === uid).map(a => a.para) }
}
export async function pedirAmistad(de: string, para: string): Promise<void> {
  await yo(de)
  // Un código exacto inicia la amistad. Un uid solo sirve para una relación existente.
  revisar((await db().rpc('bambu_pedir_amistad', { p_para: para })).error)
}
export async function aceptarAmistad(de: string): Promise<void> {
  revisar((await db().rpc('bambu_responder_amistad', { p_de: de, p_aceptar: true })).error)
}
export async function cancelarSolicitud(de: string, para: string): Promise<void> {
  await yo()
  revisar((await db().rpc('bambu_cancelar_amistad', { p_de: de, p_para: para })).error)
}

export async function guardarPase(llave: string, hasta: string): Promise<void> {
  if (!Number.isFinite(Date.parse(hasta))) throw new Error('Revisa la fecha del pase.')
  revisar((await db().from('bambu_pases').upsert({ llave: llaveSocial(llave), user_id: await yo(), hasta: new Date(hasta).toISOString() }, { onConflict: 'llave' })).error)
}
export async function borrarPase(llave: string): Promise<void> {
  revisar((await db().from('bambu_pases').delete().eq('user_id', await yo()).eq('llave', llaveSocial(llave))).error)
}
export async function borrarPases(uid: string): Promise<void> {
  await yo(uid)
  revisar((await db().from('bambu_pases').delete().eq('user_id', uid)).error)
}
function baseLlave(): string {
  db()
  return import.meta.env.VITE_SUPABASE_URL!.trim()
}
export const urlPase = (llave: string) => enlaceLlave(baseLlave(), 'pase', llave)

export async function guardarWidget(llave: string, e: EstadoWidget): Promise<void> {
  revisar((await db().from('bambu_widget').upsert({ llave: llaveSocial(llave), user_id: await yo(), estado: e }, { onConflict: 'llave' })).error)
}
export async function borrarWidget(llave: string): Promise<void> {
  revisar((await db().from('bambu_widget').delete().eq('user_id', await yo()).eq('llave', llaveSocial(llave))).error)
}
export async function borrarWidgets(uid: string): Promise<void> {
  await yo(uid)
  revisar((await db().from('bambu_widget').delete().eq('user_id', uid)).error)
}
export const urlWidget = (llave: string) => enlaceLlave(baseLlave(), 'widget', llave)

// Retos de grupo (v11, Ricardo). Crear, marcar y salir pasan por RPC: el servidor valida amistad,
// ejercicio y topes, y cada quien marca una sola vez. Misma forma que tenía firebase.ts.
export async function misRetos(uid: string): Promise<Reto[]> {
  await yo(uid)
  const { data, error } = await db().from('bambu_retos').select('*').contains('participantes', [uid]).order('movido', { ascending: false }).limit(60)
  revisar(error)
  return (data ?? []).map(f => retoDesdeFila(f as FilaReto))
}
export async function leerReto(id: string): Promise<Reto | null> {
  const { data, error } = await db().from('bambu_retos').select('*').eq('id', id).maybeSingle()
  revisar(error)
  return data ? retoDesdeFila(data as FilaReto) : null
}
export async function crearReto(rivales: string[], tipo: TipoReto, ejercicio: string, marca: number): Promise<string> {
  const { data, error } = await db().rpc('bambu_crear_reto', { p_rivales: rivales.slice(0, MAX_PERSONAS - 1), p_tipo: tipo, p_ejercicio: ejercicio, p_marca: Math.max(0, Math.round(marca)) })
  revisar(error)
  return String(data)
}
export async function marcarReto(r: Reto, _uid: string, marca: number): Promise<void> {
  revisar((await db().rpc('bambu_marcar_reto', { p_id: r.id, p_marca: Math.max(0, Math.round(marca)) })).error)
}
export async function salirReto(r: Reto, _uid: string): Promise<void> {
  revisar((await db().rpc('bambu_salir_reto', { p_id: r.id })).error)
}
export async function borrarReto(id: string): Promise<void> {
  revisar((await db().from('bambu_retos').delete().eq('id', id).eq('de', await yo())).error)
}
export async function borrarRetos(uid: string): Promise<void> {
  for (const r of await misRetos(uid)) await salirReto(r, uid)
}
export type Fallo = { donde: string; error: string; pila: string; version: string; navegador: string }
/** Caja de fallos: solo con cuenta (sin cuenta queda en la consola). Tope de 30 por hora en el servidor. */
export async function reportarFallo(f: Fallo): Promise<void> {
  if (!supabase) { console.error('Fallo sin cuenta', f.donde, f.error); return }
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) { console.error('Fallo sin sesión', f.donde, f.error); return }
  const corto = (x: string, n: number) => String(x ?? '').slice(0, n)
  revisar((await supabase.from('bambu_fallos').insert({ user_id: uid, donde: corto(f.donde, 40), error: corto(f.error, 400), pila: corto(f.pila, 800), version: corto(f.version, 60), navegador: corto(f.navegador, 200) })).error)
}
export async function borrarFallos(uid: string): Promise<void> {
  await yo(uid)
  revisar((await db().from('bambu_fallos').delete().eq('user_id', uid)).error)
}

export type RegReloj = { name: string; id: string; tipo: string; cantidad: number; nota: string; extra: string; dia: string; hora: string }
export async function leerReloj(uid: string): Promise<RegReloj[]> {
  const { data, error } = await db().from('bambu_reloj').select('id, tipo, cantidad, nota, extra, dia, hora').eq('user_id', uid).order('id').limit(100)
  revisar(error)
  const txt = (v: unknown) => typeof v === 'string' ? v : ''
  return (data ?? []).map(f => ({ name: String(f.id), id: String(f.id), tipo: txt(f.tipo), cantidad: Number(f.cantidad) || 0, nota: txt(f.nota), extra: txt(f.extra), dia: txt(f.dia), hora: txt(f.hora) }))
}
export async function borrarReloj(names: string[]): Promise<void> {
  if (names.length) revisar((await db().from('bambu_reloj').delete().eq('user_id', await yo()).in('id', names)).error)
}

export type Suscripcion = { endpoint: string; p256dh: string; auth: string }
export type EstadoAvisos = { ultimo: string; hecho: boolean; racha: number }
export async function guardarAvisos(uid: string, sub: Suscripcion, hora: string, zona: string, e: EstadoAvisos): Promise<void> {
  await yo(uid)
  revisar((await db().rpc('bambu_push_subscribe', { p_endpoint: sub.endpoint, p_p256dh: sub.p256dh, p_auth: sub.auth, p_tz: zona })).error)
  revisar((await db().from('bambu_avisos').upsert({ user_id: uid, hora, ...e }, { onConflict: 'user_id' })).error)
}
export async function soltarTelefono(endpoint: string): Promise<void> {
  revisar((await db().rpc('bambu_push_unsubscribe', { p_endpoint: endpoint })).error)
}
async function cambiarAvisos(uid: string, campos: Record<string, unknown>): Promise<void> {
  revisar((await db().from('bambu_avisos').update(campos).eq('user_id', uid)).error)
}
export const estadoAvisos = (uid: string, e: EstadoAvisos) => cambiarAvisos(uid, { ...e })
export const fijosAvisos = (uid: string, fijos: string[]) => cambiarAvisos(uid, { fijos })
export const deudasAvisos = (uid: string, cobros: string[], pagos: string[]) => cambiarAvisos(uid, { cobros, pagos })
export async function borrarAvisos(uid: string): Promise<void> {
  revisar((await db().from('bambu_avisos').delete().eq('user_id', uid)).error)
}
