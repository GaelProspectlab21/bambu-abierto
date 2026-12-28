import { localStorage } from './almacen'
import type { AppData } from './model'
import { shiftDay } from './jardin'

const MARCA = 'bambu.etiquetas'
const DIAS = 30

export function anotarEtiqueta(): void {
  try { localStorage.setItem(MARCA, '1') } catch { return }
}
function anotada(): boolean {
  try { return localStorage.getItem(MARCA) === '1' } catch { return false }
}
export function usaEtiquetas(data: AppData, today: string): boolean {
  if (anotada()) return true
  const desde = shiftDay(today, -DIAS)
  return data.activities.some(a => a.id.startsWith('wake:') && a.day > desde && a.day <= today)
}
