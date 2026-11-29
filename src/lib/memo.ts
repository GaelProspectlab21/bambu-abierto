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
