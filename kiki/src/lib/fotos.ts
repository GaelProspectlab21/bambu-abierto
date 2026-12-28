import { shiftDay } from './jardin'
import type { Photo, Pose } from './photos'

export const POSES: [Pose, string][] = [['frente', 'Frente'], ['lado', 'Lado'], ['espalda', 'Espalda']]
export const nombrePose = (p: Pose) => POSES.find(x => x[0] === p)?.[1] ?? 'Frente'
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
type Ficha = Pick<Photo, 'id' | 'day' | 'pose' | 'at'>
export const ordena = <T extends Ficha>(l: T[]): T[] => [...l].sort((a, b) => b.day.localeCompare(a.day) || b.at - a.at)

export function porMes<T extends Ficha>(fotos: T[]): { mes: string; titulo: string; fotos: T[] }[] {
  const meses = new Map<string, T[]>()
  for (const f of ordena(fotos)) meses.set(f.day.slice(0, 7), [...(meses.get(f.day.slice(0, 7)) ?? []), f])
  return [...meses].map(([mes, l]) => ({ mes, titulo: `${MESES[Number(mes.slice(5)) - 1]} ${mes.slice(0, 4)}`, fotos: l }))
}
export function turno<T extends Ficha>(fotos: T[], today: string): { pose: Pose; ultima: T | null; toca: boolean }[] {
  return POSES.map(([pose]) => { const ultima = ordena(fotos.filter(f => f.pose === pose))[0] ?? null; return { pose, ultima, toca: !ultima || ultima.day <= shiftDay(today, -30) } })
}
export function siguiente<T extends Ficha>(fotos: T[], today: string): string | null {
  const t = turno(fotos, today)
  return t.some(x => x.toca) ? null : t.map(x => shiftDay(x.ultima!.day, 30)).sort()[0]
}
