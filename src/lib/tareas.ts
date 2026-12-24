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
export function sumarRepite(day: string, cada: Repite, ancla?: number): string {
  if (cada === 'semana') return shiftDay(day, 7)
  if (cada === 'quincena') return shiftDay(day, 14)
  const [y, m, d] = day.split('-').map(Number)
  const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1
  // Si esta vez cayó en el último día por un mes corto, la siguiente regresa a su día de siempre.
  const suyo = ancla && ancla > d && d === new Date(y, m, 0).getDate() ? ancla : d
  return `${ny}-${pad(nm)}-${pad(Math.min(suyo, new Date(ny, nm, 0).getDate()))}`
}
/** El día del mes con el que empezó la serie (31), aunque esta vez haya caído en 28. Sale de la primera tarea. */
function anclaDe(tasks: PersonalTask[], t: PersonalTask): number | undefined {
  const raiz = t.repite === 'mes' && t.serie ? tasks.find(x => x.id === t.serie)?.dueDate : undefined
  return raiz ? Number(raiz.slice(8)) : undefined
}

/**
 * La siguiente vez de una tarea que se repite. Cuenta desde SU fecha (así "cada sábado" sigue cayendo en
 * sábado aunque la hagas el lunes) y siempre cae después del día en que la hiciste.
 */
export function proximaVez(t: PersonalTask, hechoEl: string, ancla?: number): string | undefined {
  if (!t.repite) return undefined
  let next = sumarRepite(t.dueDate ?? hechoEl, t.repite, ancla)
  for (let i = 0; next <= hechoEl && i < 400; i++) next = sumarRepite(next, t.repite, ancla)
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
    const next = proximaVez(t, day, anclaDe(tasks, t))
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
  const next = t.completedOn ? proximaVez(t, t.completedOn, anclaDe(tasks, t)) : undefined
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

/** Cambia cada cuánto vuelve. Repetir pide fecha: si no tenía, queda para hoy. */
export function repetirTarea(data: AppData, id: string, cada: Repite | undefined, today: string, now = Date.now()): AppData {
  return {
    ...data,
    tasks: data.tasks.map(t => {
      if (t.id !== id || t.repite === cada) return t
      const { repite: _antes, ...rest } = t
      return cada ? { ...rest, repite: cada, dueDate: t.dueDate ?? today, updatedAt: now } : { ...rest, updatedAt: now }
    }),
  }
}

/** Texto corto de cuándo toca: "Atrasada, jue 26 nov", "mañana", "Cada semana, sáb 5 dic". Hoy sin repetir no lleva nada. */
export function cuandoToca(t: PersonalTask, today: string, fmt: (day: string) => string): string {
  const fecha = !t.dueDate || t.dueDate === today ? '' : t.dueDate < today ? `Atrasada, ${fmt(t.dueDate)}` : fmt(t.dueDate)
  if (!t.repite) return fecha
  return fecha ? `${REPITE_TXT[t.repite]}, ${fecha.charAt(0).toLowerCase()}${fecha.slice(1)}` : REPITE_TXT[t.repite]
}

export type Grupo = { titulo: string; tareas: PersonalTask[] }
/** La lista completa con separadores: atrasadas, hoy, mañana, esta semana, más adelante y sin fecha. */
export function enGrupos(tareas: PersonalTask[], today: string): Grupo[] {
  const manana = shiftDay(today, 1), domingo = shiftDay(lunesDe(today), 6)
  const grupos: Grupo[] = [['Atrasadas'], ['Hoy'], ['Mañana'], ['Esta semana'], ['Más adelante'], ['Sin fecha']].map(([titulo]) => ({ titulo, tareas: [] }))
  for (const t of tareas) {
    const d = t.dueDate
    grupos[!d ? 5 : d < today ? 0 : d === today ? 1 : d === manana ? 2 : d <= domingo ? 3 : 4].tareas.push(t)
  }
  return grupos.filter(g => g.tareas.length)
}

/** Lo de hoy: el sapo, lo atrasado y lo que vence hoy. */
export const esDeHoy = (t: PersonalTask, today: string) => t.sapo === today || (!!t.dueDate && t.dueDate <= today)

const open = (t: PersonalTask) => t.status === 'pending' || t.status === 'in_progress'

/** La tarea marcada como sapo de ese día (si sigue viva). */
export function sapoDe(data: AppData, day: string): PersonalTask | undefined {
  return data.tasks.find(t => t.sapo === day && t.status !== 'archived')
}

/** Marca (o quita, si ya lo era) el sapo del día. Solo uno: el anterior deja de serlo. Lo trae a hoy. */
export function marcarSapo(data: AppData, id: string, day: string, now = Date.now()): AppData {
  const ya = data.tasks.find(t => t.id === id)?.sapo === day
  return {
    ...data,
    tasks: data.tasks.map(t => {
      if (t.id === id) {
        if (ya) { const { sapo: _quitado, ...rest } = t; return { ...rest, updatedAt: now } }
        return { ...t, sapo: day, dueDate: !t.dueDate || t.dueDate > day ? day : t.dueDate, updatedAt: now }
      }
      if (t.sapo === day) { const { sapo: _otro, ...rest } = t; return { ...rest, updatedAt: now } }
      return t
    }),
  }
}

/** Orden para decidir: sapo, atrasadas, hoy, mañana. Lo demás (sin fecha o más adelante) aparte. */
export function paraBloque(data: AppData, today: string): { cerca: PersonalTask[]; despues: PersonalTask[] } {
  const manana = shiftDay(today, 1)
  const vivas = data.tasks.filter(open)
  const rango = (t: PersonalTask) => t.sapo === today ? 0 : !t.dueDate ? 9 : t.dueDate < today ? 1 : t.dueDate === today ? 2 : t.dueDate === manana ? 3 : 9
  const orden = (a: PersonalTask, b: PersonalTask) => rango(a) - rango(b) || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || b.updatedAt - a.updatedAt
  const cerca = vivas.filter(t => rango(t) < 9).sort(orden)
  const despues = vivas.filter(t => rango(t) === 9).sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || b.updatedAt - a.updatedAt)
  return { cerca, despues }
}

/** Lunes de la semana de `day`. */
export function lunesDe(day: string): string {
  const d = new Date(`${day}T12:00:00`)
  return shiftDay(day, -((d.getDay() + 6) % 7))
}

export type DiaSemana = { day: string; tareas: PersonalTask[] }
/** El tablero de la semana: 7 días (lunes a domingo) con sus tareas, más las que no tienen fecha. */
export function semanaDe(data: AppData, lunes: string): { dias: DiaSemana[]; sinFecha: PersonalTask[] } {
  const vivas = data.tasks.filter(t => t.status !== 'archived')
  const dias = Array.from({ length: 7 }, (_, i) => {
    const day = shiftDay(lunes, i)
    // Hechas: el día que las hiciste. Pendientes: su fecha.
    const tareas = vivas.filter(t => t.status === 'done' ? t.completedOn === day : t.dueDate === day)
      .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || Number(b.sapo === day) - Number(a.sapo === day) || b.updatedAt - a.updatedAt)
    return { day, tareas }
  })
  return { dias, sinFecha: vivas.filter(t => open(t) && !t.dueDate).sort((a, b) => b.updatedAt - a.updatedAt) }
}

/** Mueve una tarea a otro día (o a "sin fecha"). Si era sapo de otro día, deja de serlo. */
export function moverTarea(data: AppData, id: string, day: string | undefined, now = Date.now()): AppData {
  const actual = data.tasks.find(t => t.id === id)
  if (!actual || actual.dueDate === day) return data
  return {
    ...data,
    tasks: data.tasks.map(t => {
      if (t.id !== id || t.dueDate === day) return t
      const { sapo, dueDate: _vieja, ...rest } = t
      return { ...rest, ...(day ? { dueDate: day } : {}), ...(sapo && sapo === day ? { sapo } : {}), updatedAt: now }
    }),
  }
}

const DIA_CORTO = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
/** v12: la tira de días para programar una tarea: hoy y los siguientes, con su nombre corto y su número. */
export function proximosDias(today: string, n = 14): { day: string; nombre: string; num: number }[] {
  return Array.from({ length: n }, (_, i) => {
    const day = shiftDay(today, i), d = new Date(`${day}T12:00:00`)
    return { day, nombre: i === 0 ? 'hoy' : i === 1 ? 'mañ' : DIA_CORTO[d.getDay()], num: d.getDate() }
  })
}
