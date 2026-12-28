import { supabase } from './supabase'
import { enTurno } from './nubeSocial'
import { dateKey, type AppData } from './model'
import { leerMedido, medidoSemana } from '../../../src/lib/sello'
import type { AppData as DatosPuntos } from '../../../src/lib/model'
import { puntosDia } from '../../../src/lib/oro'
import { gardenStats } from '../../../src/lib/jardin'
import { shiftDay } from './jardin'
import { comparteSueno, rachaSueno, type RachaSueno } from './sueno'
import { miSemana, puntosHoy, rivalDe, tabla, type Fila, type Publicado } from '../../../src/lib/tablaSemana'

const comun = (d: AppData) => d as unknown as DatosPuntos
function db() { if (!supabase) throw new Error('Entra a tu cuenta para ver la tabla.'); return supabase }

export const publicarMiSemana = (data: AppData, uid: string): Promise<void> => enTurno(() => publicar(data, uid))
async function publicar(data: AppData, uid: string): Promise<void> {
  const { data: row, error } = await db().from('bambu_perfiles').select('apodo, estadisticas').eq('user_id', uid).maybeSingle()
  if (error) throw new Error('No se pudo leer tu perfil.')
  if (!row) return
  const previo = row.estadisticas && typeof row.estadisticas === 'object' ? row.estadisticas as Record<string, unknown> : {}
  const d = comun(data), s = miSemana(d), hoy = dateKey()
  const { error: e2 } = await db().from('bambu_perfiles').update({
    racha: Math.min(100000, gardenStats(d).current),
    estadisticas: { ...previo, semanaDe: s.semanaDe, puntos: s.puntos, puntosPrev: s.puntosPrev, oros: s.oros, hoy: { dia: hoy, puntos: puntosDia(d, hoy) }, medido: medidoSemana(data, hoy), sueno: comparteSueno(data) ? rachaSueno(data, hoy) : null },
  }).eq('user_id', uid)
  if (e2) throw new Error('No se pudo guardar tu semana.')
}

export async function semanaDeAmigos(): Promise<Publicado[]> {
  const { data, error } = await db().from('bambu_perfiles').select('user_id, apodo, avatar, racha, estadisticas').limit(50)
  if (error) throw new Error('No se pudo cargar la tabla. Revisa tu señal.')
  return (data ?? []).map(r => {
    const e = (r.estadisticas ?? {}) as Record<string, unknown>
    const n = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : undefined
    const h = e.hoy as { dia?: unknown; puntos?: unknown } | null | undefined
    return { uid: String(r.user_id), apodo: String(r.apodo), avatar: Number(r.avatar) || 0, racha: Number(r.racha) || 0, semanaDe: typeof e.semanaDe === 'string' ? e.semanaDe : undefined, puntos: n(e.puntos), puntosPrev: n(e.puntosPrev), oros: n(e.oros), hoy: h && typeof h.dia === 'string' && typeof h.puntos === 'number' ? { dia: h.dia, puntos: h.puntos } : undefined, medido: leerMedido(e.medido) }
  })
}

let cache: { uid: string; at: number; lista: Publicado[] } | null = null
export async function ligaReloj(data: AppData, uid: string): Promise<{ apodo: string; puntos: number; hoy: number; yo: boolean; racha: number }[]> {
  if (cache?.uid !== uid || Date.now() - cache.at > 5 * 60000) {
    try { cache = { uid, at: Date.now(), lista: await semanaDeAmigos() } } catch { if (cache?.uid !== uid) return [] }
  }
  const lista = cache?.lista ?? [], mio = lista.find(p => p.uid === uid)
  if (!mio) return []
  return armarLiga(lista, data, uid, { apodo: mio.apodo, avatar: mio.avatar }).filas.map(f => ({ apodo: f.apodo, puntos: f.puntos, hoy: f.hoy, yo: f.uid === uid, racha: lista.find(p => p.uid === f.uid)?.racha ?? 0 }))
}

export type SemanaAmigo = { puntos: number; prev: number; hoy: number }
export function semanaDe(p: Publicado, today = dateKey()): SemanaAmigo {
  const f = tabla([p], '', today).filas[0]
  return { puntos: f.puntos, prev: f.puntos - f.mejora, hoy: puntosHoy(p, today) }
}

export type Liga = { filas: (Fila & { hoy: number; medido: Publicado['medido'] })[]; frase: string }
export function armarLiga(lista: Publicado[], data: AppData, uid: string, yo: { apodo: string; avatar: number }): Liga {
  const d = comun(data), s = miSemana(d), hoy = dateKey()
  const mia: Publicado = { uid, ...yo, racha: gardenStats(d).current, ...s, hoy: { dia: hoy, puntos: puntosDia(d, hoy) }, medido: medidoSemana(data, hoy) }
  const todos = [...lista.filter(p => p.uid !== uid), mia]
  const { filas } = tabla(todos, uid)
  const r = rivalDe(filas)
  const pts = (n: number) => n === 1 ? '1 punto' : `${n} puntos`
  const frase = !r ? 'Agrega a un amigo y empiezan a competir esta semana.' : r.tipo === 'alcanzar' ? `Te ${r.faltan === 1 ? 'falta' : 'faltan'} ${pts(r.faltan)} para pasar a ${r.apodo}.` : r.tipo === 'ganando' ? `Le llevas ${pts(r.ventaja)} a ${r.apodo}.` : `Vas empatado con ${r.apodo}.`
  return { frase, filas: filas.map(f => { const p = todos.find(x => x.uid === f.uid)!; return { ...f, hoy: puntosHoy(p, hoy), medido: p.medido } }) }
}

export type FilaSueno = { uid: string; apodo: string; avatar: number; yo: boolean; lugar: number; s: RachaSueno }
export function leerSueno(v: unknown, hoy: string): RachaSueno | null {
  const o = v as Record<string, unknown> | null
  if (!o || typeof o !== 'object' || typeof o.dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.dia)) return null
  const n = (k: string, max: number) => { const x = Number(o[k]); return Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0 }
  const noches = n('noches', 30), viva = o.dia >= shiftDay(hoy, -1)
  return { racha: viva ? n('racha', 5000) : 0, mejor: n('mejor', 5000), noches, logradas: Math.min(noches, n('logradas', 30)), medidas: Math.min(noches, n('medidas', 30)), dia: o.dia }
}
export function ordenarSueno(filas: Omit<FilaSueno, 'lugar'>[]): FilaSueno[] {
  const nota = (f: Omit<FilaSueno, 'lugar'>) => f.s.racha * 100 + f.s.logradas
  const orden = [...filas].sort((a, b) => nota(b) - nota(a) || a.apodo.localeCompare(b.apodo))
  let lugar = 0
  return orden.map((f, i) => { if (!i || nota(f) !== nota(orden[i - 1])) lugar = i + 1; return { ...f, lugar } })
}
export async function tablaSueno(data: AppData, uid: string, yo: { apodo: string; avatar: number }): Promise<FilaSueno[]> {
  const { data: filas, error } = await db().from('bambu_perfiles').select('user_id, apodo, avatar, estadisticas').limit(50)
  if (error) throw new Error('No se pudo cargar la tabla. Revisa tu señal.')
  const hoy = dateKey()
  const otros = (filas ?? []).flatMap(r => {
    const s = String(r.user_id) === uid ? null : leerSueno((r.estadisticas as Record<string, unknown> | null)?.sueno, hoy)
    return s ? [{ uid: String(r.user_id), apodo: String(r.apodo), avatar: Number(r.avatar) || 0, yo: false, s }] : []
  })
  return ordenarSueno([...otros, ...(comparteSueno(data) ? [{ uid, ...yo, yo: true, s: rachaSueno(data, hoy) }] : [])])
}
