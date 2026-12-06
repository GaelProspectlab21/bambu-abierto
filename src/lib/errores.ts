/**
 * 5-dic-2026 (tarde) · Los últimos errores, guardados en ESTE teléfono para verlos en Ajustes, Diagnóstico.
 * Antes un error se iba a la nube (bambu_fallos) o a la consola y desde el iPhone no había forma de verlo.
 * Solo texto corto: dónde, qué y cuándo. Nada de datos personales.
 */
export const ERRORES_KEY = 'bambu.errores.v1'
export const ERRORES_MAX = 12
export type ErrorLocal = { at: number; donde: string; texto: string }

export function textoDeError(reason: unknown): string {
  const t = reason instanceof Error ? `${reason.name}: ${reason.message}` : typeof reason === 'string' ? reason : (() => { try { return JSON.stringify(reason) } catch { return String(reason) } })()
  return (t || 'Error sin texto').replace(/\s+/g, ' ').trim().slice(0, 240)
}

export function erroresRecientes(): ErrorLocal[] {
  try {
    const v = JSON.parse(localStorage.getItem(ERRORES_KEY) ?? '[]') as unknown
    return Array.isArray(v) ? v.filter((e): e is ErrorLocal => !!e && typeof e === 'object' && typeof (e as ErrorLocal).at === 'number' && typeof (e as ErrorLocal).texto === 'string').slice(0, ERRORES_MAX) : []
  } catch { return [] }
}

/** Lo más nuevo primero; el mismo error repetido en menos de 10 s cuenta una vez. */
export function anotarError(donde: string, reason: unknown, ahora = Date.now()): void {
  const texto = textoDeError(reason)
  const lista = erroresRecientes()
  if (lista[0] && lista[0].texto === texto && ahora - lista[0].at < 10000) return
  const nueva = [{ at: ahora, donde: donde.slice(0, 40), texto }, ...lista].slice(0, ERRORES_MAX)
  try { localStorage.setItem(ERRORES_KEY, JSON.stringify(nueva)) } catch { /* sin almacenamiento, no hay lista */ }
}

export function borrarErrores(): void {
  try { localStorage.removeItem(ERRORES_KEY) } catch { /* nada que borrar */ }
}
