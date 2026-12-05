import { dateKey, type AppData } from './model'
import { realReading, shiftDay } from './progress'

/**
 * 5-dic-2026: tu día de lectura termina a las 4 am, no a medianoche. Gael llegó de una comida familiar, leyó la
 * Biblia de 12:05 a 12:12 am y la lectura cayó en el día nuevo: 143 días de racha cerrados por 5 minutos. Lo que
 * lees de madrugada pertenece a la noche que estabas viviendo. Sigue siendo honesta: una lectura cubre UN día,
 * así que leer a la 1 am cuenta para ayer y hoy toca leer otra vez.
 */
export const CORTE_LECTURA = 4
/** El día de lectura a partir del día y la hora de pared ("00:12" del 5 de dic es el 4). Lo usa también el servidor. */
export function diaLecturaDe(day: string, clock: string): string {
  return Number(clock.slice(0, 2)) < CORTE_LECTURA ? shiftDay(day, -1) : day
}
export function diaLectura(now = Date.now()): string {
  const d = new Date(now)
  return diaLecturaDe(dateKey(d), `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)
}
/** De 12 a 4 am, antes de leer: tu racha sigue viva hasta las 4. */
export const esMadrugada = (now = Date.now()) => diaLectura(now) !== dateKey(new Date(now))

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
