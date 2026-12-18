/**
 * La tabla de la semana con amigos (producto/GAMIFICACION.md, paso 3).
 *
 * Círculo cerrado 1 punto, de oro 2, máximo 6 al día. La tabla se reinicia cada lunes.
 * Dos ganadores: el que más puntos junta y el que más mejoró contra su semana pasada,
 * para que el que va abajo también tenga por qué pelear.
 * Lo único que ven tus amigos: apodo, puntos, oros y racha. Nunca qué leíste ni tus tareas.
 */
import { dateKey, type AppData } from './model'
import { mondayOf } from './libre'
import { shiftDay } from './jardin'
import { anillosDe } from './anillos'
import { oroDe, puntosDia, RINGS } from './oro'

export type MiSemana = { semanaDe: string; puntos: number; puntosPrev: number; oros: number; dias3: number }

function sumWeek(data: AppData, monday: string, until: string): { puntos: number; oros: number; dias3: number } {
  let puntos = 0, oros = 0, dias3 = 0
  for (let d = monday, i = 0; i < 7 && d <= until; d = shiftDay(d, 1), i++) {
    puntos += puntosDia(data, d)
    const a = anillosDe(data, d), o = oroDe(data, d, a)
    oros += RINGS.filter(r => o[r]).length
    if (RINGS.every(r => a[r] === null || (a[r] as number) >= 1)) dias3++
  }
  return { puntos, oros, dias3 }
}

export function miSemana(data: AppData, today = dateKey()): MiSemana {
  const monday = mondayOf(today)
  const prevMonday = shiftDay(monday, -7)
  const cur = sumWeek(data, monday, today)
  const prev = sumWeek(data, prevMonday, shiftDay(monday, -1))
  return { semanaDe: monday, puntos: cur.puntos, puntosPrev: prev.puntos, oros: cur.oros, dias3: cur.dias3 }
}

export type Fila = { uid: string; apodo: string; avatar: number; racha: number; puntos: number; oros: number; mejora: number; yo: boolean; lugar: number }

/** Lo que publicó cada quien. Si su semana guardada no es la de hoy, cuenta como cero (la tabla se reinicia el lunes). */
export type Publicado = { uid: string; apodo: string; avatar: number; racha: number; semanaDe?: string; puntos?: number; puntosPrev?: number; oros?: number; hoy?: { dia: string; puntos: number }; choques?: { dia: string; h: string[] }; medido?: { semana: string; medidas: number; total: number } }

export function tabla(lista: Publicado[], yo: string, today = dateKey()): { filas: Fila[]; lider: string | null; mejoro: string | null } {
  const monday = mondayOf(today)
  const filas = lista.map(p => {
    const vigente = p.semanaDe === monday
    const puntos = vigente ? Math.max(0, Math.min(42, p.puntos ?? 0)) : 0
    const prev = vigente ? Math.max(0, Math.min(42, p.puntosPrev ?? 0)) : (p.semanaDe === shiftDay(monday, -7) ? Math.min(42, p.puntos ?? 0) : 0)
    return { uid: p.uid, apodo: p.apodo, avatar: p.avatar, racha: p.racha, puntos, oros: vigente ? Math.max(0, p.oros ?? 0) : 0, mejora: puntos - prev, yo: p.uid === yo, lugar: 0 }
  }).sort((a, b) => b.puntos - a.puntos || b.oros - a.oros || a.apodo.localeCompare(b.apodo))
  filas.forEach((f, i) => { f.lugar = i > 0 && filas[i - 1].puntos === f.puntos && filas[i - 1].oros === f.oros ? filas[i - 1].lugar : i + 1 })
  const lider = filas.length > 1 && filas[0].puntos > 0 ? filas[0].uid : null
  const mejores = [...filas].filter(f => f.mejora > 0).sort((a, b) => b.mejora - a.mejora)
  const mejoro = mejores.length && filas.length > 1 ? mejores[0].uid : null
  return { filas, lider, mejoro }
}

/**
 * 5-dic-2026 (tarde) · Amigos más competitivo. Todo sale de lo que ya publica cada quien (apodo, puntos, oros,
 * racha) más dos cosas nuevas en el mismo JSON de estadísticas: los puntos de HOY y los choques de cinco.
 */
export type Rival = { tipo: 'alcanzar'; apodo: string; faltan: number } | { tipo: 'ganando'; apodo: string; ventaja: number } | { tipo: 'empate'; apodo: string } | null

/** A quién tienes justo arriba (y cuánto te falta para pasarlo) o, si vas primero, por cuánto le ganas al segundo. */
export function rivalDe(filas: Fila[]): Rival {
  const i = filas.findIndex(f => f.yo)
  if (i < 0 || filas.length < 2) return null
  const yo = filas[i]
  const arriba = filas.slice(0, i).reverse().find(f => f.puntos > yo.puntos)
  if (arriba) return { tipo: 'alcanzar', apodo: arriba.apodo, faltan: arriba.puntos - yo.puntos + 1 }
  const empatado = filas.find(f => !f.yo && f.puntos === yo.puntos)
  if (empatado) return { tipo: 'empate', apodo: empatado.apodo }
  const segundo = filas.find(f => !f.yo)!
  return { tipo: 'ganando', apodo: segundo.apodo, ventaja: yo.puntos - segundo.puntos }
}

/** Quién ganó la semana pasada (con lo que cada quien publicó como su semana anterior). Empate: nadie. */
export function campeonPasado(lista: Publicado[], today = dateKey()): { uid: string; apodo: string; puntos: number } | null {
  const monday = mondayOf(today)
  const prev = shiftDay(monday, -7)
  const pts = lista.map(p => ({ uid: p.uid, apodo: p.apodo, puntos: p.semanaDe === monday ? Math.min(42, p.puntosPrev ?? 0) : p.semanaDe === prev ? Math.min(42, p.puntos ?? 0) : 0 }))
    .filter(p => p.puntos > 0).sort((a, b) => b.puntos - a.puntos)
  if (pts.length < 2 && lista.length < 2) return null
  if (!pts.length || (pts[1] && pts[1].puntos === pts[0].puntos)) return null
  return pts[0]
}

/** Puntos de hoy de alguien, solo si lo que publicó es de hoy (si no, todavía no ha sumado nada hoy). */
export function puntosHoy(p: Publicado, today = dateKey()): number {
  return p.hoy && p.hoy.dia === today ? Math.max(0, Math.min(6, p.hoy.puntos)) : 0
}

/** La huella de un choque de cinco: de quién, para quién y qué día. Corta y sin el uid a la vista. */
export async function huellaChoque(de: string, para: string, dia: string): Promise<string> {
  const bytes = new TextEncoder().encode(`bambu-choque:${de}>${para}>${dia}`)
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return [...h.slice(0, 6)].map(b => b.toString(16).padStart(2, '0')).join('')
}

/** Choques de hoy, con la lista nueva (máximo 30). Si el día cambió, empieza vacía. */
export function sumarChoque(previo: { dia?: string; h?: string[] } | undefined, huella: string, dia: string): { dia: string; h: string[] } {
  const base = previo?.dia === dia && Array.isArray(previo.h) ? previo.h.filter(x => typeof x === 'string') : []
  return { dia, h: base.includes(huella) ? base : [...base, huella].slice(-30) }
}
