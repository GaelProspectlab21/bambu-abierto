/**
 * La barra de abajo (v14, voto de Gael por la de Ricardo): pocas secciones a la vista y "Más" con el resto.
 * Cada quien elige cuántos íconos ver (3 a 6) y en qué orden. Lo que no se elige conserva su orden de NAV.
 * Si solo sobraría UNA sección, se muestra directo: un "Más" con un solo renglón es un toque de más.
 */
export const BARRA_N = 4
export const BARRA_MIN = 3, BARRA_MAX = 6

export function ordenBarra<T extends string>(ids: T[], orden?: string[]): T[] {
  const elegidos = (orden ?? []).filter((id): id is T => ids.includes(id as T))
  return [...new Set([...elegidos, ...ids])]
}

export function repartirBarra<T extends string>(ids: T[], barra?: { n: number; orden: string[] }): { visibles: T[]; enMas: T[] } {
  const todos = ordenBarra(ids, barra?.orden)
  const n = Math.max(BARRA_MIN, Math.min(BARRA_MAX, barra?.n ?? BARRA_N))
  if (todos.length <= n + 1 && todos.length <= BARRA_MAX) return { visibles: todos, enMas: [] }
  return { visibles: todos.slice(0, n), enMas: todos.slice(n) }
}

/** Sube una sección un lugar. Devuelve el orden completo para guardarlo tal cual. */
export function subirEnBarra<T extends string>(ids: T[], orden: string[] | undefined, id: T): T[] {
  const todos = ordenBarra(ids, orden)
  const i = todos.indexOf(id)
  if (i <= 0) return todos
  const out = [...todos];[out[i - 1], out[i]] = [out[i], out[i - 1]]
  return out
}

/** Nombres de las secciones que pueden ir en la barra (Historial se llama Jardín). */
export const ETIQUETA_BARRA: Record<string, string> = { Hoy: 'Hoy', Entrenar: 'Entrenar', Tareas: 'Tareas', Lectura: 'Lectura', Comida: 'Comida', Finanzas: 'Finanzas', Gracias: 'Gracias', Notas: 'Notas', Historial: 'Jardín', Amigos: 'Amigos' }
