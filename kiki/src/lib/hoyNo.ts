import type { Activity, AppData } from './model'

const ID = /^hoyno:(\d{4}-\d{2}-\d{2}):\d+$/
const NOTA = 'Hoy no: '
const memoria = new WeakMap<Activity[], Map<string, string[]>>()

function guardados(data: AppData): Map<string, string[]> {
  const ya = memoria.get(data.activities)
  if (ya) return ya
  const out = new Map<string, string[]>()
  for (const a of data.activities) {
    const day = ID.exec(a.id)?.[1]
    if (!day || !a.note?.startsWith(NOTA)) continue
    out.set(day, [...new Set([...(out.get(day) ?? []), a.note.slice(NOTA.length)])])
  }
  memoria.set(data.activities, out)
  return out
}
export function hoyNoDe(data: AppData, day: string): string[] {
  const h = data.settings.hoyNo
  return h && h.day === day ? h.names : guardados(data).get(day) ?? []
}
export function ponerHoyNo(data: AppData, day: string, names: string[]): AppData {
  const antes = data.settings.hoyNo
  const pasa = antes && antes.day !== day ? antes : null
  const sobra = (a: Activity) => { const d = ID.exec(a.id)?.[1]; return d !== undefined && (d === day || d === pasa?.day) }
  const filas: Activity[] = (pasa?.names ?? []).map((n, i) => ({ id: `hoyno:${pasa!.day}:${i}`, day: pasa!.day, kind: 'other', note: `${NOTA}${n}` }))
  const activities = filas.length || data.activities.some(sobra) ? [...data.activities.filter(a => !sobra(a)), ...filas] : data.activities
  return { ...data, activities, settings: { ...data.settings, hoyNo: names.length ? { day, names } : undefined } }
}
