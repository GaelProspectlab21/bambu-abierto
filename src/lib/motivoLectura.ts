import type { AppData } from './model'
import { realReading, shiftDay } from './progress'
import type { RachaLectura } from './rachaLectura'

/**
 * v14 · Por qué volver a leer mañana (voto de Gael: "la mía, con mejoras que motiven más").
 * Tres motivos con datos, nunca regaño: la meta de la semana que sube contigo (como la sobrecarga del
 * entreno), cuánto falta para tu récord y cuántos días del mes ya leíste (identidad: eres alguien que lee).
 */
export type MotivoLectura = {
  semana: { minutos: number; meta: number; pct: number }
  record: { faltan: number; mejor: number } | null
  enRecord: boolean
  mes: { leidos: number }
  frase: string
}

const lunesDe = (day: string) => { const d = new Date(`${day}T12:00:00`); return shiftDay(day, -((d.getDay() + 6) % 7)) }

export function motivoLectura(data: AppData, today: string, r: RachaLectura): MotivoLectura {
  const lecturas = data.reading.filter(realReading)
  const lunes = lunesDe(today)
  const minutosEntre = (desde: string, hasta: string) => lecturas.reduce((s, x) => s + (x.day >= desde && x.day <= hasta ? x.minutes : 0), 0)
  const minutos = minutosEntre(lunes, today)
  // La meta sube contigo: 10 % más que tu promedio de las 4 semanas pasadas, de 10 en 10, mínimo 60 min.
  const pasadas = [1, 2, 3, 4].map(k => minutosEntre(shiftDay(lunes, -7 * k), shiftDay(lunes, -7 * k + 6)))
  const promedio = pasadas.reduce((s, m) => s + m, 0) / pasadas.length
  const meta = Math.max(60, Math.ceil(promedio * 1.1 / 10) * 10)
  const desde30 = shiftDay(today, -29)
  const leidos = new Set(lecturas.filter(x => x.day >= desde30 && x.day <= today).map(x => x.day)).size
  const enRecord = r.actual > 0 && r.actual >= r.mejor
  const record = !enRecord && r.mejor > 0 ? { faltan: r.mejor - r.actual + 1, mejor: r.mejor } : null
  const frase = leidos >= 20 ? `Leíste ${leidos} de los últimos 30 días. Ya eres alguien que lee.`
    : leidos >= 8 ? `Llevas ${leidos} días leídos este mes. Cada uno es un voto por quien quieres ser.`
      : 'Cinco minutos cuentan como día leído. Empieza chiquito.'
  return { semana: { minutos, meta, pct: Math.min(100, Math.round(minutos / meta * 100)) }, record, enRecord, mes: { leidos }, frase }
}
