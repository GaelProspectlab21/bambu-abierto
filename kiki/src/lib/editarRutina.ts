import type { Routine, RoutineItem } from './model'
import { roundsOf } from './rutina'

export type Sitio = 'before' | '' | 'after'

export function conRondas(rt: Routine, it: RoutineItem, n: number): RoutineItem {
  const normal = it.when ? 1 : rt.rounds
  return { ...it, rounds: n === normal ? undefined : n }
}
export function conSitio(rt: Routine, it: RoutineItem, sitio: Sitio): RoutineItem {
  const n = roundsOf(rt, it)
  return conRondas(rt, { ...it, when: sitio || undefined }, n)
}
export function mover(rt: Routine, id: string, paso: -1 | 1): Routine {
  const i = rt.items.findIndex(x => x.id === id)
  if (i < 0) return rt
  let j = i + paso
  while (j >= 0 && j < rt.items.length && (rt.items[j].when ?? '') !== (rt.items[i].when ?? '')) j += paso
  if (j < 0 || j >= rt.items.length) return rt
  const items = [...rt.items];
  [items[i], items[j]] = [items[j], items[i]]
  return { ...rt, items }
}
