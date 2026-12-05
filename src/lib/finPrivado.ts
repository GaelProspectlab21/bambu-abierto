/**
 * 5-dic-2026 · Privacidad de Finanzas en ESTE teléfono: ocultar montos y candado con código de 4 números.
 * Son datos de dinero de un menor. El candado es para miradas (un hermano, un amigo con tu teléfono), no una caja
 * fuerte: los datos siguen en el teléfono (IndexedDB) y en tu cuenta, donde los protege RLS. El código nunca se guarda,
 * solo su huella SHA-256 con sal. Cinco intentos mal y esperas 30 segundos. Cerrar sesión quita el candado (es la
 * salida si lo olvidas). Todo vive en este teléfono: no cambia la forma de ningún registro.
 */
const OCULTAR = 'bambu.fin.ocultar'
const CANDADO = 'bambu.fin.candado'
const ABIERTO = 'bambu.fin.abierto'
const INTENTOS = 'bambu.fin.intentos'
export const PIN_OK = /^\d{4}$/
export const MAX_INTENTOS = 5
export const ESPERA_MS = 30000

let ocultos = false
/** pesos() lo consulta: con los montos ocultos todo sale como $•••. Solo lo prende la página de Finanzas. */
export function montosOcultos(): boolean { return ocultos }
export function setMontosOcultos(v: boolean): void { ocultos = v }

const ls = (): Storage | null => { try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null } }
const ss = (): Storage | null => { try { return typeof sessionStorage === 'undefined' ? null : sessionStorage } catch { return null } }

export function leerOcultar(): boolean { return ls()?.getItem(OCULTAR) === '1' }
export function guardarOcultar(v: boolean): void { try { if (v) ls()?.setItem(OCULTAR, '1'); else ls()?.removeItem(OCULTAR) } catch { /* sin almacenamiento: dura esta sesión */ } }

type Guardado = { sal: string; huella: string }
function leerCandado(): Guardado | null {
  try {
    const v = JSON.parse(ls()?.getItem(CANDADO) ?? 'null') as Guardado | null
    return v && typeof v.sal === 'string' && /^[0-9a-f]{64}$/.test(v.huella) ? v : null
  } catch { return null }
}
export function tieneCandado(): boolean { return leerCandado() !== null }

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
export async function huella(pin: string, sal: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`bambu-fin:${sal}:${pin}`)))
}

export async function ponerCandado(pin: string): Promise<boolean> {
  if (!PIN_OK.test(pin)) return false
  const sal = hex(crypto.getRandomValues(new Uint8Array(16)).buffer)
  try {
    ls()?.setItem(CANDADO, JSON.stringify({ sal, huella: await huella(pin, sal) }))
    ls()?.removeItem(INTENTOS)
    ss()?.setItem(ABIERTO, '1')
    return tieneCandado()
  } catch { return false }
}

type Intentos = { n: number; hasta: number }
function leerIntentos(): Intentos {
  try { const v = JSON.parse(ls()?.getItem(INTENTOS) ?? 'null') as Intentos | null; return v && typeof v.n === 'number' ? v : { n: 0, hasta: 0 } } catch { return { n: 0, hasta: 0 } }
}
/** Segundos que faltan para poder intentar otra vez (0 = ya puedes). */
export function esperaRestante(ahora = Date.now()): number { return Math.max(0, Math.ceil((leerIntentos().hasta - ahora) / 1000)) }

export async function abrirCandado(pin: string, ahora = Date.now()): Promise<'ok' | 'mal' | 'espera'> {
  const g = leerCandado()
  if (!g) return 'ok'
  if (esperaRestante(ahora) > 0) return 'espera'
  if (PIN_OK.test(pin) && await huella(pin, g.sal) === g.huella) {
    try { ls()?.removeItem(INTENTOS); ss()?.setItem(ABIERTO, '1') } catch { /* sin almacenamiento */ }
    return 'ok'
  }
  const n = leerIntentos().n + 1
  const sigue: Intentos = n >= MAX_INTENTOS ? { n: 0, hasta: ahora + ESPERA_MS } : { n, hasta: 0 }
  try { ls()?.setItem(INTENTOS, JSON.stringify(sigue)) } catch { /* sin almacenamiento */ }
  return sigue.hasta ? 'espera' : 'mal'
}

/** Quitar pide el código actual; cerrar sesión lo quita sin código (ver App.tsx, signOut). */
export async function quitarCandado(pin: string | null): Promise<boolean> {
  if (pin !== null && await abrirCandado(pin) !== 'ok') return false
  try { ls()?.removeItem(CANDADO); ls()?.removeItem(INTENTOS); ss()?.removeItem(ABIERTO) } catch { return false }
  return true
}
/** Abierto en esta sesión de la app (se vuelve a cerrar al cerrar la app o con cerrarFinanzas). */
export function finanzasAbiertas(): boolean { return !tieneCandado() || ss()?.getItem(ABIERTO) === '1' }
export function cerrarFinanzas(): void { try { ss()?.removeItem(ABIERTO) } catch { /* sin almacenamiento */ } }
