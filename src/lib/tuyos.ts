/**
 * 5-dic-2026 · Comida a tu medida, sin tabla nueva: todo sale de lo que ya registraste.
 *
 * - "Lo que más comes": tus alimentos ordenados por cuántas veces los has anotado (no una lista fija).
 * - "Tuyos": lo que anotaste a mano en Etiqueta se vuelve buscable, con su porción y sus números.
 * - El plato del día: qué parte de lo que comiste fue proteína, granos, fruta y verdura, lácteos u otros.
 */
import type { AppData, FoodGroup, MealItem, MealSlot } from './model'
import { foodById, type Food } from './foods'

export type Tuyo = Food & { veces: number; tuyo: boolean }

const plano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

/** Tus alimentos, del que más repites al que menos. Los del catálogo conservan su ficha; los tuyos, la porción con que los anotaste. */
export function misAlimentos(data: AppData, limite = 80): Tuyo[] {
  const m = new Map<string, { food: Food; veces: number; ultimo: number; tuyo: boolean }>()
  for (const meal of data.meals) for (const i of meal.items) {
    const nombre = i.name?.trim()
    if (!nombre || !(i.qty > 0)) continue
    const cat = i.foodId ? foodById(i.foodId) : undefined
    const key = cat ? cat.id : `tuyo:${plano(nombre)}`
    const prev = m.get(key)
    if (prev) { prev.veces++; prev.ultimo = Math.max(prev.ultimo, meal.at); continue }
    const food: Food = cat ?? { id: key, name: nombre, unit: i.unit || 'porción', kcal: Math.round(i.kcal / i.qty), protein: Math.round(i.protein / i.qty * 10) / 10, group: i.group ?? 'platillo' }
    m.set(key, { food, veces: 1, ultimo: meal.at, tuyo: !cat })
  }
  return [...m.values()].sort((a, b) => b.veces - a.veces || b.ultimo - a.ultimo).slice(0, limite).map(x => ({ ...x.food, veces: x.veces, tuyo: x.tuyo }))
}

/** Lo tuyo (no del catálogo) que coincide con lo que escribes. */
export function buscarTuyos(lista: Tuyo[], q: string): Tuyo[] {
  const n = plano(q)
  if (!n) return []
  return lista.filter(t => t.tuyo && plano(t.name).includes(n))
}

/** Un alimento tuyo al plato: sin foodId, para que nada lo confunda con una ficha del catálogo. */
export function itemTuyo(t: Tuyo, qty: number): MealItem {
  return { name: t.name, qty, unit: t.unit, kcal: Math.round(t.kcal * qty), protein: Math.round(t.protein * qty * 10) / 10, group: t.group }
}

export type Rebanada = { clave: 'proteina' | 'granos' | 'verde' | 'lacteo' | 'otros'; label: string; color: string; pct: number }
const REBANADA: Record<FoodGroup, Rebanada['clave']> = { proteina: 'proteina', leguminosa: 'proteina', cereal: 'granos', fruta: 'verde', verdura: 'verde', lacteo: 'lacteo', grasa: 'otros', dulce: 'otros', bebida: 'otros', platillo: 'otros' }
const ORDEN: [Rebanada['clave'], string, string][] = [
  ['proteina', 'Proteína', 'var(--d-green)'], ['granos', 'Granos', 'var(--d-gold)'], ['verde', 'Fruta y verdura', 'var(--d-leaf-2)'],
  ['lacteo', 'Lácteos', 'var(--d-silver)'], ['otros', 'Platillos y más', 'var(--d-bronze)'],
]

/** El plato de un día, por energía. Las rebanadas suman 100 (redondeadas); vacío si no comiste nada. */
export function platoDelDia(data: AppData, day: string): { rebanadas: Rebanada[]; tiempos: { slot: MealSlot; ok: boolean }[] } {
  const meals = data.meals.filter(m => m.day === day)
  const suma: Record<Rebanada['clave'], number> = { proteina: 0, granos: 0, verde: 0, lacteo: 0, otros: 0 }
  for (const m of meals) for (const i of m.items) suma[REBANADA[i.group] ?? 'otros'] += Math.max(0, i.kcal || i.protein * 4)
  const total = Object.values(suma).reduce((a, b) => a + b, 0)
  const rebanadas = total > 0 ? ORDEN.filter(([k]) => suma[k] > 0).map(([clave, label, color]) => ({ clave, label, color, pct: Math.round(suma[clave] / total * 100) })) : []
  const desfase = 100 - rebanadas.reduce((a, r) => a + r.pct, 0)
  if (rebanadas.length && desfase) { const mayor = rebanadas.reduce((a, r) => (r.pct > a.pct ? r : a)); mayor.pct += desfase }
  const hechos = new Set(meals.map(m => m.slot))
  return { rebanadas, tiempos: (['desayuno', 'comida', 'cena', 'colacion'] as MealSlot[]).map(slot => ({ slot, ok: hechos.has(slot) })) }
}
