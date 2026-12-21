import { EXERCISES, type Equipment } from './exercises'
import type { Routine, RoutineItem, TrainPlan } from './model'
import { roundsOf } from './rutina'

export type Nivel = 'empiezo' | 'entreno' | 'avanzado'
export type Minutos = 15 | 30 | 45
export type Lugar = 'casa' | 'gym' | 'mixto'
export type Respuestas = { equipo: Equipment[]; dias: number; minutos: Minutos; nivel: Nivel; lugar?: Lugar; gym?: Equipment[] }
type Hueco = 'empuje' | 'hombro' | 'jalon' | 'dominada' | 'fondo' | 'biceps' | 'pierna' | 'bisagra' | 'pantorrilla' | 'core'
export type Opcion = { name: string; hueco: Hueco; level: number; kind: 'reps' | 'seconds'; range: [number, number]; equipo: Equipment[] }

const DE_GAEL: Partial<Record<string, Hueco>> = { empuje: 'empuje', hombro: 'hombro', jalon: 'jalon', jalon_ancho: 'jalon', aduccion: 'dominada', biceps: 'biceps', pierna: 'pierna', bisagra: 'bisagra', pantorrilla: 'pantorrilla', core: 'core' }
const EXTRA: Opcion[] = [
  { name: 'Dominadas australianas', hueco: 'jalon', level: 2.5, kind: 'reps', range: [6, 12], equipo: ['barra'] },
  { name: 'Chin ups', hueco: 'dominada', level: 2.5, kind: 'reps', range: [3, 10], equipo: ['barra'] },
  { name: 'Colgarse de la barra', hueco: 'dominada', level: 0.5, kind: 'seconds', range: [15, 40], equipo: ['barra'] },
  { name: 'Fondos en banco', hueco: 'fondo', level: 1, kind: 'reps', range: [8, 15], equipo: ['silla'] },
  { name: 'Fondos', hueco: 'fondo', level: 2, kind: 'reps', range: [5, 12], equipo: ['paralelas'] },
  { name: 'Lagartijas cerradas', hueco: 'fondo', level: 1.5, kind: 'reps', range: [6, 12], equipo: ['nada'] },
  { name: 'Elevaciones de piernas colgado', hueco: 'core', level: 5, kind: 'reps', range: [5, 12], equipo: ['barra'] },
  { name: 'Wall sit', hueco: 'pierna', level: 0.5, kind: 'seconds', range: [20, 60], equipo: ['pared'] },
]
const pesa = (name: string, hueco: Hueco, level: number, equipo: Equipment, range: [number, number] = [10, 12]): Opcion => ({ name, hueco, level, kind: 'reps', range, equipo: [equipo] })
const PESAS: Opcion[] = [
  pesa('Press de pecho en máquina', 'empuje', 1, 'maquinas'),
  pesa('Press de pecho con mancuernas', 'empuje', 2, 'mancuernas'),
  pesa('Press de banca con barra', 'empuje', 3, 'discos', [8, 10]),
  pesa('Press de hombro en máquina', 'hombro', 1, 'maquinas'),
  pesa('Press de hombro con mancuernas', 'hombro', 2, 'mancuernas'),
  pesa('Elevaciones laterales con mancuernas', 'hombro', 2.2, 'mancuernas', [12, 15]),
  pesa('Press militar con barra', 'hombro', 3, 'discos', [8, 10]),
  pesa('Remo con liga', 'jalon', 0.8, 'ligas', [12, 15]),
  pesa('Remo sentado en polea', 'jalon', 1, 'poleas'),
  pesa('Remo con mancuernas', 'jalon', 2, 'mancuernas'),
  pesa('Remo con barra', 'jalon', 3, 'discos', [8, 10]),
  pesa('Jalón al pecho en polea', 'dominada', 0.4, 'poleas'),
  pesa('Dominadas asistidas en máquina', 'dominada', 1.6, 'maquinas', [6, 10]),
  pesa('Extensión de tríceps en polea', 'fondo', 0.8, 'poleas', [12, 15]),
  pesa('Extensión de tríceps con mancuerna', 'fondo', 1.8, 'mancuernas', [12, 15]),
  pesa('Curl con liga', 'biceps', 0.8, 'ligas', [12, 15]),
  pesa('Curl en polea', 'biceps', 1, 'poleas', [12, 15]),
  pesa('Curl con mancuernas', 'biceps', 2, 'mancuernas'),
  pesa('Curl con barra', 'biceps', 3, 'discos'),
  pesa('Prensa de pierna', 'pierna', 1, 'maquinas'),
  pesa('Sentadilla goblet', 'pierna', 2, 'mancuernas'),
  pesa('Desplantes con mancuernas', 'pierna', 2.5, 'mancuernas'),
  pesa('Sentadilla con barra', 'pierna', 3, 'discos', [8, 10]),
  pesa('Curl femoral en máquina', 'bisagra', 1, 'maquinas'),
  pesa('Peso muerto rumano con mancuernas', 'bisagra', 2, 'mancuernas'),
  pesa('Peso muerto rumano con barra', 'bisagra', 3, 'discos', [8, 10]),
  pesa('Hip thrust con barra', 'bisagra', 3.2, 'discos'),
  pesa('Pantorrilla en máquina', 'pantorrilla', 1, 'maquinas', [12, 15]),
  pesa('Elevación de talones con mancuernas', 'pantorrilla', 2, 'mancuernas', [12, 15]),
  pesa('Crunch en polea', 'core', 3, 'poleas', [12, 15]),
]
export const OPCIONES: Opcion[] = [
  ...EXERCISES.flatMap(e => { const h = DE_GAEL[e.slot]; return h ? [{ name: e.name, hueco: h, level: e.level, kind: e.mode, range: e.range, equipo: e.equipment }] : [] }),
  ...EXTRA,
  ...PESAS,
]

export const EQUIPO_CASA: { id: Equipment; label: string }[] = [
  { id: 'nada', label: 'Solo el piso' }, { id: 'mancuernas', label: 'Pesas o mancuernas' }, { id: 'barra', label: 'Barra de dominadas' }, { id: 'ligas', label: 'Ligas' },
  { id: 'silla', label: 'Silla o banco' }, { id: 'paralelas', label: 'Paralelas' }, { id: 'remo', label: 'Máquina de remo' }, { id: 'cardio', label: 'Caminadora o bici' },
  { id: 'pared', label: 'Pared' }, { id: 'mesa', label: 'Mesa firme' }, { id: 'mochila', label: 'Mochila con peso' }, { id: 'toalla', label: 'Toalla' }, { id: 'libros', label: 'Libros' },
]
export const EQUIPO_GYM: { id: Equipment; label: string }[] = [
  { id: 'discos', label: 'Barra con discos' }, { id: 'mancuernas', label: 'Mancuernas' }, { id: 'maquinas', label: 'Máquinas' }, { id: 'poleas', label: 'Poleas' },
  { id: 'barra', label: 'Barra de dominadas' }, { id: 'paralelas', label: 'Paralelas' }, { id: 'remo', label: 'Máquina de remo' }, { id: 'cardio', label: 'Caminadora o bici' },
]
export const EQUIPO = [...EQUIPO_CASA, ...EQUIPO_GYM.filter(g => !EQUIPO_CASA.some(c => c.id === g.id))]
export const LUGARES: { id: Lugar; label: string }[] = [{ id: 'casa', label: 'En casa' }, { id: 'gym', label: 'En el gym' }, { id: 'mixto', label: 'Mixto' }]
const DE_GYM = new Set<Equipment>(['discos', 'maquinas', 'poleas'])
export function equipoTotal(r: Pick<Respuestas, 'equipo' | 'gym' | 'lugar'>): Equipment[] {
  return [...new Set<Equipment>(['nada', ...r.equipo, ...(r.lugar === 'mixto' ? r.gym ?? [] : [])])]
}
export function separarEquipo(guardado: Equipment[]): { lugar: Lugar; casa: Equipment[]; gym: Equipment[] } {
  const enGym = guardado.some(e => DE_GYM.has(e)), enCasa = guardado.some(e => !EQUIPO_GYM.some(g => g.id === e) && e !== 'nada')
  const gym = guardado.filter(e => EQUIPO_GYM.some(g => g.id === e)), casa = guardado.filter(e => EQUIPO_CASA.some(c => c.id === e))
  const lugar: Lugar = enGym ? enCasa ? 'mixto' : 'gym' : 'casa'
  return { lugar, casa: lugar !== 'gym' && casa.length ? casa : ['nada'], gym: enGym ? gym : EQUIPO_GYM.map(g => g.id) }
}
export const NIVELES: { id: Nivel; label: string }[] = [{ id: 'empiezo', label: 'Empiezo' }, { id: 'entreno', label: 'Ya entreno' }, { id: 'avanzado', label: 'Avanzado' }]

type Tipo = 'torso' | 'pierna' | 'completo'
const SESION: Record<Tipo, { title: string; huecos: Hueco[] }> = {
  torso: { title: 'Torso', huecos: ['empuje', 'jalon', 'hombro', 'dominada', 'fondo', 'biceps', 'core'] },
  pierna: { title: 'Pierna y core', huecos: ['pierna', 'bisagra', 'core', 'pantorrilla', 'pierna', 'core', 'bisagra'] },
  completo: { title: 'Cuerpo completo', huecos: ['pierna', 'empuje', 'jalon', 'bisagra', 'hombro', 'core', 'dominada'] },
}
const SEMANA: Record<number, (Tipo | null)[]> = {
  2: ['completo', null, null, 'completo', null, null, null],
  3: ['torso', null, 'pierna', null, 'completo', null, null],
  4: ['torso', 'pierna', null, 'torso', 'pierna', null, null],
  5: ['torso', 'pierna', null, 'torso', 'pierna', 'completo', null],
  6: ['torso', 'pierna', 'torso', 'pierna', 'torso', 'pierna', null],
}
const POR_TIEMPO: Record<Minutos, { ejercicios: number; rondas: number }> = { 15: { ejercicios: 3, rondas: 2 }, 30: { ejercicios: 5, rondas: 3 }, 45: { ejercicios: 7, rondas: 3 } }
const PUNTO: Record<Nivel, number> = { empiezo: 0, entreno: 0.5, avanzado: 1 }

const tiene = (o: Opcion, equipo: Equipment[]) => o.equipo.every(e => e === 'nada' || equipo.includes(e))
export function escalera(hueco: Hueco, equipo: Equipment[]): Opcion[] {
  return OPCIONES.filter(o => o.hueco === hueco && tiene(o, equipo)).sort((a, b) => a.level - b.level)
}
function meta(o: Opcion, nivel: Nivel): number {
  const [lo, hi] = o.range
  return Math.round(lo + (hi - lo) * PUNTO[nivel] * 0.6)
}
const CARGA: Equipment[] = ['discos', 'mancuernas', 'maquinas', 'poleas']
const CON_PESO: Hueco[] = ['empuje', 'hombro', 'jalon', 'biceps', 'pierna', 'bisagra', 'pantorrilla']
function elegir(hueco: Hueco, r: Respuestas, usados: Set<string>, otra: boolean): Opcion | null {
  const todas = escalera(hueco, r.equipo).filter(o => !usados.has(o.name))
  const pesas = CON_PESO.includes(hueco) ? todas.filter(o => o.equipo.some(e => CARGA.includes(e))) : []
  const lista = pesas.length ? pesas : todas
  if (!lista.length) return null
  const i = Math.round((lista.length - 1) * PUNTO[r.nivel])
  return lista[otra && lista.length > 1 ? (i > 0 ? i - 1 : i + 1) : i]
}

export function armarSemana(r: Respuestas): (Routine | null)[] {
  const dias = Math.max(2, Math.min(6, Math.round(r.dias)))
  const { ejercicios, rondas } = POR_TIEMPO[r.minutos]
  const vistos: Record<Tipo, number> = { torso: 0, pierna: 0, completo: 0 }
  let sesion = 0
  return SEMANA[dias].map((tipo, d) => {
    if (!tipo) return null
    const otra = vistos[tipo]++ % 2 === 1
    const gym = r.lugar === 'gym' || (r.lugar === 'mixto' && sesion % 2 === 0)
    sesion++
    const equipo = [...new Set<Equipment>(['nada', ...(r.lugar === 'mixto' && gym ? r.gym ?? [] : r.equipo)])]
    const usados = new Set<string>()
    const items: RoutineItem[] = []
    for (const hueco of SESION[tipo].huecos) {
      if (items.length >= ejercicios) break
      const o = elegir(hueco, { ...r, equipo }, usados, otra)
      if (!o) continue
      usados.add(o.name)
      items.push({ id: `b${d}-${items.length}`, name: o.name, kind: o.kind, target: meta(o, r.nivel) })
    }
    if (!items.length) return null
    const calienta = r.minutos >= 30 ? equipo.includes('remo') ? 'Calentamiento: 5 min de remo' : equipo.includes('cardio') ? 'Calentamiento: 5 min de caminadora o bici' : '' : ''
    const antes: RoutineItem[] = calienta ? [{ id: `b${d}-c`, name: calienta, kind: 'free', target: 0, when: 'before', rounds: 1 }] : []
    return { title: r.lugar === 'mixto' ? `${SESION[tipo].title} ${gym ? 'en el gym' : 'en casa'}` : SESION[tipo].title, rounds: rondas, items: [...antes, ...items] }
  })
}

export function planArmado(base: TrainPlan, r: Respuestas): TrainPlan {
  return { ...base, week: armarSemana(r) }
}

export type Tiempo = 0 | 15 | 30
type Familia = 'jalonV' | 'jalonH' | 'empujeH' | 'empujeV' | 'fondo' | 'rodilla' | 'cadera' | 'core' | 'planche' | 'lever' | 'muscleup' | 'biceps' | 'otro'
const VALOR: [RegExp, number, Familia][] = [
  [/estiramiento|practica de|correr|caminar|bici|movilidad|calentamiento/, 0, 'otro'],
  [/colgarse|superman|compresion|talon|pantorrilla|antebrazo|muneca|cuello|negativas de handstand|despegar pies|toque de hombros|agarre/, 1, 'otro'],
  [/press de (banca|pecho)/, 9, 'empujeH'],
  [/press (militar|de hombro)/, 8, 'empujeV'],
  [/jal[oó]n al pecho/, 9, 'jalonV'],
  [/prensa de pierna/, 8, 'rodilla'],
  [/curl femoral|hip thrust/, 7, 'cadera'],
  [/curl|bicep/, 5, 'biceps'],
  [/muscle up/, 7, 'muscleup'],
  [/australiana|remo/, 9, 'jalonH'],
  [/dominada|chin up|pull up/, 10, 'jalonV'],
  [/handstand push|pike push/, 10, 'empujeV'],
  [/handstand|parado de cabeza/, 4, 'empujeV'],
  [/fondos? en banco/, 8, 'fondo'],
  [/fondo/, 10, 'fondo'],
  [/planche lean/, 4, 'planche'],
  [/ranita|cuervo/, 6, 'planche'],
  [/planche/, 8, 'planche'],
  [/lever/, 7, 'lever'],
  [/lagartijas? (inclinada|en rodillas|con toque)/, 6, 'empujeH'],
  [/declinada|arquero|archer|una mano|one arm/, 10, 'empujeH'],
  [/diamante|diamond/, 9, 'empujeH'],
  [/lagartija|push up|flexion/, 7, 'empujeH'],
  [/pistol|bulgara/, 10, 'rodilla'],
  [/desplante|zancada|lunge/, 9, 'rodilla'],
  [/sentadilla|squat/, 8, 'rodilla'],
  [/wall sit/, 3, 'rodilla'],
  [/nordic/, 8, 'cadera'],
  [/puente de gluteo sostenido/, 2, 'cadera'],
  [/puente|bisagra|peso muerto/, 7, 'cadera'],
  [/leg raise|elevaciones de pierna|toes to bar|dragon/, 8, 'core'],
  [/l sit|hollow|v-up/, 7, 'core'],
  [/aguante isometrico/, 2, 'core'],
  [/plancha lateral/, 5, 'core'],
  [/plancha/, 6, 'core'],
  [/abs|abdom|crunch|russian|cracker/, 5, 'core'],
]
const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function valorDe(item: RoutineItem): { valor: number; familia: Familia } {
  if (item.kind === 'free' || item.when === 'after') return { valor: 0, familia: 'otro' }
  const n = plano(item.name)
  const v = VALOR.find(([re]) => re.test(n))
  return v ? { valor: v[1], familia: v[2] } : { valor: 5, familia: 'otro' }
}
const REPITE = 2
export function elegirCorta(rt: Routine, cuantos: number): RoutineItem[] {
  const vistos = new Set<string>()
  const lista = rt.items.filter(i => !vistos.has(i.name) && !!vistos.add(i.name)).map((item, orden) => ({ item, orden, ...valorDe(item) })).filter(c => c.valor >= 4)
  const usadas = new Map<Familia, number>()
  const elegidos: typeof lista = []
  while (elegidos.length < cuantos) {
    const libres = lista.filter(c => !elegidos.includes(c))
    if (!libres.length) break
    const puntos = (c: typeof lista[number]) => c.valor - REPITE * (c.familia === 'otro' ? 0 : usadas.get(c.familia) ?? 0)
    const mejor = libres.reduce((a, b) => puntos(b) > puntos(a) ? b : a)
    elegidos.push(mejor)
    usadas.set(mejor.familia, (usadas.get(mejor.familia) ?? 0) + 1)
  }
  return elegidos.sort((a, b) => a.orden - b.orden).map(c => c.item)
}
export function recortable(rt: Routine): boolean {
  return elegirCorta(rt, 3).length >= 3 && rt.items.length > 3
}
const HABILIDAD: Familia[] = ['planche', 'lever']
export function habilidadDe(rt: Routine, ya: RoutineItem[]): RoutineItem | null {
  if (ya.some(i => HABILIDAD.includes(valorDe(i).familia))) return null
  const opciones = rt.items.filter(i => { const v = valorDe(i); return v.valor >= 6 && HABILIDAD.includes(v.familia) }).sort((a, b) => valorDe(b).valor - valorDe(a).valor)
  const jala = ya.some(i => ['jalonV', 'jalonH'].includes(valorDe(i).familia))
  return opciones.find(i => valorDe(i).familia === (jala ? 'lever' : 'planche')) ?? opciones[0] ?? null
}
export function recortar(rt: Routine, minutos: Tiempo): Routine {
  if (!minutos || !recortable(rt)) return rt
  const base = elegirCorta(rt, minutos === 15 ? 3 : 5)
  const hab = minutos === 15 ? habilidadDe(rt, base) : null
  const items = hab ? rt.items.filter(i => i === hab || base.includes(i)) : base
  return { ...rt, rounds: minutos === 15 ? 2 : Math.min(3, rt.rounds), items: items.map(i => ({ ...i, rounds: undefined, when: undefined })) }
}
export function minutosDe(rt: Routine, descanso: number): number {
  const series = rt.items.reduce((a, i) => a + roundsOf(rt, i) * (i.sides ? 2 : 1), 0)
  return Math.max(1, Math.round(series * (40 + descanso) / 60))
}

export function semanaVacia(): TrainPlan {
  return { deadline: '19:00', lock: false, restSeconds: 60, week: [null, null, null, null, null, null, null] }
}

export type Cambio = { opcion: Opcion; etiqueta: 'Más fácil' | 'Más difícil' | 'Otra opción' }
export function cambiosPara(nombre: string, equipo: Equipment[], kind: 'reps' | 'seconds' | 'free'): Cambio[] {
  const actual = OPCIONES.find(o => o.name === nombre)
  if (!actual) return OPCIONES.filter(o => tiene(o, equipo) && o.name !== nombre && (kind === 'free' || o.kind === kind)).slice(0, 12).map(opcion => ({ opcion, etiqueta: 'Otra opción' as const }))
  return escalera(actual.hueco, equipo).filter(o => o.name !== nombre).map(opcion => ({ opcion, etiqueta: opcion.level < actual.level ? 'Más fácil' as const : opcion.level > actual.level ? 'Más difícil' as const : 'Otra opción' as const }))
}

export function cambiarEnSemana(plan: TrainPlan, nombre: string, opcion: Opcion, nivel: Nivel = 'entreno'): TrainPlan {
  return { ...plan, week: plan.week.map(rt => rt ? { ...rt, items: rt.items.map(i => i.name === nombre ? { ...i, name: opcion.name, kind: opcion.kind, target: meta(opcion, nivel), quiet: undefined } : i) } : rt) }
}

export function quitarDeSemana(plan: TrainPlan, nombre: string): TrainPlan {
  return { ...plan, week: plan.week.map(rt => { if (!rt) return rt; const items = rt.items.filter(i => i.name !== nombre); return items.length ? { ...rt, items } : null }) }
}
