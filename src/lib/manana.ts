import type { AppData, HabitDef } from './model'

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

/** Con una o dos preguntas no hay "mañana perfecta": se felicita desde tres. */
export function morningTitle(yes: number, total: number): string {
  if (total >= 3 && yes === total) return '¡Mañana perfecta!'
  if (total < 3) return yes === total ? 'Listo, quedó anotado' : 'Anotado. Mañana se puede'
  return `${yes} de ${total} listos`
}

/** Lo que puedes preguntarte al despertar: lo tuyo (activo o guardado) y las dos sugerencias que te falten. */
export function morningOptions(data: AppData): { habit: HabitDef; on: boolean }[] {
  const mine = data.settings.habits.filter(h => h.when === 'manana')
  const has = (re: RegExp) => mine.some(h => re.test(h.label))
  const extra = [...(has(BED) ? [] : [BED_MORNING]), ...(has(PHONE) ? [] : [PHONE_MORNING])]
  return [...mine.map(habit => ({ habit, on: !habit.archived })), ...extra.map(habit => ({ habit, on: false }))].sort((a, b) => rank(a.habit) - rank(b.habit))
}

export function toggleMorning(data: AppData, habit: HabitDef): AppData {
  const old = data.settings.habits.find(h => h.id === habit.id)
  const { archived: _, ...alive } = old ?? habit
  const active = !!old && !old.archived && old.when === 'manana'
  const next: HabitDef = active ? { ...old, archived: true } : { ...alive, when: 'manana' }
  return { ...data, settings: { ...data.settings, habits: old ? data.settings.habits.map(h => h.id === habit.id ? next : h) : [...data.settings.habits, next] } }
}

export function morningQuestion(h: HabitDef): string {
  if (/a mi hora/i.test(h.label)) return '¿Dormiste a tu hora?'
  if (/pantalla/i.test(h.label)) return '¿Dejaste las pantallas antes de dormir?'
  if (BED.test(h.label) || h.id === 'cama') return '¿Tendiste tu cama?'
  if (PHONE.test(h.label)) return '¿Esperaste una hora antes de usar el teléfono?'
  return `¿${h.label}?`
}
