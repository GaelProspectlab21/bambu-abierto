import { activeHabits, type Activity, type AppData, type HabitDef } from './model'

export const BED_MORNING: HabitDef = { id: 'cama', label: 'Tender la cama', mark: 'T', when: 'manana' }
export const PHONE_MORNING: HabitDef = { id: 'tel-hora', label: 'Una hora sin teléfono al despertar', mark: 'U', when: 'manana' }
const SLEEP = /dormir|pantalla|desvel/i
const BED = /cama/i
const PHONE = /tel[eé]fono|celular/i

function rank(h: HabitDef): number {
  if (/a mi hora|dormir/i.test(h.label) && !/pantalla/i.test(h.label)) return 0
  if (SLEEP.test(h.label)) return 1
  if (BED.test(h.label) || h.id === 'cama') return 2
  if (PHONE.test(h.label)) return 3
  return 4
}

export function setupMorning(data: AppData): AppData {
  let habits = data.settings.habits.map(h => !h.archived && (SLEEP.test(h.label) || BED.test(h.label) || h.id === 'cama' || PHONE.test(h.label)) ? { ...h, when: 'manana' as const } : h)
  if (!habits.some(h => !h.archived && (h.id === 'cama' || BED.test(h.label)))) habits = [...habits.filter(h => h.id !== 'cama'), BED_MORNING]
  if (!habits.some(h => !h.archived && PHONE.test(h.label))) habits = [...habits.filter(h => h.id !== PHONE_MORNING.id), PHONE_MORNING]
  return { ...data, settings: { ...data.settings, habits, morningSetup: true } }
}

export function morningHabits(data: AppData): HabitDef[] {
  return data.settings.habits.filter(h => !h.archived && h.when === 'manana').sort((a, b) => rank(a) - rank(b))
}

export const DESDE_APARTE = '2026-12-28'
const FALLADA = /^manana:(\d{4}-\d{2}-\d{2}):(.+)$/

export function habitosDe(data: AppData, day: string): HabitDef[] {
  return activeHabits(data.settings).filter(h => h.when !== 'manana' || day < DESDE_APARTE)
}
export function habitosDeLista(data: AppData): HabitDef[] {
  return activeHabits(data.settings).filter(h => h.when !== 'manana')
}
export function falladas(data: AppData, day: string): string[] {
  return data.activities.flatMap(a => { const m = a.day === day ? FALLADA.exec(a.id) : null; return m && m[1] === day ? [m[2]] : [] })
}
export function lograda(data: AppData, day: string, id: string): boolean {
  return (data.habits[day] ?? []).includes(id)
}
export function contestada(data: AppData, day: string, id: string): boolean {
  return lograda(data, day, id) || falladas(data, day).includes(id)
}
export function contestar(data: AppData, day: string, h: HabitDef, si: boolean): AppData {
  if (contestada(data, day, h.id)) return data
  if (si) return { ...data, habits: { ...data.habits, [day]: [...(data.habits[day] ?? []), h.id] } }
  const fila: Activity = { id: `manana:${day}:${h.id}`, day, kind: 'other', note: `No lo logré: ${h.label}` }
  return { ...data, activities: [...data.activities, fila] }
}
export function morningDone(data: AppData, day: string): { logradas: number; contestadas: number; total: number } {
  const list = morningHabits(data), no = new Set(falladas(data, day))
  const logradas = list.filter(h => lograda(data, day, h.id)).length
  return { logradas, contestadas: list.filter(h => lograda(data, day, h.id) || no.has(h.id)).length, total: list.length }
}

export function morningQuestion(h: HabitDef): string {
  if (/a mi hora/i.test(h.label)) return '¿Dormiste a tu hora?'
  if (/pantalla/i.test(h.label)) return '¿Dejaste las pantallas antes de dormir?'
  if (BED.test(h.label) || h.id === 'cama') return '¿Tendiste tu cama?'
  if (PHONE.test(h.label)) return '¿Esperaste una hora antes de usar el teléfono?'
  return `¿${h.label}?`
}
