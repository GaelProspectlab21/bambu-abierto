import { makeId } from './model'
import { diaLectura } from './rachaLectura'
import type { ActiveReading } from './readingSession'

/** De 12 a 4 am la lectura es de la noche de ayer, igual que con la etiqueta en el servidor y en la hoja de Hoy. */
export function freshReading(now = Date.now()): ActiveReading {
  return { id: `reading:${makeId()}`, day: diaLectura(now), startedAt: now, title: '', location: '' }
}
