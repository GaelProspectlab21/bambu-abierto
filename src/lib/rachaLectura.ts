import type { AppData } from './model'
import { realReading, shiftDay } from './progress'

/**
 * La racha de lectura es limpia: cuenta días seguidos leyendo y un día sin leer la cierra (29-nov, adiós a los escudos
 * de la v12: protegían días que no leíste y Gael pidió una racha honesta).
 * La salida creativa: cada racha es un CAPÍTULO de tu historia de lector. Cuando se cierra no se pierde, queda en tu
 * librero con sus días, y al leer otra vez empieza el capítulo siguiente. Hoy sin leer todavía no cierra nada.
 */
export const HITOS = [3, 7, 14, 30, 50, 100, 200, 365] as const
/** Lomos que caben en el librero de la cabecera. */
export const LIBRERO = 7

export type DiaRacha = { day: string; estado: 'leido' | 'hoy' | 'falta' | 'antes' }
export type Capitulo = { numero: number; dias: number; desde: string; hasta: string; abierto: boolean }
export type RachaLectura = {
  actual: number; mejor: number; hoyHecho: boolean; enRiesgo: boolean
  semana: DiaRacha[]; hito: number | null; faltan: number
  /** Del más viejo al más nuevo; el último está abierto si la racha sigue viva. */
  capitulos: Capitulo[]
  /** El capítulo que se cerró ayer o antier, para decirlo una vez con cariño. */
  recienCerrado: Capitulo | null
}

export function rachaLectura(dias: Iterable<string>, today: string): RachaLectura {
  const leidos = new Set([...dias].filter(d => d <= today))
  const orden = [...leidos].sort()
  const capitulos: Capitulo[] = []
  let run = 0, mejor = 0
  if (orden.length) {
    for (let d = orden[0]; d <= today; d = shiftDay(d, 1)) {
      if (leidos.has(d)) {
        if (!run) capitulos.push({ numero: capitulos.length + 1, dias: 0, desde: d, hasta: d, abierto: false })
        run++
        mejor = Math.max(mejor, run)
        const c = capitulos[capitulos.length - 1]
        c.dias = run; c.hasta = d
      } else if (d !== today) run = 0
    }
  }
  const ultimo = capitulos[capitulos.length - 1]
  if (ultimo && run > 0) ultimo.abierto = true
  const hoyHecho = leidos.has(today)
  const primero = orden[0] ?? today
  const semana: DiaRacha[] = Array.from({ length: 7 }, (_, i) => {
    const day = shiftDay(today, i - 6)
    return { day, estado: leidos.has(day) ? 'leido' : day === today ? 'hoy' : day < primero ? 'antes' : 'falta' }
  })
  const hito = HITOS.find(h => h > run) ?? null
  const recienCerrado = run === 0 && ultimo && ultimo.hasta >= shiftDay(today, -3) ? ultimo : null
  return {
    actual: run, mejor, hoyHecho, semana, hito, capitulos, recienCerrado,
    faltan: hito ? hito - run : 0,
    // En riesgo: llevas racha y hoy no has leído. A medianoche el capítulo se cierra.
    enRiesgo: run > 0 && !hoyHecho,
  }
}

export const rachaDe = (data: AppData, today: string) => rachaLectura(data.reading.filter(realReading).map(r => r.day), today)

/** El hito más alto ya alcanzado (para no festejar dos veces el mismo). */
export const hitoAlcanzado = (actual: number) => [...HITOS].reverse().find(h => h <= actual) ?? 0
