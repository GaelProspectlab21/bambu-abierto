import type { Activity, AppData } from './model'
import { esNotaCamara, mondayOf } from './libre'

export type TipoSello = 'camara' | 'garmin'
const JUEGO = /^(aventura|temporada|mazmorra):/

export const selloSerie = (s: { note?: string }): TipoSello | null => esNotaCamara(s.note) ? 'camara' : null
export const selloActividad = (a: Pick<Activity, 'id' | 'editada'>): TipoSello | null => a.id.startsWith('reloj-') && !a.editada ? 'garmin' : null

export type Medido = { semana: string; medidas: number; total: number }
export function medidoSemana(data: AppData, hoy: string): Medido {
  const semana = mondayOf(hoy)
  const dentro = (d: string) => d >= semana && d <= hoy
  const series = data.sets.filter(s => dentro(s.day) && !JUEGO.test(s.note ?? '') && ((s.reps ?? 0) > 0 || (s.seconds ?? 0) > 0))
  const deportes = data.settings.actividadPrivada ? [] : data.activities.filter(a => dentro(a.day) && !!a.deporte && !a.privada)
  return { semana, medidas: series.filter(s => selloSerie(s)).length + deportes.filter(a => selloActividad(a)).length, total: series.length + deportes.length }
}
export function leerMedido(v: unknown): Medido | undefined {
  const o = v as Partial<Medido> | null
  return o && typeof o === 'object' && typeof o.semana === 'string' && typeof o.medidas === 'number' && typeof o.total === 'number' ? { semana: o.semana, medidas: o.medidas, total: o.total } : undefined
}
export function pctMedido(m: Medido | undefined, hoy: string): number | null {
  if (!m || m.semana !== mondayOf(hoy) || m.total <= 0) return null
  return Math.max(0, Math.min(100, Math.round(m.medidas / m.total * 100)))
}
export const textoMedido = (m: Medido | undefined, hoy: string): string => {
  const p = pctMedido(m, hoy)
  return p === null ? 'sin series esta semana' : `${p}% medido`
}
