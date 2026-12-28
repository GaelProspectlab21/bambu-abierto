import { localStorage } from './almacen'

const CLAVE = 'bambu.bascula'
export function conBascula(): boolean {
  try { return localStorage.getItem(CLAVE) === '1' } catch { return false }
}
export function ponBascula(si: boolean): void {
  try { if (si) localStorage.setItem(CLAVE, '1'); else localStorage.removeItem(CLAVE) } catch { return }
}
