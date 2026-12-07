import type { TrainingSet } from './model'

/**
 * Caché por objeto de datos (auditoría 28-nov). La app nunca muta `data` en su lugar: cada cambio crea un objeto
 * nuevo, así que lo calculado para un objeto sigue siendo cierto mientras ese objeto viva. Con un año de historial,
 * totalXp llamaba a xpOn por cada día y cada xpOn recorría todo otra vez: segundos de bloqueo en cada pantalla.
 * WeakMap: cuando el objeto viejo se suelta, su caché se va con él.
 */
export function porDatos<D extends object, T>(fn: (data: D, key: string) => T): (data: D, key: string) => T {
  const cache = new WeakMap<D, Map<string, T>>()
  return (data, key) => {
    let byKey = cache.get(data)
    if (!byKey) { byKey = new Map(); cache.set(data, byKey) }
    if (byKey.has(key)) return byKey.get(key)!
    const value = fn(data, key)
    byKey.set(key, value)
    return value
  }
}

const indices = new WeakMap<readonly TrainingSet[], Map<string, TrainingSet[]>>()
const NINGUNA: readonly TrainingSet[] = []
/**
 * Las series de un día (1-dic, regresión de la v14). Cada cálculo del día recorría TODAS las series y el XP pide
 * una docena por cada día del historial: con un año, 365 × 2,190 vueltas por pantalla. El índice se arma una vez
 * por arreglo de series (si no cambian las series, sirve aunque cambie lo demás). Solo lectura: nadie lo ordena
 * en su lugar. Mismo orden que data.sets, así que da lo mismo que el filter de antes.
 */
export function seriesDel(data: { sets: readonly TrainingSet[] }, day: string): readonly TrainingSet[] {
  let porDia = indices.get(data.sets)
  if (!porDia) {
    porDia = new Map()
    for (const s of data.sets) { const l = porDia.get(s.day); if (l) l.push(s); else porDia.set(s.day, [s]) }
    indices.set(data.sets, porDia)
  }
  return porDia.get(day) ?? NINGUNA
}

const porEjercicio = new WeakMap<readonly TrainingSet[], Map<string, TrainingSet[]>>()
/**
 * Las series de un ejercicio (6-dic). El reto de la semana se calcula para cada semana del historial (lo pide el
 * XP) y miraba récords de TODOS los ejercicios para quedarse con uno. Mismo orden que data.sets. Solo lectura.
 */
export function seriesDeEjercicio(data: { sets: readonly TrainingSet[] }, name: string): readonly TrainingSet[] {
  let porNombre = porEjercicio.get(data.sets)
  if (!porNombre) {
    porNombre = new Map()
    for (const s of data.sets) { const l = porNombre.get(s.exercise); if (l) l.push(s); else porNombre.set(s.exercise, [s]) }
    porEjercicio.set(data.sets, porNombre)
  }
  return porNombre.get(name) ?? NINGUNA
}
