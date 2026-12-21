import type { Modules } from './model'

export type Meta = 'fuerte' | 'cel' | 'leer' | 'dios' | 'tareas' | 'comer' | 'dinero' | 'dormir'
export const METAS: { id: Meta; label: string; text: string }[] = [
  { id: 'fuerte', label: 'Ejercicio', text: 'La cámara cuenta tus repeticiones' },
  { id: 'comer', label: 'Comida', text: 'Calorías y proteína' },
  { id: 'cel', label: 'Uso del cel', text: 'Tus redes esperan a que entrenes' },
  { id: 'dinero', label: 'Dinero', text: 'Gastos y cuentas' },
  { id: 'leer', label: 'Lectura', text: 'Cuánto lees al día' },
  { id: 'tareas', label: 'Pendientes', text: 'Tu lista del día' },
  { id: 'dormir', label: 'Sueño', text: 'Tu hora de despertar' },
  { id: 'dios', label: 'Biblia', text: 'Tu avance capítulo por capítulo' },
]

export function modulosDe(metas: Meta[]): Modules {
  const m = new Set(metas)
  const mods = { training: m.has('fuerte') || m.has('cel'), reading: m.has('leer') || m.has('dios'), bible: m.has('dios'), focus: m.has('tareas'), food: m.has('comer') }
  const money = m.has('dinero')
  return Object.values(mods).some(Boolean) || money ? { ...mods, money } : { reading: true, bible: false, training: true, focus: true, food: false, money: false }
}

export function habitosDe(metas: Meta[]): string[] {
  const out = new Set<string>(['cama'])
  if (metas.includes('dios')) out.add('oracion')
  if (metas.includes('dormir')) { out.add('dormir'); out.add('pantallas') }
  if (metas.includes('cel')) out.add('pantallas')
  if (metas.includes('comer')) { out.add('comida'); out.add('agua') }
  if (metas.includes('fuerte')) out.add('estirar')
  return [...out]
}

export const DEPORTES_INICIO = ['futbol', 'basquet', 'correr', 'bici', 'nadar', 'box', 'voleibol', 'pesas', 'baile']
export const DIAS: [number, string][] = [[1, 'Lun'], [2, 'Mar'], [3, 'Mié'], [4, 'Jue'], [5, 'Vie'], [6, 'Sáb'], [0, 'Dom']]

export function diasTexto(dias: number[]): string {
  const xs = DIAS.filter(([d]) => dias.includes(d)).map(([, l]) => l.toLowerCase())
  return xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`
}

export type Paso = 'wake' | 'metas' | 'amigos' | 'redes' | 'dia' | 'reloj' | 'edad' | 'finanzas' | 'habitos' | 'final'
export function pasosDe(metas: Meta[], competir: boolean): Paso[] {
  const mods = modulosDe(metas)
  return ['wake', 'metas',
    ...(!competir ? ['amigos' as Paso] : []),
    ...(!competir && mods.training ? ['redes' as Paso] : []),
    ...(!competir && (mods.training || metas.includes('dormir')) ? ['dia' as Paso] : []),
    ...(competir || mods.training ? ['reloj' as Paso] : []),
    ...(mods.food ? ['edad' as Paso] : []),
    ...(mods.money ? ['finanzas' as Paso] : []),
    ...(!competir ? ['habitos' as Paso] : []),
    'final']
}
