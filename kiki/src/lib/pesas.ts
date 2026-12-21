import type { Equipment } from './exercises'

export type Pesa = { name: string; hueco: string; level: number; equipo: Equipment; range: [number, number] }
const p = (name: string, hueco: string, level: number, equipo: Equipment, range: [number, number] = [10, 12]): Pesa => ({ name, hueco, level, equipo, range })

export const PESAS: Pesa[] = [
  p('Press de pecho en máquina', 'empuje', 1, 'maquinas'),
  p('Press de pecho con mancuernas', 'empuje', 2, 'mancuernas'),
  p('Press de banca con barra', 'empuje', 3, 'discos', [8, 10]),
  p('Press de hombro en máquina', 'hombro', 1, 'maquinas'),
  p('Press de hombro con mancuernas', 'hombro', 2, 'mancuernas'),
  p('Elevaciones laterales con mancuernas', 'hombro', 2.2, 'mancuernas', [12, 15]),
  p('Press militar con barra', 'hombro', 3, 'discos', [8, 10]),
  p('Remo con liga', 'jalon', 0.8, 'ligas', [12, 15]),
  p('Remo sentado en polea', 'jalon', 1, 'poleas'),
  p('Remo con mancuernas', 'jalon', 2, 'mancuernas'),
  p('Remo con barra', 'jalon', 3, 'discos', [8, 10]),
  p('Jalón al pecho en polea', 'dominada', 0.4, 'poleas'),
  p('Dominadas asistidas en máquina', 'dominada', 1.6, 'maquinas', [6, 10]),
  p('Extensión de tríceps en polea', 'fondo', 0.8, 'poleas', [12, 15]),
  p('Extensión de tríceps con mancuerna', 'fondo', 1.8, 'mancuernas', [12, 15]),
  p('Curl con liga', 'biceps', 0.8, 'ligas', [12, 15]),
  p('Curl en polea', 'biceps', 1, 'poleas', [12, 15]),
  p('Curl con mancuernas', 'biceps', 2, 'mancuernas'),
  p('Curl con barra', 'biceps', 3, 'discos'),
  p('Prensa de pierna', 'pierna', 1, 'maquinas'),
  p('Sentadilla goblet', 'pierna', 2, 'mancuernas'),
  p('Desplantes con mancuernas', 'pierna', 2.5, 'mancuernas'),
  p('Sentadilla con barra', 'pierna', 3, 'discos', [8, 10]),
  p('Curl femoral en máquina', 'bisagra', 1, 'maquinas'),
  p('Peso muerto rumano con mancuernas', 'bisagra', 2, 'mancuernas'),
  p('Peso muerto rumano con barra', 'bisagra', 3, 'discos', [8, 10]),
  p('Hip thrust con barra', 'bisagra', 3.2, 'discos'),
  p('Pantorrilla en máquina', 'pantorrilla', 1, 'maquinas', [12, 15]),
  p('Elevación de talones con mancuernas', 'pantorrilla', 2, 'mancuernas', [12, 15]),
  p('Crunch en polea', 'core', 3, 'poleas', [12, 15]),
]
export const CARGA: Equipment[] = ['discos', 'mancuernas', 'maquinas', 'poleas']
const ABAJO = ['pierna', 'bisagra', 'pantorrilla']

export type Carga = { range: [number, number]; paso: number; sube: number; como: string; inicio: number }
export function cargaDe(name: string): Carga | null {
  const o = PESAS.find(x => x.name === name.trim())
  if (!o || !CARGA.includes(o.equipo) || /asistidas/i.test(o.name)) return null
  const mancuerna = o.equipo === 'mancuernas'
  const como = mancuerna ? 'por mancuerna' : o.equipo === 'discos' ? 'en total, con la barra' : o.equipo === 'poleas' ? 'en la polea' : 'en la máquina'
  const inicio = mancuerna ? 4 : o.equipo === 'discos' ? 20 : 10
  return { range: o.range, paso: mancuerna ? 1 : 2.5, sube: mancuerna ? 2 : ABAJO.includes(o.hueco) ? 5 : 2.5, como, inicio }
}
export function sinCamara(name: string): boolean {
  const o = PESAS.find(x => x.name === name.trim())
  return !!o && (o.equipo === 'maquinas' || o.equipo === 'poleas')
}
export function kgTexto(kg: number): string {
  return `${Number.isInteger(kg) ? kg : kg.toFixed(1)} kg`
}
