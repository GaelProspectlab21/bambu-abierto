import { supabase } from './supabase'
import { enTurno } from './nubeSocial'
import { dateKey, type AppData } from './model'
import { leerMedido, medidoSemana } from '../../../src/lib/sello'
import type { AppData as DatosPuntos } from '../../../src/lib/model'
import { puntosDia } from '../../../src/lib/oro'
import { gardenStats } from '../../../src/lib/jardin'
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
    estadisticas: { ...previo, semanaDe: s.semanaDe, puntos: s.puntos, puntosPrev: s.puntosPrev, oros: s.oros, hoy: { dia: hoy, puntos: puntosDia(d, hoy) }, medido: medidoSemana(data, hoy) },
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
