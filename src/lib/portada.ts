/**
 * 5-dic-2026 (tarde) · Cifras de las portadas que no tenía ninguna otra parte de la app.
 * Lógica pura, sin React: features.cjs las prueba.
 */
import type { AppData } from './model'
import { mondayOf } from './libre'

export type SemanaEntreno = { dias: number; series: number }

/** Lo entrenado de lunes a hoy: días con al menos una serie y cuántas series. */
export function semanaEntreno(data: AppData, today: string): SemanaEntreno {
  const lunes = mondayOf(today)
  const dias = new Set<string>()
  let series = 0
  for (const s of data.sets) {
    if (s.day < lunes || s.day > today) continue
    dias.add(s.day)
    series++
  }
  return { dias: dias.size, series }
}
