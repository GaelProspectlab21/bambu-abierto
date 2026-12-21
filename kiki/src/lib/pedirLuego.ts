import { localStorage } from './almacen'
import { pedirAmistad } from './nube'

const CLAVE = 'bambu.amigos.pedir'
export function guardarPedidos(codigos: string[]): void {
  try { if (codigos.length) localStorage.setItem(CLAVE, JSON.stringify(codigos.slice(0, 20))); else localStorage.removeItem(CLAVE) } catch { void 0 }
}
export function pedidos(): string[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [] } catch { return [] }
}
let enCurso = false
export async function mandarPedidos(uid: string): Promise<number> {
  const lista = pedidos()
  if (enCurso || !lista.length) return 0
  enCurso = true
  let hechos = 0
  try { for (const c of lista) { try { await pedirAmistad(uid, c); hechos++ } catch { void 0 } } } finally { guardarPedidos([]); enCurso = false }
  return hechos
}
