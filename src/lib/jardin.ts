import { activeHabits, dateKey, modulesOf, type AppData, type HabitDef } from './model'
import { realReading } from './progress'
import { routineFor, routineProgress, usesCoach } from './rutina'
import { walkDone, walkProgress } from './cardio'
import { anillosDe, cuerpoAplica } from './anillos'
import { porDatos, seriesDel } from './memo'
import { creditoDeporte } from './deportes'

export const GOOD = 0.8

/**
 * La racha (la flama de arriba): días en que cerraste al menos un círculo POR ALGO QUE HICISTE. Decisión de
 * Gael del 1-dic (issue #6): antes pedía el 80% de todo el día y con 220 días seguidos leyendo marcaba 0.
 * Cuerpo cerrado por descanso no suma (eso lo cubre el comodín). Con el coach, los días pasados no tienen
 * plan guardado y Cuerpo saldría cerrado todos: ahí cuenta si entrenaste o caminaste. El 80% sigue dando su XP.
 */
export function rachaOn(data: AppData, day: string): boolean {
  const a = anillosDe(data, day)
  if ((a.mente ?? 0) >= 1 || (a.alma ?? 0) >= 1) return true
  // 4-dic: escalar, jugar fútbol o cualquier deporte en serio es algo que HICISTE, no un descanso.
  if (creditoDeporte(data, day) >= 1) return true
  if (!modulesOf(data.settings).training && !data.settings.walkDaily) return false
  if (usesCoach(data)) return seriesDel(data, day).length > 0 || (!!data.settings.walkDaily && walkProgress(data, day) >= 1)
  return a.cuerpo >= 1 && cuerpoAplica(data, day)
}
export const WAKE_PREFIX = 'Despertar:'

export function shiftDay(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + n)
  return dateKey(d)
}

export function habitOn(data: AppData, habit: HabitDef, day: string): boolean {
  if ((data.habits[day] ?? []).includes(habit.id)) return true
  if (habit.auto === 'training') return seriesDel(data, day).length > 0 || creditoDeporte(data, day) >= 1
  if (habit.auto === 'reading') return data.reading.some(r => r.day === day && realReading(r))
  if (habit.auto === 'bible') return data.bible.some(b => b.day === day)
  return false
}

export function tasksFor(data: AppData, day: string) {
  return data.tasks.filter(t => t.status !== 'archived' && (t.dueDate === day || (t.status === 'done' && t.completedOn === day && !t.dueDate)))
}

export type DayScore = { day: string; done: number; total: number; pct: number; trained: number | null }
// Caché por objeto de datos (memo.ts): el jardín, la flama, Brote y el widget piden el mismo día varias veces.
export const dayScore = porDatos((data: AppData, day: string): DayScore => {
  const habits = activeHabits(data.settings)
  let done = habits.filter(h => habitOn(data, h, day)).length
  let total = habits.length
  const rt = data.settings.modules?.training === false ? null : routineFor(data, day)
  let trained: number | null = null
  if (rt) {
    const p = routineProgress(data, day, rt)
    trained = p.total ? p.done / p.total : 0
    done += trained
    total += 1
  }
  const tasks = tasksFor(data, day)
  done += tasks.filter(t => t.status === 'done').length
  total += tasks.length
  if (data.settings.walkDaily) {
    total += 1
    if (walkDone(data, day)) done += 1
  }
  if (data.settings.modules?.reading !== false) {
    total += 1
    if (data.reading.some(r => r.day === day && realReading(r))) done += 1
  }
  return { day, done, total, pct: total ? Math.min(1, done / total) : 0, trained }
})

export function stage(pct: number): 0 | 1 | 2 | 3 | 4 {
  if (pct <= 0) return 0
  if (pct < 0.4) return 1
  if (pct < GOOD) return 2
  if (pct < 1) return 3
  return 4
}

// El primer día con algo registrado. Antes juntaba y ORDENABA todo el historial en cada llamada; ahora una pasada
// buscando el mínimo, una vez por objeto de datos (regresión v14, 1-dic).
export const firstDay = porDatos((data: AppData, today: string): string => {
  let min = today
  const ve = (d: string | undefined) => { if (d && d < min) min = d }
  for (const d in data.habits) ve(d)
  for (const s of data.sets) ve(s.day)
  for (const t of data.tasks) ve(t.completedOn)
  for (const r of data.reading) ve(r.day)
  for (const a of data.activities) ve(a.day)
  return min
})

export type GardenStats = { current: number; best: number; week: number; month: number; perfect: number; trainings: number; started: string; frozen: string[]; freezeWeek: string | null }
const mondayKey = (d: string) => shiftDay(d, -((new Date(`${d}T12:00:00`).getDay() + 6) % 7))
export function gardenStats(data: AppData, today = dateKey()): GardenStats { return jardinDe(data, today) }
const jardinDe = porDatos((data: AppData, today: string): GardenStats => {
  const start = firstDay(data, today)
  const good = new Set<string>()
  const frozen: string[] = []
  const used = new Set<string>()
  let perfect = 0
  for (let d = start, i = 0; d <= today && i < 800; d = shiftDay(d, 1), i++) {
    if (rachaOn(data, d)) good.add(d)
    else if (d < today && !used.has(mondayKey(d))) { used.add(mondayKey(d)); frozen.push(d) }
    if (dayScore(data, d).pct >= 1) perfect++
  }
  const keep = new Set([...good, ...frozen])
  let current = 0
  for (let a = good.has(today) ? today : shiftDay(today, -1); keep.has(a) && a >= start; a = shiftDay(a, -1)) if (good.has(a)) current++
  let run = 0, best = 0
  for (let d = start, i = 0; d <= today && i < 800; d = shiftDay(d, 1), i++) {
    if (keep.has(d)) { if (good.has(d)) run++; best = Math.max(best, run) } else if (d < today) run = 0
  }
  const st = { current, best }
  const thisMonday = mondayKey(today)
  const freezeWeek = frozen.find(d => d >= thisMonday) ?? null
  const avg = (from: string) => {
    const rows: number[] = []
    for (let d = from < start ? start : from; d <= today; d = shiftDay(d, 1)) rows.push(dayScore(data, d).pct)
    return rows.length ? rows.reduce((a, b) => a + b, 0) / rows.length : 0
  }
  const monday = shiftDay(today, -((new Date(`${today}T12:00:00`).getDay() + 6) % 7))
  const month = `${today.slice(0, 7)}-01`
  const trainings = new Set(data.sets.filter(s => s.day >= month && s.day <= today).map(s => s.day)).size
  return { current: st.current, best: st.best, week: avg(monday), month: avg(month), perfect, trainings, started: start, frozen, freezeWeek }
})

export function habitFrequency(data: AppData, habit: HabitDef, today: string, days = 28): { marks: boolean[]; pct: number } {
  const marks = Array.from({ length: days }, (_, i) => habitOn(data, habit, shiftDay(today, i - days + 1)))
  return { marks, pct: marks.filter(Boolean).length / days }
}

export function gardenWeeks(today: string, weeks: number): string[][] {
  const monday = shiftDay(today, -((new Date(`${today}T12:00:00`).getDay() + 6) % 7))
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => shiftDay(monday, (w - weeks + 1) * 7 + d)))
}

export function wakeOn(data: AppData, day: string): string | null {
  const row = data.activities.filter(a => a.day === day && a.kind === 'other' && a.note?.startsWith(WAKE_PREFIX)).at(0)
  return row ? row.note!.slice(WAKE_PREFIX.length).trim() : null
}
