/**
 * Tu caña (22-dic): la forma de la esfera de Hoy sale de tus datos, sin azar.
 * La esfera es igual cada vez que abres con los mismos datos: las estrellas usan una semilla fija.
 */
export type Nudo = { x: number; y: number; h: number }
export type Hoja = { x: number; y: number; r: number }
export type EstadoPiedra = 'dormida' | 'viva' | 'dorada'
export type Piedra = {
  nudos: Nudo[]; hojas: Hoja[]; punta: { x: number; y: number }
  luz: number; luces: number; estado: EstadoPiedra; frase: string
  estrellas: { x: number; y: number; d: number; s: number }[]
}

const BASE = 188, ALTO = 168

export function piedraDe({ tier, racha, pct, hechos }: { tier: number; racha: number; pct: number; hechos: number }): Piedra {
  const n = Math.max(3, Math.min(10, 3 + Math.floor(tier)))
  // Con pocos nudos los tramos son largos; con muchos se acortan para no salir de la esfera.
  const tramo = Math.min(30, (ALTO - 12) / n)
  const nudos: Nudo[] = []
  for (let i = 0; i < n; i++) {
    const y = BASE - (i + 1) * tramo
    // La caña se curva apenas, como si la jalara la luz.
    const x = 60 + Math.sin((i / Math.max(1, n - 1)) * 1.4) * 6
    nudos.push({ x, y, h: tramo - 1 })
  }
  const top = nudos[nudos.length - 1]
  const numHojas = Math.max(0, Math.min(6, Math.floor(Math.max(0, racha) / 3)))
  const hojas: Hoja[] = []
  for (let i = 0; i < numHojas; i++) {
    const nudo = nudos[Math.min(nudos.length - 1, Math.max(1, nudos.length - 1 - Math.floor(i / 2) * 2))]
    const izq = i % 2 === 1
    hojas.push({ x: nudo.x + (izq ? -6 : 6), y: nudo.y + 2, r: izq ? 200 - (i % 3) * 8 : -20 + (i % 3) * 8 })
  }
  const p = Math.max(0, Math.min(1, Number.isFinite(pct) ? pct : 0))
  const luz = Math.round((0.25 + p * 0.75) * 100) / 100
  const estado: EstadoPiedra = p >= 0.8 ? 'dorada' : p > 0 || hechos > 0 ? 'viva' : 'dormida'
  const luces = Math.max(0, Math.min(12, Math.floor(hechos)))
  const frase = estado === 'dorada' ? 'Tu caña está en oro. Hoy cumpliste.'
    : estado === 'viva' ? `Tu caña ya prendió. Vas en ${Math.round(p * 100)}% del día.`
    : 'Tu caña está dormida. Lo primero que hagas la enciende.'
  let semilla = 7 + n * 13 + numHojas
  const azar = () => { semilla = (semilla * 9301 + 49297) % 233280; return semilla / 233280 }
  const estrellas = Array.from({ length: 26 }, () => ({ x: Math.round(10 + azar() * 80), y: Math.round(10 + azar() * 80), d: Math.round((2 + azar() * 4) * 10) / 10, s: Math.round((0.5 + azar()) * 10) / 10 }))
  return { nudos, hojas, punta: { x: top.x, y: top.y - 6 }, luz, luces, estado, frase, estrellas }
}
