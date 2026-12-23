/**
 * Tu caña (v2, 22-dic): el objeto de Hoy que eres tú, sin cueva ni esfera.
 *  - Cada tramo es un paso de hoy, en el orden del camino: se llena con lo que llevas de ese paso
 *    ("Buenos días 1 de 2" llena medio tramo) y el que te toca va punteado.
 *    Sin pasos se dibujan 3 tramos apagados; con más de 10, cada tramo junta varios pasos.
 *  - Las hojas son tu racha: una cada 3 días, hasta 6.
 *  - La luz de atrás sale de tu día (0.25 a 1) y al 80% la caña se pone dorada.
 * Igual cada vez con los mismos datos: sin azar.
 */
export type EstadoTramo = 'ok' | 'sig' | 'falta'
export type Tramo = { x: number; y: number; h: number; lleno: number; estado: EstadoTramo }
export type Hoja = { x: number; y: number; r: number }
export type EstadoCana = 'dormida' | 'viva' | 'dorada'
export type Cana = {
  tramos: Tramo[]; hojas: Hoja[]; punta: { x: number; y: number }
  hechos: number; total: number; encendidos: number; luz: number; estado: EstadoCana; frase: string
}

/** Lienzo del SVG: 120 de ancho por 260 de alto; la caña nace en BASE y sube ALTO. */
export const LIENZO = { w: 120, h: 260 }
const BASE = 252, ALTO = 214, HUECO = 6
const fin = (v: number, d = 0) => (Number.isFinite(v) ? v : d)
const unidad = (v: number) => Math.max(0, Math.min(1, fin(v)))

/** `pasos`: lo que llevas de cada paso de hoy (0 a 1, 1 = hecho). `ahora`: el índice del que te toca, o -1. */
export function canaDe({ pasos, ahora = -1, racha, pct }: { pasos: number[]; ahora?: number; racha: number; pct: number }): Cana {
  const llenos = (Array.isArray(pasos) ? pasos : []).map(unidad)
  const total = llenos.length, hechos = llenos.filter(v => v >= 1).length
  const n = total ? Math.min(10, total) : 3
  const h = (ALTO - HUECO * (n - 1)) / n
  const tramos: Tramo[] = []
  for (let i = 0; i < n; i++) {
    const de = Math.floor((i * total) / n), a = Math.floor(((i + 1) * total) / n)
    const grupo = llenos.slice(de, a)
    const lleno = grupo.length ? Math.round((grupo.reduce((s, v) => s + v, 0) / grupo.length) * 100) / 100 : 0
    const estado: EstadoTramo = lleno >= 1 ? 'ok' : ahora >= de && ahora < a ? 'sig' : 'falta'
    // Se curva apenas hacia la luz, como una caña de verdad.
    const x = 60 + Math.sin((i / Math.max(1, n - 1)) * 1.3) * 7
    tramos.push({ x: Math.round(x * 10) / 10, y: Math.round((BASE - (i + 1) * h - i * HUECO) * 10) / 10, h: Math.round(h * 10) / 10, lleno, estado })
  }
  // Las hojas son de la racha (no del día): salen en pares desde el nudo de arriba y bajan repartidas, como el bambú.
  const numHojas = Math.max(0, Math.min(6, Math.floor(Math.max(0, fin(racha)) / 3)))
  const pares = Math.ceil(numHojas / 2), paso = Math.max(1, Math.floor((n - 1) / Math.max(1, pares)))
  const hojas: Hoja[] = []
  for (let j = 0; j < numHojas; j++) {
    const t = tramos[Math.max(1, n - 1 - Math.floor(j / 2) * paso)] ?? tramos[n - 1]
    const izq = j % 2 === 1
    hojas.push({ x: t.x + (izq ? -12 : 12), y: Math.round(t.y + t.h + HUECO / 2), r: izq ? 205 - (j % 3) * 6 : -25 + (j % 3) * 6 })
  }
  const p = unidad(pct)
  const luz = Math.round((0.25 + p * 0.75) * 100) / 100
  const algo = llenos.some(v => v > 0)
  const estado: EstadoCana = p >= 0.8 ? 'dorada' : p > 0 || algo ? 'viva' : 'dormida'
  const frase = estado === 'dorada' ? 'Tu caña está en oro. Hoy cumpliste.'
    : !total ? 'Agrega algo a tu día y tu caña tendrá qué encender.'
    : estado === 'viva' ? `Llevas ${hechos} de ${total}. Cada paso enciende un tramo.`
    : 'Tu caña está apagada. Lo primero que hagas la enciende.'
  const top = tramos[n - 1]
  return { tramos, hojas, punta: { x: top.x, y: top.y - 4 }, hechos, total, encendidos: tramos.filter(t => t.estado === 'ok').length, luz, estado, frase }
}
