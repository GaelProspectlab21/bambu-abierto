/** Gracias (22-dic): lo que le agradeces a Dios cada día. Un registro por día, hasta 7 renglones. */
import type { AppData, Gracia } from './model'
import { shiftDay } from './jardin'

export const MAX_GRACIAS = 7

export function graciaDe(data: AppData, day: string): Gracia | undefined {
  return data.gracias.find(g => g.day === day)
}

/** Guarda los renglones del día. Vacíos se quitan; sin renglones, el día se borra. */
export function guardarGracia(data: AppData, day: string, items: string[], ahora = Date.now()): AppData {
  const limpios = items.map(t => t.trim().slice(0, 280)).filter(Boolean).slice(0, MAX_GRACIAS)
  const resto = data.gracias.filter(g => g.day !== day)
  if (!limpios.length) return resto.length === data.gracias.length ? data : { ...data, gracias: resto }
  const antes = graciaDe(data, day)
  if (antes && antes.items.length === limpios.length && antes.items.every((t, i) => t === limpios[i])) return data
  return { ...data, gracias: [...resto, { id: day, day, items: limpios, at: ahora }] }
}

/** Días seguidos dando gracias. Si hoy todavía no, cuenta desde ayer (no se rompe hasta que acaba el día). */
export function rachaGracias(data: AppData, hoy: string): number {
  const dias = new Set(data.gracias.map(g => g.day))
  let d = dias.has(hoy) ? hoy : shiftDay(hoy, -1), n = 0
  while (dias.has(d) && n < 5000) { n++; d = shiftDay(d, -1) }
  return n
}

/** Un recuerdo de un día anterior: hace una semana, un mes o un año si hay; si no, uno al azar fijo por día. */
export function recuerdoDe(data: AppData, hoy: string): { gracia: Gracia; cuando: string } | null {
  const pasadas = data.gracias.filter(g => g.day < hoy)
  if (!pasadas.length) return null
  const anio = `${Number(hoy.slice(0, 4)) - 1}${hoy.slice(4)}`
  const mes = shiftDay(hoy, -30), semana = shiftDay(hoy, -7)
  for (const [day, cuando] of [[anio, 'Hace un año'], [mes, 'Hace un mes'], [semana, 'Hace una semana']] as const) {
    const g = pasadas.find(x => x.day === day)
    if (g) return { gracia: g, cuando }
  }
  const orden = [...pasadas].sort((a, b) => a.day.localeCompare(b.day))
  const semilla = [...hoy].reduce((s, c) => s * 31 + c.charCodeAt(0), 7)
  return { gracia: orden[Math.abs(semilla) % orden.length], cuando: '' }
}

export function totalGracias(data: AppData): number {
  return data.gracias.reduce((s, g) => s + g.items.length, 0)
}
