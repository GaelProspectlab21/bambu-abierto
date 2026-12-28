import type { Activity, AppData } from './model'
import { bedtime, hhmm, minutesOf } from './reminders'

export const ADAPTAR_ID = 'sueno:adaptar'
export const PASO_HORARIO = 30
export const cuantasNoches = (n: number) => n === 1 ? '1 noche' : `${n} noches`
export const enNoches = (n: number) => n === 1 ? 'en 1 noche' : `en unas ${n} noches`
export const NOCHES_FIJAR = 7
export const YA_ESTA = 20
const NOTA = /^Horario nuevo: a([01]\d|2[0-3]):([0-5]\d) b([01]\d|2[0-3]):([0-5]\d) m([01]\d|2[0-3]):([0-5]\d)$/
const a5 = (m: number) => Math.round(m / 5) * 5
const vuelta = (de: string, a: string) => { const d = (((minutesOf(de) - minutesOf(a)) % 1440) + 1440) % 1440; return d > 720 ? d - 1440 : d }

export type Horas = { cama: string; despertar: string }
export type Plan = Horas & { inicio: string; meta: string }
export type PasoHorario = Horas & { dia: number; total: number; faltan: number; repite: number; llego: boolean; fijas: number; termino: boolean }

export function leePlan(data: AppData): Plan | null {
  const a = data.activities.find(x => x.id === ADAPTAR_ID), n = a?.note?.match(NOTA)
  return a && n ? { inicio: a.day, cama: `${n[1]}:${n[2]}`, despertar: `${n[3]}:${n[4]}`, meta: `${n[5]}:${n[6]}` } : null
}

const lejos = (h: Horas, meta: string, horas: number) => {
  const cama = hhmm(minutesOf(meta) - horas * 60)
  return { cama, c: Math.max(0, vuelta(h.cama, cama)), w: Math.max(0, vuelta(h.despertar, meta)) }
}
export function nochesPara(h: Horas, meta: string, horas: number): number {
  const { c, w } = lejos(h, meta, horas), m = Math.max(c, w)
  return m <= YA_ESTA ? 0 : Math.ceil(m / PASO_HORARIO)
}
const enPaso = (plan: Horas, meta: string, horas: number, dia: number): Horas & { total: number } => {
  const { cama, c, w } = lejos(plan, meta, horas), m = Math.max(c, w), queda = Math.max(0, m - PASO_HORARIO * dia)
  return { cama: hhmm(minutesOf(cama) + Math.min(c, queda)), despertar: hhmm(minutesOf(meta) + Math.min(w, queda)), total: Math.ceil(m / PASO_HORARIO) }
}
export const caminoDe = (h: Horas, meta: string, horas: number): Horas[] => Array.from({ length: Math.max(1, enPaso(h, meta, horas, 0).total) }, (_, i) => enPaso(h, meta, horas, i + 1))
export function horasCreibles(h: Horas): boolean {
  const d = (((minutesOf(h.despertar) - minutesOf(h.cama)) % 1440) + 1440) % 1440
  return d >= 180 && d <= 840
}

export function pasoDe(data: AppData, hasta?: string): PasoHorario | null {
  const plan = leePlan(data)
  if (!plan) return null
  const { total } = enPaso(plan, plan.meta, data.settings.sleepTarget, 0)
  let hechas = 0, repite = 0
  const pasadas = data.activities.filter(a => a.id === `sueno:${a.day}` && a.day > plan.inicio && (!hasta || a.day < hasta)).sort((a, b) => a.day.localeCompare(b.day))
  for (const a of pasadas) {
    const x = a.note?.split(/\s+/) ?? [], d = x.includes('d1') || x.includes('d0'), l = x.includes('l1') || x.includes('l0')
    if (!d || !l) continue
    if (x.includes('d1') && x.includes('l1')) { hechas++; repite = 0 } else repite++
  }
  const dia = Math.min(hechas + 1, total), { cama, despertar } = enPaso(plan, plan.meta, data.settings.sleepTarget, dia), fijas = Math.max(0, hechas - total)
  return {
    cama, despertar, dia, total, faltan: Math.max(0, total - hechas), repite, llego: hechas >= total, fijas, termino: fijas >= NOCHES_FIJAR,
  }
}

const conHora = (data: AppData, wake: string): AppData => data.settings.reminders.wake === wake ? data : { ...data, settings: { ...data.settings, reminders: { ...data.settings.reminders, wake } } }
const sinPlan = (data: AppData): AppData => ({ ...data, activities: data.activities.filter(a => a.id !== ADAPTAR_ID) })

export function alDia(data: AppData): AppData {
  const p = pasoDe(data)
  return !p ? data : p.termino ? conHora(sinPlan(data), leePlan(data)!.meta) : conHora(data, p.despertar)
}
export function empiezaPlan(data: AppData, h: Horas, meta: string, day: string): AppData {
  const fila: Activity = { id: ADAPTAR_ID, day, kind: 'other', note: `Horario nuevo: a${h.cama} b${h.despertar} m${meta}` }
  return alDia({ ...data, activities: [...data.activities.filter(a => a.id !== ADAPTAR_ID), fila] })
}
export const dejaPlan = (data: AppData): AppData => sinPlan(data)

export const metaDespertar = (data: AppData): string => leePlan(data)?.meta ?? data.settings.reminders.wake
export const metaDormir = (data: AppData): string => bedtime({ ...data.settings.reminders, wake: metaDespertar(data) }, data.settings.sleepTarget)
export function ponMeta(data: AppData, meta: string): AppData {
  const plan = leePlan(data)
  return plan ? empiezaPlan(data, plan, meta, plan.inicio) : conHora(data, meta)
}
export const ponHorasMeta = (data: AppData, horas: number): AppData => alDia({ ...data, settings: { ...data.settings, sleepTarget: horas } })

type Rato = { day: string; inicio?: string; fin?: string }
export function horasDeHoy(data: AppData, noches: Rato[]): Horas | null {
  const con = noches.filter(n => n.inicio && n.fin)
  if (!con.length) return null
  const meta = metaDespertar(data), cama = metaDormir(data), junta = (f: (n: Rato) => number) => a5(con.reduce((a, n) => a + f(n), 0) / con.length)
  return { cama: hhmm(minutesOf(cama) + junta(n => vuelta(n.inicio!, cama))), despertar: hhmm(minutesOf(meta) + junta(n => vuelta(n.fin!, meta))) }
}
export function desdeDondeVoy(data: AppData, noches: Rato[], day: string): AppData {
  const plan = leePlan(data), p = pasoDe(data)
  if (!plan || !p) return data
  const h = horasDeHoy(data, noches) ?? p, tarde = (a: string, b: string) => vuelta(a, b) >= 0 ? a : b
  return empiezaPlan(data, { cama: tarde(h.cama, p.cama), despertar: tarde(h.despertar, p.despertar) }, plan.meta, day)
}

export const SECCION_ID = 'sueno:seccion'
const PRENDIDA = 'Sección de sueño: lista', APAGADA = 'Sección de sueño: apagada'
const notaSeccion = (data: AppData) => data.activities.find(a => a.id === SECCION_ID)?.note
export const suenoApagado = (data: AppData) => notaSeccion(data) === APAGADA
export const faltaPreguntar = (data: AppData) => !leePlan(data) && notaSeccion(data) !== PRENDIDA
export function ponSeccion(data: AppData, como: 'lista' | 'apagada' | 'preguntar', day: string): AppData {
  const resto = data.activities.filter(a => a.id !== SECCION_ID)
  return { ...data, activities: como === 'preguntar' ? resto : [...resto, { id: SECCION_ID, day, kind: 'other', note: como === 'lista' ? PRENDIDA : APAGADA }] }
}
export function contestaSueno(data: AppData, r: { meta: string; horas: number; ahora?: Horas }, day: string): AppData {
  const con = ponSeccion(conHora({ ...sinPlan(data), settings: { ...data.settings, sleepTarget: r.horas } }, r.meta), 'lista', day)
  return r.ahora && nochesPara(r.ahora, r.meta, r.horas) ? empiezaPlan(con, r.ahora, r.meta, day) : con
}

export const FUENTES_HORARIO = [
  { nombre: 'Johns Hopkins', url: 'https://www.hopkinsmedicine.org/health/wellness-and-prevention/how-to-sleep-well-despite-changes-in-your-schedule' },
  { nombre: 'Universidad de Pensilvania', url: 'https://www.med.upenn.edu/cbti/assets/user-content/documents/Lack_BrightLightTreatmentofInsomnia.pdf' },
  { nombre: 'NIOSH', url: 'https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod8/04.html' },
]
