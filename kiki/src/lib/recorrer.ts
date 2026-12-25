import { makeId, type Activity, type AppData, type Routine } from './model'

export type Recorrido = { lunes: string; desde: number; hasta: number }
type Dia = { rt: Routine | null; origen: number }

const ID = /^semana:(\d{4}-\d{2}-\d{2}):/
const NOTA = /^Rutina recorrida: ([0-6]) a ([0-6])$/
const memoria = new WeakMap<Activity[], Map<string, Recorrido>>()

export function masDias(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function lunesDe(day: string): string {
  return masDias(day, -((new Date(`${day}T12:00:00`).getDay() + 6) % 7))
}
function leidos(data: AppData): Map<string, Recorrido> {
  const ya = memoria.get(data.activities)
  if (ya) return ya
  const out = new Map<string, Recorrido>()
  const filas = data.activities.filter(a => ID.test(a.id)).sort((a, b) => a.id.localeCompare(b.id))
  for (const a of filas) {
    const lunes = ID.exec(a.id)![1], m = NOTA.exec(a.note ?? '')
    if (!m || out.has(lunes) || Number(m[1]) >= Number(m[2])) continue
    out.set(lunes, { lunes, desde: Number(m[1]), hasta: Number(m[2]) })
  }
  memoria.set(data.activities, out)
  return out
}
export function recorridoDe(data: AppData, day: string): Recorrido | null {
  return leidos(data).get(lunesDe(day)) ?? null
}
export function origenDe(data: AppData, day: string, indice: number): number {
  const r = recorridoDe(data, day)
  return !r || indice < r.desde || indice > r.hasta ? indice : indice === r.desde ? r.hasta : indice - 1
}
export function semanaDe(data: AppData, day: string, week: (Routine | null)[]): Dia[] {
  return week.map((_, i) => { const origen = origenDe(data, day, i); return { rt: week[origen], origen } })
}
export function esDescanso(rt: Routine | null): boolean {
  return !rt || !rt.items.length || /descanso/i.test(rt.title)
}
export function libreDesde(week: (Routine | null)[], desde: number): number | null {
  if (esDescanso(week[desde])) return null
  for (let i = desde + 1; i < 7; i++) if (esDescanso(week[i])) return i
  return null
}
export function recorrer(data: AppData, day: string, desde: number, hasta: number): AppData {
  if (recorridoDe(data, day) || desde < 0 || hasta > 6 || desde >= hasta) return data
  const fila: Activity = { id: `semana:${lunesDe(day)}:${makeId().slice(0, 8)}`, day, kind: 'other', note: `Rutina recorrida: ${desde} a ${hasta}` }
  return { ...data, activities: [...data.activities, fila] }
}
export function sinRecorrer(data: AppData, day: string): AppData {
  const lunes = lunesDe(day)
  return { ...data, activities: data.activities.filter(a => ID.exec(a.id)?.[1] !== lunes) }
}
