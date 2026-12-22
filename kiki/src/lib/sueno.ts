import type { Activity, AppData, HabitDef } from './model'
import type { RegReloj } from './nube'
import { shiftDay } from './jardin'
import { bedtime, hhmm, minutesOf } from './reminders'

export const SUENO_PREFIX = 'Sueño:'
export const AJUSTE_ID = 'sueno:ajuste'
export const TOLERANCIA = 20

export type Fases = { profundo: number; ligero: number; rem: number; despierto: number }
export type Noche = {
  day: string
  durmio?: boolean
  desperto?: boolean
  inicio?: string
  fin?: string
  minutos?: number
  puntos?: number
  fases?: Fases
  necesita?: number
  garmin?: boolean
  corregida?: boolean
}
export type Metas = { cama: string; despertar: string; horas: number }

export const idNoche = (day: string) => `sueno:${day}`
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/

export function metasSueno(data: AppData): Metas {
  const { reminders, sleepTarget } = data.settings
  return { cama: bedtime(reminders, sleepTarget), despertar: reminders.wake, horas: sleepTarget }
}

export function desfase(hora: string, meta: string): number {
  const d = (((minutesOf(hora) - minutesOf(meta)) % 1440) + 1440) % 1440
  return d > 720 ? d - 1440 : d
}
export const aTiempo = (hora: string, meta: string) => desfase(hora, meta) <= TOLERANCIA
export const duracion = (inicio: string, fin: string) => (((minutesOf(fin) - minutesOf(inicio)) % 1440) + 1440) % 1440

export function textoMinutos(min: number): string {
  const m = Math.max(0, Math.round(min)), h = Math.floor(m / 60), r = m % 60
  return !h ? `${r} min` : r ? `${h} h ${r} min` : `${h} h`
}

export function escribeNoche(n: Noche): string {
  const p: string[] = []
  if (n.durmio !== undefined) p.push(`d${+n.durmio}`)
  if (n.desperto !== undefined) p.push(`l${+n.desperto}`)
  if (n.inicio) p.push(`a${n.inicio}`)
  if (n.fin) p.push(`b${n.fin}`)
  if (n.minutos !== undefined) p.push(`t${Math.round(n.minutos)}`)
  if (n.puntos !== undefined) p.push(`p${Math.round(n.puntos)}`)
  if (n.fases) p.push(`f${[n.fases.profundo, n.fases.ligero, n.fases.rem, n.fases.despierto].map(Math.round).join(',')}`)
  if (n.necesita !== undefined) p.push(`n${Math.round(n.necesita)}`)
  if (n.garmin) p.push('g1')
  if (n.corregida) p.push('c1')
  return `${SUENO_PREFIX} ${p.join(' ')}`
}

const numero = (v: string, min: number, max: number) => { const n = Number(v); return v !== '' && Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : undefined }

export function leeNoche(a: Pick<Activity, 'id' | 'day' | 'note'>): Noche | null {
  if (a.id !== idNoche(a.day) || !a.note?.startsWith(SUENO_PREFIX)) return null
  const n: Noche = { day: a.day }
  for (const x of a.note.slice(SUENO_PREFIX.length).trim().split(/\s+/)) {
    const k = x[0], v = x.slice(1)
    if (k === 'd') n.durmio = v === '1'
    else if (k === 'l') n.desperto = v === '1'
    else if (k === 'a' && HORA.test(v)) n.inicio = v
    else if (k === 'b' && HORA.test(v)) n.fin = v
    else if (k === 't') n.minutos = numero(v, 1, 1200)
    else if (k === 'p') n.puntos = numero(v, 1, 100)
    else if (k === 'n') n.necesita = numero(v, 60, 900)
    else if (k === 'g') n.garmin = true
    else if (k === 'c') n.corregida = true
    else if (k === 'f') {
      const f = v.split(',').map(y => numero(y, 0, 1200))
      if (f.length === 4 && f.every(y => y !== undefined)) n.fases = { profundo: f[0]!, ligero: f[1]!, rem: f[2]!, despierto: f[3]! }
    }
  }
  return n
}

export function noches(data: AppData): Map<string, Noche> {
  const out = new Map<string, Noche>()
  for (const a of data.activities) { const n = a.id.startsWith('sueno:') ? leeNoche(a) : null; if (n) out.set(n.day, n) }
  return out
}
export const nocheDe = (data: AppData, day: string): Noche | null => noches(data).get(day) ?? null
export const contestada = (n: Noche | null | undefined) => !!n && n.durmio !== undefined && n.desperto !== undefined

const vivo = (h: HabitDef) => !h.archived
export const habitoDormir = (h: HabitDef) => /a mi hora|dormir/i.test(h.label) && !/pantalla|despert|levant/i.test(h.label)
export const habitoDespertar = (h: HabitDef) => /despert|levant/i.test(h.label) && !/tel[eé]fono|celular|pantalla/i.test(h.label)
export const habitosSueno = (data: AppData) => data.settings.habits.filter(h => vivo(h) && (habitoDormir(h) || habitoDespertar(h)))

export function suenoActivo(data: AppData): boolean {
  const aj = data.activities.find(a => a.id === AJUSTE_ID)
  if (aj) return !/apagado/.test(aj.note ?? '')
  return noches(data).size > 0 || habitosSueno(data).length > 0
}
export function ponSueno(data: AppData, on: boolean, day: string): AppData {
  const fila: Activity = { id: AJUSTE_ID, day: data.activities.find(a => a.id === AJUSTE_ID)?.day ?? day, kind: 'other', note: `Ajuste de sueño: ${on ? 'prendido' : 'apagado'}` }
  return { ...data, activities: [...data.activities.filter(a => a.id !== AJUSTE_ID), fila] }
}

export function guardaNoche(data: AppData, n: Noche): AppData {
  const fila: Activity = { id: idNoche(n.day), day: n.day, kind: 'other', note: escribeNoche(n) }
  const marca = new Map<string, boolean>()
  for (const h of data.settings.habits.filter(vivo)) {
    if (habitoDormir(h) && n.durmio !== undefined) marca.set(h.id, n.durmio)
    else if (habitoDespertar(h) && n.desperto !== undefined) marca.set(h.id, n.desperto)
  }
  const antes = data.habits[n.day] ?? []
  const dia = [...antes.filter(x => marca.get(x) !== false), ...[...marca].filter(([id, si]) => si && !antes.includes(id)).map(([id]) => id)]
  const igual = dia.length === antes.length && dia.every((x, i) => x === antes[i])
  return { ...data, activities: [...data.activities.filter(a => a.id !== fila.id), fila], habits: igual ? data.habits : { ...data.habits, [n.day]: dia } }
}

export function respuesta(day: string, m: Metas, inicio: string, fin: string, durmio = aTiempo(inicio, m.cama), desperto = aTiempo(fin, m.despertar)): Noche {
  const minutos = duracion(inicio, fin)
  return { day, durmio, desperto, inicio, fin, ...(minutos > 0 && minutos <= 1200 ? { minutos } : {}) }
}

export function corrige(n: Noche, durmio: boolean, desperto: boolean): Noche {
  return { ...n, durmio, desperto, ...(n.garmin ? { corregida: true } : {}) }
}

export function nocheReloj(r: RegReloj): Noche | null {
  if (r.tipo !== 'deporte' || r.nota !== 'sueno' || !/^\d{4}-\d{2}-\d{2}$/.test(r.dia)) return null
  const minutos = Math.round(r.cantidad / 60)
  const [p, inicio, fin, prof, lig, rem, desp, nec] = r.extra.split('~')
  if (!(minutos >= 30 && minutos <= 1200) || !HORA.test(inicio ?? '') || !HORA.test(fin ?? '')) return null
  const f = [prof, lig, rem, desp].map(x => numero(x ?? '', 0, 1200))
  const puntos = numero(p, 1, 100), necesita = numero(nec ?? '', 60, 900)
  return { day: r.dia, inicio, fin, minutos, garmin: true, ...(puntos ? { puntos } : {}), ...(necesita ? { necesita } : {}), ...(f.every(x => x !== undefined) && f.some(x => x! > 0) ? { fases: { profundo: f[0]!, ligero: f[1]!, rem: f[2]!, despierto: f[3]! } } : {}) }
}

export function ponGarmin(data: AppData, g: Noche): AppData {
  const ya = nocheDe(data, g.day), m = metasSueno(data)
  const nueva: Noche = { ...g, garmin: true, ...(ya?.corregida
    ? { durmio: ya.durmio, desperto: ya.desperto, corregida: true }
    : { durmio: aTiempo(g.inicio!, m.cama), desperto: aTiempo(g.fin!, m.despertar) }) }
  if (ya?.garmin && ya.inicio === g.inicio && ya.fin === g.fin) { nueva.durmio = ya.durmio; nueva.desperto = ya.desperto }
  return ya && escribeNoche(ya) === escribeNoche(nueva) ? data : guardaNoche(data, nueva)
}

export type Resumen = { dias: { day: string; n: Noche | null }[]; con: Noche[]; promedio: number | null; puntos: number | null; bien: number; medidas: number; varia: number | null }

const media = (v: number[]) => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null

export function resumenSueno(data: AppData, today: string, dias: number): Resumen {
  const todas = noches(data)
  const lista = Array.from({ length: dias }, (_, i) => { const day = shiftDay(today, i - dias + 1); return { day, n: todas.get(day) ?? null } })
  const con = lista.flatMap(x => x.n ? [x.n] : [])
  const m = metasSueno(data)
  const camas = con.flatMap(n => n.inicio ? [desfase(n.inicio, m.cama)] : [])
  const centro = media(camas)
  return {
    dias: lista, con,
    promedio: media(con.flatMap(n => n.minutos ? [n.minutos] : [])),
    puntos: media(con.flatMap(n => n.puntos ? [n.puntos] : [])),
    bien: con.filter(n => n.durmio && n.desperto).length,
    medidas: con.filter(contestada).length,
    varia: camas.length >= 3 && centro !== null ? Math.round(media(camas.map(x => Math.abs(x - centro)))!) : null,
  }
}

export function seguidas(data: AppData, today: string, cumple: (n: Noche) => boolean): number {
  const todas = noches(data)
  let d = todas.has(today) ? today : shiftDay(today, -1), k = 0
  for (let n = todas.get(d); n && contestada(n) && cumple(n); n = todas.get(d)) { k++; d = shiftDay(d, -1) }
  return k
}

export type Consejo = { titulo: string; texto: string; corta?: boolean }

export function consejoSueno(data: AppData, today: string): Consejo | null {
  const m = metasSueno(data), hoy = nocheDe(data, today), r = resumenSueno(data, today, 7)
  if (!r.con.length) return null
  const meta = m.horas * 60
  if (hoy?.minutos && (hoy.minutos <= Math.max(300, meta - 150) || (hoy.puntos !== undefined && hoy.puntos < 60)))
    return { titulo: `Dormiste ${textoMinutos(hoy.minutos)}`, texto: `Hoy conviene la rutina corta y acostarte a las ${m.cama}.`, corta: true }
  const tarde = seguidas(data, today, n => n.durmio === false)
  if (tarde >= 2) {
    const prom = media(r.con.slice(-tarde).flatMap(n => n.inicio ? [desfase(n.inicio, m.cama)] : []))
    const paso = prom !== null && prom > 60 ? hhmm(Math.round((minutesOf(m.cama) + prom - 30) / 5) * 5) : m.cama
    return { titulo: `Llevas ${tarde} noches tarde`, texto: paso === m.cama ? `Hoy acuéstate a las ${paso}.` : `Hoy acuéstate a las ${paso}, media hora antes que tu promedio. Así llegas poco a poco a las ${m.cama}.` }
  }
  if (r.varia !== null && r.varia > 45) return { titulo: 'Tu horario cambia mucho', texto: `Te acuestas con ${textoMinutos(r.varia)} de diferencia. Escoge una hora y repítela, también en fin de semana.` }
  if (r.promedio !== null && r.con.length >= 3 && r.promedio < meta - 45) return { titulo: `Te faltan ${textoMinutos(meta - r.promedio)} por noche`, texto: `Tu meta son ${m.horas} h. Acuéstate 15 minutos antes esta semana.` }
  const bien = seguidas(data, today, n => !!n.durmio && !!n.desperto)
  if (bien >= 2) return { titulo: `${bien} noches seguidas a tu hora`, texto: `Vas muy bien. Hoy toca a las ${m.cama}.` }
  return { titulo: `Hoy, a dormir a las ${m.cama}`, texto: `Así completas tus ${m.horas} h antes de las ${m.despertar}.` }
}
