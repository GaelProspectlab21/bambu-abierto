import { makeId, type Activity, type AppData, type Routine } from './model'
import type { Muscle } from './musculos'
import type { Muscle as Musculo } from './exercises'
import { musculoDeNombre, sinAcentos } from './musculoNombre'

/**
 * `musculos` son los 6 grupos de Mi rutina. `cuerpo` son los 13 músculos del coach con su peso (1 = lo carga de
 * verdad, 0.5 = ayuda): con eso el coach sabe qué dejar descansar después de escalar, nadar o correr. Estimado a
 * partir de lo que pide cada deporte; para escalar, la fuerza de antebrazo, dedos y jalón (revisiones de fisiología
 * de escalada). `alias` es cómo lo buscas: "climbing" encuentra Escalar.
 */
export type Deporte = { id: string; name: string; musculos: Muscle[]; cuerpo: Partial<Record<Musculo, 1 | 0.5>>; alias?: string[] }
const TODO: Muscle[] = ['Pecho', 'Espalda', 'Hombros', 'Brazos', 'Abdomen', 'Piernas']
const RAQUETA: Deporte['cuerpo'] = { hombros: 1, antebrazo: 1, cuadriceps: 0.5, pantorrillas: 0.5 }
export const DEPORTES: Deporte[] = [
  { id: 'futbol', name: 'Fútbol', musculos: ['Piernas'], cuerpo: { cuadriceps: 1, isquios: 1, gluteos: 1, pantorrillas: 1, aductores: 0.5 }, alias: ['soccer', 'fut', 'cascarita'] },
  { id: 'basquet', name: 'Básquet', musculos: ['Piernas', 'Hombros'], cuerpo: { cuadriceps: 1, pantorrillas: 1, gluteos: 0.5, hombros: 0.5 }, alias: ['basketball', 'basket', 'baloncesto'] },
  { id: 'voleibol', name: 'Vóleibol', musculos: ['Piernas', 'Hombros'], cuerpo: { cuadriceps: 1, pantorrillas: 1, hombros: 1, gluteos: 0.5 }, alias: ['volleyball', 'voley', 'volei'] },
  { id: 'americano', name: 'Fútbol americano', musculos: ['Piernas', 'Pecho', 'Hombros'], cuerpo: { cuadriceps: 1, gluteos: 1, pecho: 0.5, hombros: 0.5, core: 0.5 }, alias: ['football americano', 'tochito', 'tocho'] },
  { id: 'beisbol', name: 'Béisbol', musculos: ['Hombros', 'Brazos'], cuerpo: { hombros: 1, antebrazo: 0.5, core: 0.5 }, alias: ['baseball', 'softbol'] },
  { id: 'rugby', name: 'Rugby', musculos: ['Piernas', 'Pecho', 'Hombros'], cuerpo: { cuadriceps: 1, gluteos: 1, pecho: 0.5, hombros: 0.5, cuello: 0.5 } },
  { id: 'hockey', name: 'Hockey', musculos: ['Piernas'], cuerpo: { cuadriceps: 1, gluteos: 1, aductores: 0.5 } },
  { id: 'handball', name: 'Handball', musculos: ['Piernas', 'Hombros'], cuerpo: { hombros: 1, cuadriceps: 1, pantorrillas: 0.5 }, alias: ['balonmano'] },
  { id: 'escalar', name: 'Escalar', musculos: ['Espalda', 'Brazos', 'Abdomen'], cuerpo: { espalda: 1, biceps: 1, antebrazo: 1, hombros: 0.5, core: 0.5 }, alias: ['climbing', 'climb', 'boulder', 'bulder', 'escalada', 'rocodromo', 'muro', 'roca'] },
  { id: 'nadar', name: 'Nadar', musculos: ['Espalda', 'Hombros', 'Pecho'], cuerpo: { espalda: 1, hombros: 1, pecho: 0.5, triceps: 0.5 }, alias: ['natacion', 'swim', 'alberca'] },
  { id: 'box', name: 'Box', musculos: ['Hombros', 'Brazos', 'Abdomen'], cuerpo: { hombros: 1, triceps: 0.5, core: 0.5, pantorrillas: 0.5 }, alias: ['boxeo', 'boxing'] },
  { id: 'artes', name: 'Artes marciales', musculos: ['Piernas', 'Abdomen', 'Hombros'], cuerpo: { cuadriceps: 1, gluteos: 1, aductores: 0.5, core: 0.5 }, alias: ['karate', 'taekwondo', 'kung fu', 'muay thai', 'kickboxing'] },
  { id: 'lucha', name: 'Lucha o jiu-jitsu', musculos: ['Espalda', 'Brazos', 'Abdomen'], cuerpo: { espalda: 1, antebrazo: 1, core: 1, biceps: 0.5, cuello: 0.5 }, alias: ['bjj', 'judo', 'grappling', 'wrestling'] },
  { id: 'correr', name: 'Correr', musculos: ['Piernas'], cuerpo: { cuadriceps: 1, pantorrillas: 1, isquios: 0.5, gluteos: 0.5 }, alias: ['running', 'trotar', 'run'] },
  { id: 'bici', name: 'Bici', musculos: ['Piernas'], cuerpo: { cuadriceps: 1, gluteos: 0.5, pantorrillas: 0.5 }, alias: ['bicicleta', 'ciclismo', 'cycling', 'spinning'] },
  { id: 'caminar', name: 'Caminar', musculos: ['Piernas'], cuerpo: {}, alias: ['walk'] },
  { id: 'senderismo', name: 'Senderismo', musculos: ['Piernas'], cuerpo: { cuadriceps: 1, gluteos: 1, pantorrillas: 0.5 }, alias: ['hiking', 'cerro', 'montana'] },
  { id: 'tenis', name: 'Tenis', musculos: ['Hombros', 'Brazos', 'Piernas'], cuerpo: RAQUETA, alias: ['tennis'] },
  { id: 'padel', name: 'Pádel', musculos: ['Hombros', 'Brazos', 'Piernas'], cuerpo: RAQUETA },
  { id: 'frontenis', name: 'Frontenis', musculos: ['Hombros', 'Brazos', 'Piernas'], cuerpo: RAQUETA, alias: ['fronton', 'squash'] },
  { id: 'pingpong', name: 'Ping pong', musculos: ['Brazos'], cuerpo: { antebrazo: 0.5 }, alias: ['tenis de mesa'] },
  { id: 'badminton', name: 'Bádminton', musculos: ['Hombros', 'Piernas'], cuerpo: { hombros: 1, cuadriceps: 0.5, pantorrillas: 0.5 } },
  { id: 'remo', name: 'Remo', musculos: ['Espalda', 'Brazos', 'Piernas'], cuerpo: { espalda: 1, cuadriceps: 1, biceps: 0.5, antebrazo: 0.5 }, alias: ['rowing', 'kayak'] },
  { id: 'surf', name: 'Surf', musculos: ['Espalda', 'Hombros'], cuerpo: { espalda: 1, hombros: 1, core: 0.5 } },
  { id: 'patinar', name: 'Patinar o skate', musculos: ['Piernas'], cuerpo: { cuadriceps: 1, gluteos: 1, aductores: 0.5 }, alias: ['skate', 'patineta', 'patines'] },
  { id: 'baile', name: 'Baile', musculos: ['Piernas'], cuerpo: { cuadriceps: 0.5, pantorrillas: 0.5 }, alias: ['danza', 'dance'] },
  { id: 'yoga', name: 'Yoga', musculos: [], cuerpo: {} },
  { id: 'pilates', name: 'Pilates', musculos: ['Abdomen'], cuerpo: { core: 1 } },
  { id: 'crossfit', name: 'CrossFit', musculos: TODO, cuerpo: { cuadriceps: 1, gluteos: 1, hombros: 1, espalda: 0.5, pecho: 0.5, core: 0.5 } },
  { id: 'pesas', name: 'Gimnasio con pesas', musculos: TODO, cuerpo: { pecho: 0.5, espalda: 0.5, cuadriceps: 0.5, gluteos: 0.5 }, alias: ['gym', 'gimnasio', 'pesas'] },
  { id: 'golf', name: 'Golf', musculos: [], cuerpo: {} },
]
export const OTRO = 'otro'
export const DURACIONES = [30, 45, 60, 90, 120] as const
export const INTENSIDADES: [number, string, string][] = [[1, 'Suave', 'Platicando sin problema'], [2, 'Normal', 'Sudando, a buen ritmo'], [3, 'Fuerte', 'Al máximo, sin aire']]
export const DEPORTE_PREFIX = 'Deporte:'
export const DEPORTE_RE = /^[a-z]{2,20}$/

export type Nivel = 'nada' | 'rebaja' | 'descanso'
/** `ayer`: deportes fuertes de ayer que siguen pesando hoy (las agujetas llegan 24 a 72 h después). */
export type Ajuste = { nivel: Nivel; musculos: Muscle[]; nombres: string[]; minutos: number; ayer?: string[] }

export function buscarDeportes(q: string): Deporte[] {
  const b = sinAcentos(q.trim())
  return b ? DEPORTES.filter(d => [d.name, ...(d.alias ?? [])].some(n => sinAcentos(n).includes(b))) : DEPORTES
}
export function deportePorId(id: string | undefined): Deporte | null {
  return DEPORTES.find(d => d.id === id) ?? null
}
export function carga(minutos: number, intensidad: number): number {
  return minutos * (intensidad >= 3 ? 2 : intensidad === 2 ? 1.5 : 1)
}
export function nivelDe(c: number): Nivel {
  return c >= 120 ? 'descanso' : c >= 45 ? 'rebaja' : 'nada'
}
export function nombreDeporte(a: Activity): string {
  return deportePorId(a.deporte)?.name ?? ((a.note ?? '').replace(DEPORTE_PREFIX, '').trim() || 'Otro deporte')
}
export function deportesOn(data: AppData, day: string): Activity[] {
  return data.activities.filter(a => a.day === day && !!a.deporte)
}
function resumen(list: Activity[]): Ajuste | null {
  if (!list.length) return null
  const minutos = list.reduce((m, a) => m + (a.minutes ?? 0), 0)
  const c = list.reduce((m, a) => m + carga(a.minutes ?? 0, a.intensity ?? 2), 0)
  const musculos = [...new Set(list.flatMap(a => deportePorId(a.deporte)?.musculos ?? []))]
  return { nivel: nivelDe(c), musculos, nombres: list.map(nombreDeporte), minutos }
}
/** Carga desde la que un deporte de ayer todavía cambia tu rutina de hoy: 40 min normal o 30 fuerte. */
export const ARRASTRE = 60
function diaAntes(day: string): string {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() - 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/**
 * Lo que tus deportes le hacen a la rutina de HOY. Antes solo miraba el mismo día, pero las agujetas llegan
 * al día siguiente (pico de 24 a 72 h, Cheung 2003): escalabas el lunes y el martes la rutina de espalda te
 * pedía 5 rondas de dominadas. Ahora un deporte fuerte de ayer también quita esos músculos, nunca todo el día.
 */
export function ajusteDe(data: AppData, day: string): Ajuste | null {
  const hoy = resumen(deportesOn(data, day).filter(a => !a.sinAjuste))
  const ayer = deportesOn(data, diaAntes(day)).filter(a => !a.sinAjuste && cargaDe(a) >= ARRASTRE)
  const musAyer = [...new Set(ayer.flatMap(a => deportePorId(a.deporte)?.musculos ?? []))]
  if (!musAyer.length) return hoy
  const nombresAyer = [...new Set(ayer.map(nombreDeporte))]
  if (!hoy) return { nivel: 'rebaja', musculos: musAyer, nombres: [], minutos: 0, ayer: nombresAyer }
  return { ...hoy, nivel: hoy.nivel === 'descanso' ? 'descanso' : 'rebaja', musculos: [...new Set([...hoy.musculos, ...musAyer])], ayer: nombresAyer }
}
export function previa(dep: Deporte | null, minutos: number, intensidad: number): Ajuste {
  return { nivel: nivelDe(carga(minutos, intensidad)), musculos: dep?.musculos ?? [], nombres: [dep?.name ?? 'Otro deporte'], minutos }
}
export function ajustar(rt: Routine, aj: Ajuste | null): Routine | null {
  if (!aj || aj.nivel === 'nada') return rt
  if (aj.nivel === 'descanso') return null
  const usado = (name: string) => { const m = musculoDeNombre(name); return !!m && aj.musculos.includes(m) }
  const items = rt.items.filter(i => i.when || !usado(i.name)).map(i => !i.when && i.rounds ? { ...i, rounds: Math.min(i.rounds, 2) } : i)
  if (!items.some(i => !i.when)) return null
  return { ...rt, rounds: Math.min(rt.rounds, 2), items }
}
const MUSCULO_TEXTO: Record<Muscle, string> = { Pecho: 'pecho', Espalda: 'espalda', Hombros: 'hombros', Brazos: 'brazos', Abdomen: 'abdomen', Piernas: 'pierna' }
export function lista(xs: string[]): string {
  return xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`
}
export function decision(aj: Ajuste, base: Routine | null): string {
  if (aj.nivel === 'descanso') return 'Hoy descansas: ya cumpliste tu entreno.'
  if (aj.nivel === 'nada' || !base) return 'Tu rutina se queda igual.'
  const porAyer = !aj.nombres.length && aj.ayer?.length ? `Ayer hiciste ${lista(aj.ayer.map(n => n.toLowerCase()))}: ` : ''
  if (!ajustar(base, aj)) return porAyer ? `${porAyer}hoy esos músculos descansan.` : 'Hoy descansas: ya usaste todo lo que tocaba.'
  const quita = aj.musculos.filter(m => base.items.some(i => !i.when && musculoDeNombre(i.name) === m)).map(m => MUSCULO_TEXTO[m])
  if (porAyer) return `${porAyer}${quita.length ? `te quito ${lista(quita)} y bajo a 2 rondas.` : 'bajo tu rutina a 2 rondas.'}`
  return quita.length ? `Te quito ${lista(quita)} y bajo a 2 rondas.` : 'Bajo tu rutina a 2 rondas.'
}
export function deporteActivity(day: string, dep: Deporte | null, nombre: string, minutos: number, intensidad: number, ajusta: boolean): Activity {
  return { id: `deporte:${makeId()}`, day, kind: 'other', minutes: minutos, intensity: intensidad, deporte: dep?.id ?? OTRO, note: `${DEPORTE_PREFIX} ${(dep?.name ?? nombre).slice(0, 40)}`, ...(ajusta ? {} : { sinAjuste: true }) }
}
export function deporteXpOn(data: AppData, day: string): number {
  const aj = resumen(deportesOn(data, day))
  return !aj ? 0 : aj.nivel === 'descanso' ? 30 : aj.nivel === 'rebaja' ? 15 : 10
}

export function cargaDe(a: Activity): number {
  return carga(a.minutes ?? (a.kind === 'football' ? 90 : 0), a.intensity ?? 2)
}
export function cuerpoDeporte(id: string | undefined): Deporte['cuerpo'] {
  return deportePorId(id)?.cuerpo ?? {}
}
const cuentaFuera = (a: Activity) => !!a.deporte || a.kind === 'football'
/**
 * Cuánto cierra tu anillo de Cuerpo lo que hiciste fuera del plan (deportes y fútbol), de 0 a 1.
 * 60 de carga (40 min normal, 30 fuerte o 60 suave) lo cierra: escalar 90 min ES entrenar aunque no hayas
 * tocado tu rutina. Así la racha ya no se rompe el día que el entreno fue en el muro y no en la casa.
 */
export function creditoDeporte(data: AppData, day: string): number {
  const c = data.activities.filter(a => a.day === day && cuentaFuera(a)).reduce((m, a) => m + cargaDe(a), 0)
  return Math.min(1, c / 60)
}
/**
 * El día después de un deporte en serio, el coach pregunta por agujetas y solo ofrece los músculos que ese
 * deporte cargó (escalar: espalda, bíceps, antebrazo...). Si ya anotaste agujetas hoy, no vuelve a preguntar.
 */
export function agujetasPorPreguntar(data: AppData, today: string): { texto: string; musculos: Musculo[] } | null {
  const list = data.activities.filter(a => a.day === diaAntes(today) && cuentaFuera(a) && cargaDe(a) >= 45)
  if (!list.length || (data.checkins.find(c => c.day === today)?.soreness ?? []).length) return null
  const pesos = new Map<Musculo, number>()
  for (const a of list) for (const [m, w] of Object.entries(a.kind === 'football' ? cuerpoDeporte('futbol') : cuerpoDeporte(a.deporte))) pesos.set(m as Musculo, Math.max(pesos.get(m as Musculo) ?? 0, w ?? 0))
  const musculos = [...pesos.entries()].sort((x, y) => y[1] - x[1]).map(([m]) => m)
  return musculos.length ? { texto: deportesTexto({ ...data, activities: list }, list[0].day), musculos } : null
}
/** "escalar 90 min" para los textos de los anillos. */
export function deportesTexto(data: AppData, day: string): string {
  return data.activities.filter(a => a.day === day && cuentaFuera(a)).map(a => `${(a.kind === 'football' ? 'fútbol' : nombreDeporte(a).toLowerCase())} ${a.minutes ?? 90} min`).join(' · ')
}
