import { localStorage } from './almacen'

const CLAVE = 'bambu.fotos.temporizador'
export const TIEMPOS: [number, string][] = [[0, 'Sin tiempo'], [3, '3 s'], [10, '10 s']]

export function tiempoGuardado(): number {
  const v = localStorage.getItem(CLAVE)
  return v !== null && TIEMPOS.some(([s]) => String(s) === v) ? Number(v) : 10
}
export function ponTiempo(s: number): void {
  try { localStorage.setItem(CLAVE, String(s)) } catch { return }
}

export function cortar(ancho: number, alto: number): { x: number; y: number; w: number; h: number } {
  const w = Math.round(Math.min(ancho, alto * 3 / 4)), h = Math.round(Math.min(alto, ancho * 4 / 3))
  return { x: Math.round((ancho - w) / 2), y: Math.round((alto - h) / 2), w, h }
}
