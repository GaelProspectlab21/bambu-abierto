/**
 * Tareas (v11.2): lo que importa HOY primero, el sapo del día y la semana como tablero.
 *
 * El sapo: la tarea que más flojera o miedo te da. Si te la comes primero, lo demás del día se
 * siente fácil (Brian Tracy, "Eat That Frog", sobre la frase atribuida a Mark Twain). Uno por día.
 */
import type { AppData } from './model'
import type { PersonalTask, Repite } from './personal'
import { shiftDay } from './jardin'

export const REPITE_TXT: Record<Repite, string> = { semana: 'Cada semana', quincena: 'Cada 2 semanas', mes: 'Cada mes' }

const pad = (n: number) => String(n).padStart(2, '0')
/** Una vuelta: 7 días, 14 días o el mismo día del mes siguiente (el 31 cae en el último día si el mes es corto). */
export function sumarRepite(day: string, cada: Repite): string {
  if (cada === 'semana') return shiftDay(day, 7)
  if (cada === 'quincena') return shiftDay(day, 14)
  const [y, m, d] = day.split('-').map(Number)
  const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1
  return `${ny}-${pad(nm)}-${pad(Math.min(d, new Date(ny, nm, 0).getDate()))}`
}

/**
 * La siguiente vez de una tarea que se repite. Cuenta desde SU fecha (así "cada sábado" sigue cayendo en
 * sábado aunque la hagas el lunes) y siempre cae después del día en que la hiciste.
 */
export function proximaVez(t: PersonalTask, hechoEl: string): string | undefined {
  if (!t.repite) return undefined
  let next = sumarRepite(t.dueDate ?? hechoEl, t.repite)
  for (let i = 0; next <= hechoEl && i < 400; i++) next = sumarRepite(next, t.repite)
  return next
}
const idSiguiente = (t: PersonalTask, next: string) => `${t.serie ?? t.id}@${next}`

/**
 * Única puerta para marcar tareas hechas (lista, semana, sapo y bloque de enfoque). Las que se repiten
 * dejan lista la siguiente vez. Si esa vez ya existía (la deshiciste y la vuelves a marcar), revive.
 */
export function completarTareas(tasks: PersonalTask[], ids: string[], day: string, now = Date.now()): PersonalTask[] {
  const nuevas: PersonalTask[] = [], revivir = new Set<string>()
  const out = tasks.map(t => {
    if (!ids.includes(t.id) || t.status === 'done' || t.status === 'archived') return t
    const next = proximaVez(t, day)
    if (next) {
      const id = idSiguiente(t, next)
      if (tasks.some(x => x.id === id)) revivir.add(id)
      else if (!nuevas.some(x => x.id === id)) nuevas.push({
        id, text: t.text, status: 'pending', minutes: t.minutes, level: t.level, updatedAt: now, notes: t.notes ?? '', project: t.project ?? '',
        subtasks: (t.subtasks ?? []).map(s => ({ ...s, done: false })), dueDate: next, repite: t.repite, serie: t.serie ?? t.id,
      })
    }
    return { ...t, status: 'done' as const, completedOn: day, updatedAt: now }
  })
  return [...nuevas, ...out.map(t => revivir.has(t.id) && t.status === 'archived' ? { ...t, status: 'pending' as const, updatedAt: now } : t)]
}

/** Deshace una hecha. Si se repetía, la siguiente vez que nació al marcarla se va (si nadie la tocó). */
export function desmarcarTarea(tasks: PersonalTask[], id: string, now = Date.now()): PersonalTask[] {
  const t = tasks.find(x => x.id === id)
  if (!t || t.status !== 'done') return tasks
  const next = t.completedOn ? proximaVez(t, t.completedOn) : undefined
  const sig = next ? idSiguiente(t, next) : undefined
  return tasks.map(x => x.id === id ? { ...x, status: 'pending' as const, completedOn: undefined, updatedAt: now }
    : sig && x.id === sig && x.status === 'pending' ? { ...x, status: 'archived' as const, updatedAt: now } : x)
}

/** Palomear o despalomear, como el cuadrito. */
export function alternarTarea(data: AppData, id: string, day: string, now = Date.now()): AppData {
  const t = data.tasks.find(x => x.id === id)
  if (!t) return data
  return { ...data, tasks: t.status === 'done' ? desmarcarTarea(data.tasks, id, now) : completarTareas(data.tasks, [id], day, now) }
}
