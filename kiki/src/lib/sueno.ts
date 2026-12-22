import type { Activity, AppData, HabitDef } from './model'
import type { RegReloj } from './nube'
import { shiftDay } from './jardin'
import { bedtime, hhmm, minutesOf } from './reminders'

export const SUENO_PREFIX = 'Sueño:'
export const AJUSTE_ID = 'sueno:ajuste'
export const TOLERANCIA = 20

export type Fases = { profundo: number; ligero: number; rem: number; despierto: number }
export type Detalle = {
  pulso?: [number, number]
  hrv?: [number, number, number, number, number]
  aire?: [number, number, number]
  oxigeno?: [number, number]
  estres?: number
  veces?: number
  bateria?: [number, number]
  manana?: number
  curvaPulso?: number[]
  curvaHrv?: number[]
}
export type Noche = {
  day: string
  durmio?: boolean
  desperto?: boolean
  inicio?: string
  fin?: string
  minutos?: number
  puntos?: number
  fases?: Fases
  necesita?: number
  garmin?: boolean
  corregida?: boolean
  detalle?: Detalle
}
export type Metas = { cama: string; despertar: string; horas: number }

export const idNoche = (day: string) => `sueno:${day}`
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/

export function metasSueno(data: AppData): Metas {
  const { reminders, sleepTarget } = data.settings
  return { cama: bedtime(reminders, sleepTarget), despertar: reminders.wake, horas: sleepTarget }
}

export function desfase(hora: string, meta: string): number {
  const d = (((minutesOf(hora) - minutesOf(meta)) % 1440) + 1440) % 1440
  return d > 720 ? d - 1440 : d
}
export const aTiempo = (hora: string, meta: string) => desfase(hora, meta) <= TOLERANCIA
export const duracion = (inicio: string, fin: string) => (((minutesOf(fin) - minutesOf(inicio)) % 1440) + 1440) % 1440

export function textoMinutos(min: number): string {
  const m = Math.max(0, Math.round(min)), h = Math.floor(m / 60), r = m % 60
  return !h ? `${r} min` : r ? `${h} h ${r} min` : `${h} h`
}

const PUNTOS_CURVA = 20
const linea = (v: number[], base: number, paso: number) => v.slice(0, PUNTOS_CURVA).map(x => Math.max(0, Math.min(35, Math.round((x - base) / paso))).toString(36)).join('')
const deLinea = (t: string, base: number, paso: number) => /^[0-9a-z]{8,20}$/.test(t) ? [...t].map(c => base + parseInt(c, 36) * paso) : undefined

export function escribeDetalle(d: Detalle): string {
  const p: string[] = [], n = (v: number[]) => v.map(Math.round).join(',')
  if (d.pulso) p.push(`h${n(d.pulso)}`)
  if (d.hrv) p.push(`v${n(d.hrv)}`)
  if (d.aire) p.push(`r${n(d.aire)}`)
  if (d.oxigeno) p.push(`o${n(d.oxigeno)}`)
  if (d.estres !== undefined) p.push(`s${Math.round(d.estres)}`)
  if (d.veces !== undefined) p.push(`w${Math.round(d.veces)}`)
  if (d.bateria) p.push(`y${n(d.bateria)}`)
  if (d.manana !== undefined) p.push(`m${Math.round(d.manana)}`)
  if (d.curvaPulso) p.push(`P${linea(d.curvaPulso, 35, 2)}`)
  if (d.curvaHrv) p.push(`H${linea(d.curvaHrv, 15, 4)}`)
  return p.join('.')
}

export function leeDetalle(t: string): Detalle | undefined {
  const d: Detalle = {}
  const varios = (v: string, cuantos: number, min: number, max: number) => {
    const x = v.split(',').map(y => numero(y, min, max))
    return x.length === cuantos && x.every(y => y !== undefined) ? x as number[] : undefined
  }
  for (const x of t.split('.')) {
    const k = x[0], v = x.slice(1)
    if (k === 'h') d.pulso = varios(v, 2, 25, 200) as Detalle['pulso']
    else if (k === 'v') d.hrv = varios(v, 5, 0, 250) as Detalle['hrv']
    else if (k === 'r') d.aire = varios(v, 3, 4, 40) as Detalle['aire']
    else if (k === 'o') d.oxigeno = varios(v, 2, 50, 100) as Detalle['oxigeno']
    else if (k === 's') d.estres = numero(v, 0, 100)
    else if (k === 'w') d.veces = numero(v, 0, 60)
    else if (k === 'y') d.bateria = varios(v, 2, 0, 100) as Detalle['bateria']
    else if (k === 'm') d.manana = numero(v, 60, 900)
    else if (k === 'P') d.curvaPulso = deLinea(v, 35, 2)
    else if (k === 'H') d.curvaHrv = deLinea(v, 15, 4)
  }
  const limpio = Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)) as Detalle
  return Object.keys(limpio).length ? limpio : undefined
}

export function escribeNoche(n: Noche): string {
  const p: string[] = []
  if (n.durmio !== undefined) p.push(`d${+n.durmio}`)
  if (n.desperto !== undefined) p.push(`l${+n.desperto}`)
  if (n.inicio) p.push(`a${n.inicio}`)
  if (n.fin) p.push(`b${n.fin}`)
  if (n.minutos !== undefined) p.push(`t${Math.round(n.minutos)}`)
  if (n.puntos !== undefined) p.push(`p${Math.round(n.puntos)}`)
  if (n.fases) p.push(`f${[n.fases.profundo, n.fases.ligero, n.fases.rem, n.fases.despierto].map(Math.round).join(',')}`)
  if (n.necesita !== undefined) p.push(`n${Math.round(n.necesita)}`)
  if (n.garmin) p.push('g1')
  if (n.corregida) p.push('c1')
  if (n.detalle) p.push(`x${escribeDetalle(n.detalle)}`)
  return `${SUENO_PREFIX} ${p.join(' ')}`
}

const numero = (v: string, min: number, max: number) => { const n = Number(v); return v !== '' && Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : undefined }

export function leeNoche(a: Pick<Activity, 'id' | 'day' | 'note'>): Noche | null {
  if (a.id !== idNoche(a.day) || !a.note?.startsWith(SUENO_PREFIX)) return null
  const n: Noche = { day: a.day }
  for (const x of a.note.slice(SUENO_PREFIX.length).trim().split(/\s+/)) {
    const k = x[0], v = x.slice(1)
    if (k === 'd') n.durmio = v === '1'
    else if (k === 'l') n.desperto = v === '1'
    else if (k === 'a' && HORA.test(v)) n.inicio = v
    else if (k === 'b' && HORA.test(v)) n.fin = v
    else if (k === 't') n.minutos = numero(v, 1, 1200)
    else if (k === 'p') n.puntos = numero(v, 1, 100)
    else if (k === 'n') n.necesita = numero(v, 60, 900)
    else if (k === 'g') n.garmin = true
    else if (k === 'c') n.corregida = true
    else if (k === 'x') { const d = leeDetalle(v); if (d) n.detalle = d }
    else if (k === 'f') {
      const f = v.split(',').map(y => numero(y, 0, 1200))
      if (f.length === 4 && f.every(y => y !== undefined)) n.fases = { profundo: f[0]!, ligero: f[1]!, rem: f[2]!, despierto: f[3]! }
    }
  }
  return n
}

export function noches(data: AppData): Map<string, Noche> {
  const out = new Map<string, Noche>()
  for (const a of data.activities) { const n = a.id.startsWith('sueno:') ? leeNoche(a) : null; if (n) out.set(n.day, n) }
  return out
}
export const nocheDe = (data: AppData, day: string): Noche | null => noches(data).get(day) ?? null
export const contestada = (n: Noche | null | undefined) => !!n && n.durmio !== undefined && n.desperto !== undefined

const vivo = (h: HabitDef) => !h.archived
export const habitoDormir = (h: HabitDef) => /a mi hora|dormir/i.test(h.label) && !/pantalla|despert|levant/i.test(h.label)
export const habitoDespertar = (h: HabitDef) => /despert|levant/i.test(h.label) && !/tel[eé]fono|celular|pantalla/i.test(h.label)
export const habitosSueno = (data: AppData) => data.settings.habits.filter(h => vivo(h) && (habitoDormir(h) || habitoDespertar(h)))

export function suenoActivo(data: AppData): boolean {
  const aj = data.activities.find(a => a.id === AJUSTE_ID)
  if (aj) return !/apagado/.test(aj.note ?? '')
  return noches(data).size > 0 || habitosSueno(data).length > 0
}
export function ponSueno(data: AppData, on: boolean, day: string): AppData {
  const fila: Activity = { id: AJUSTE_ID, day: data.activities.find(a => a.id === AJUSTE_ID)?.day ?? day, kind: 'other', note: `Ajuste de sueño: ${on ? 'prendido' : 'apagado'}` }
  return { ...data, activities: [...data.activities.filter(a => a.id !== AJUSTE_ID), fila] }
}

export function guardaNoche(data: AppData, n: Noche): AppData {
  const fila: Activity = { id: idNoche(n.day), day: n.day, kind: 'other', note: escribeNoche(n) }
  const marca = new Map<string, boolean>()
  for (const h of data.settings.habits.filter(vivo)) {
    if (habitoDormir(h) && n.durmio !== undefined) marca.set(h.id, n.durmio)
    else if (habitoDespertar(h) && n.desperto !== undefined) marca.set(h.id, n.desperto)
  }
  const antes = data.habits[n.day] ?? []
  const dia = [...antes.filter(x => marca.get(x) !== false), ...[...marca].filter(([id, si]) => si && !antes.includes(id)).map(([id]) => id)]
  const igual = dia.length === antes.length && dia.every((x, i) => x === antes[i])
  return { ...data, activities: [...data.activities.filter(a => a.id !== fila.id), fila], habits: igual ? data.habits : { ...data.habits, [n.day]: dia } }
}

export function respuesta(day: string, m: Metas, inicio: string, fin: string, durmio = aTiempo(inicio, m.cama), desperto = aTiempo(fin, m.despertar)): Noche {
  const minutos = duracion(inicio, fin)
  return { day, durmio, desperto, inicio, fin, ...(minutos > 0 && minutos <= 1200 ? { minutos } : {}) }
}

export function corrige(n: Noche, durmio: boolean, desperto: boolean): Noche {
  return { ...n, durmio, desperto, ...(n.garmin ? { corregida: true } : {}) }
}

export const esSueno = (r: RegReloj) => r.tipo === 'deporte' && /^sueno(~|$)/.test(r.nota)

export function nocheReloj(r: RegReloj): Noche | null {
  if (!esSueno(r) || !/^\d{4}-\d{2}-\d{2}$/.test(r.dia)) return null
  const minutos = Math.round(r.cantidad / 60)
  const [p, inicio, fin, prof, lig, rem, desp, nec] = r.extra.split('~')
  if (!(minutos >= 30 && minutos <= 1200) || !HORA.test(inicio ?? '') || !HORA.test(fin ?? '')) return null
  const f = [prof, lig, rem, desp].map(x => numero(x ?? '', 0, 1200))
  const puntos = numero(p, 1, 100), necesita = numero(nec ?? '', 60, 900)
  const detalle = leeDetalle(r.nota.slice(6))
  return { day: r.dia, inicio, fin, minutos, garmin: true, ...(detalle ? { detalle } : {}), ...(puntos ? { puntos } : {}), ...(necesita ? { necesita } : {}), ...(f.every(x => x !== undefined) && f.some(x => x! > 0) ? { fases: { profundo: f[0]!, ligero: f[1]!, rem: f[2]!, despierto: f[3]! } } : {}) }
}

export function ponGarmin(data: AppData, g: Noche): AppData {
  const ya = nocheDe(data, g.day), m = metasSueno(data)
  const nueva: Noche = { ...g, garmin: true, ...(ya?.corregida
    ? { durmio: ya.durmio, desperto: ya.desperto, corregida: true }
    : { durmio: aTiempo(g.inicio!, m.cama), desperto: aTiempo(g.fin!, m.despertar) }) }
  if (ya?.garmin && ya.inicio === g.inicio && ya.fin === g.fin) { nueva.durmio = ya.durmio; nueva.desperto = ya.desperto }
  return ya && escribeNoche(ya) === escribeNoche(nueva) ? data : guardaNoche(data, nueva)
}

export type Calidad = { id: 'excelente' | 'buena' | 'regular' | 'mala'; nombre: string }
export const calidad = (p: number): Calidad => p >= 90 ? { id: 'excelente', nombre: 'Excelente' } : p >= 80 ? { id: 'buena', nombre: 'Buena' } : p >= 60 ? { id: 'regular', nombre: 'Regular' } : { id: 'mala', nombre: 'Mala' }
export const IDEAL = { profundo: [16, 33], ligero: [30, 64], rem: [21, 31] } as const
export const ESTADO_HRV = ['Sin dato', 'Muy baja', 'Baja', 'Fuera de lo normal', 'Normal para ti']
export function porcentaje(f: Fases, k: keyof Fases): number {
  const t = f.profundo + f.ligero + f.rem + (k === 'despierto' ? f.despierto : 0)
  return t ? Math.round(f[k] / t * 100) : 0
}

export function fraseNoche(n: Noche, metas: Metas): string {
  const meta = n.necesita ?? metas.horas * 60, m = n.minutos ?? 0
  const largo = m >= meta - 15 ? 'Dormiste lo que necesitabas' : m >= meta - 60 ? 'Te faltó poco' : 'Fue una noche corta'
  if (!n.fases) return `${largo}.`
  const p = porcentaje(n.fases, 'profundo'), r = porcentaje(n.fases, 'rem')
  const cola = p >= IDEAL.profundo[0] && r >= IDEAL.rem[0] ? 'con buen descanso para el cuerpo y la mente' : p < IDEAL.profundo[0] ? 'con poco sueño profundo' : 'con poco sueño REM'
  return `${largo}, ${cola}.`
}

export type Resumen = { dias: { day: string; n: Noche | null }[]; con: Noche[]; promedio: number | null; puntos: number | null; bien: number; medidas: number; varia: number | null }

export const media = (v: number[]) => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null

export function resumenSueno(data: AppData, today: string, dias: number): Resumen {
  const todas = noches(data)
  const lista = Array.from({ length: dias }, (_, i) => { const day = shiftDay(today, i - dias + 1); return { day, n: todas.get(day) ?? null } })
  const con = lista.flatMap(x => x.n ? [x.n] : [])
  const m = metasSueno(data)
  const camas = con.flatMap(n => n.inicio ? [desfase(n.inicio, m.cama)] : [])
  const centro = media(camas)
  return {
    dias: lista, con,
    promedio: media(con.flatMap(n => n.minutos ? [n.minutos] : [])),
    puntos: media(con.flatMap(n => n.puntos ? [n.puntos] : [])),
    bien: con.filter(n => n.durmio && n.desperto).length,
    medidas: con.filter(contestada).length,
    varia: camas.length >= 3 && centro !== null ? Math.round(media(camas.map(x => Math.abs(x - centro)))!) : null,
  }
}

export function seguidas(data: AppData, today: string, cumple: (n: Noche) => boolean): number {
  const todas = noches(data)
  let d = todas.has(today) ? today : shiftDay(today, -1), k = 0
  for (let n = todas.get(d); n && contestada(n) && cumple(n); n = todas.get(d)) { k++; d = shiftDay(d, -1) }
  return k
}

export type Consejo = { titulo: string; texto: string; corta?: boolean }

export function consejoSueno(data: AppData, today: string): Consejo | null {
  const m = metasSueno(data), hoy = nocheDe(data, today), r = resumenSueno(data, today, 7)
  if (!r.con.length) return null
  const meta = m.horas * 60
  if (hoy?.minutos && (hoy.minutos <= Math.max(300, meta - 150) || (hoy.puntos !== undefined && hoy.puntos < 60)))
    return { titulo: `Dormiste ${textoMinutos(hoy.minutos)}`, texto: `Hoy conviene la rutina corta y acostarte a las ${m.cama}.`, corta: true }
  const tarde = seguidas(data, today, n => n.durmio === false)
  if (tarde >= 2) {
    const prom = media(r.con.slice(-tarde).flatMap(n => n.inicio ? [desfase(n.inicio, m.cama)] : []))
    const paso = prom !== null && prom > 60 ? hhmm(Math.round((minutesOf(m.cama) + prom - 30) / 5) * 5) : m.cama
    return { titulo: `Llevas ${tarde} noches tarde`, texto: paso === m.cama ? `Hoy acuéstate a las ${paso}.` : `Hoy acuéstate a las ${paso}, media hora antes que tu promedio. Así llegas poco a poco a las ${m.cama}.` }
  }
  if (r.varia !== null && r.varia > 45) return { titulo: 'Tu horario cambia mucho', texto: `Te acuestas con ${textoMinutos(r.varia)} de diferencia. Escoge una hora y repítela, también en fin de semana.` }
  if (r.promedio !== null && r.con.length >= 3 && r.promedio < meta - 45) return { titulo: `Te faltan ${textoMinutos(meta - r.promedio)} por noche`, texto: `Tu meta son ${m.horas} h. Acuéstate 15 minutos antes esta semana.` }
  const bien = seguidas(data, today, n => !!n.durmio && !!n.desperto)
  if (bien >= 2) return { titulo: `${bien} noches seguidas a tu hora`, texto: `Vas muy bien. Hoy toca a las ${m.cama}.` }
  return { titulo: `Hoy, a dormir a las ${m.cama}`, texto: `Así completas tus ${m.horas} h antes de las ${m.despertar}.` }
}

export type Extra = { id: string; titulo: string; texto: string }

export function masConsejos(data: AppData, today: string): Extra[] {
  const m = metasSueno(data), mes = resumenSueno(data, today, 30).con, semana = resumenSueno(data, today, 7).con, hoy = nocheDe(data, today)
  const out: Extra[] = [], prom = (l: Noche[], f: (n: Noche) => number | undefined) => media(l.flatMap(n => { const v = f(n); return v === undefined ? [] : [v] }))
  const antes = mes.filter(n => n.day !== today)

  const v = hoy?.detalle?.hrv
  if (v && v[3] > 0 && v[0] < v[3]) out.push({ id: 'hrv', titulo: 'Hoy entrena más ligero', texto: `Tu variabilidad del pulso fue ${v[0]} y lo normal para ti es de ${v[3]} a ${v[4]}. Tu cuerpo sigue recuperándose.` })

  const p = hoy?.detalle?.pulso?.[0], pm = prom(antes, n => n.detalle?.pulso?.[0])
  if (p !== undefined && pm !== null && antes.length >= 7 && p >= pm + 5) out.push({ id: 'pulso', titulo: 'Tu pulso durmiendo subió', texto: `Anoche ${p}, tu promedio es ${Math.round(pm)}. Suele pasar por cenar tarde, desvelarte o entrenar muy noche.` })

  const bien = mes.filter(n => n.durmio && n.minutos), tarde = mes.filter(n => n.durmio === false && n.minutos)
  if (bien.length >= 4 && tarde.length >= 4) {
    const a = prom(bien, n => n.puntos), b = prom(tarde, n => n.puntos), x = prom(bien, n => n.minutos)!, y = prom(tarde, n => n.minutos)!
    if (a !== null && b !== null && a - b >= 4) out.push({ id: 'hora', titulo: `A tu hora duermes ${Math.round(a) - Math.round(b)} puntos mejor`, texto: `Cuando te acuestas a tiempo promedias ${Math.round(a)}. Cuando te pasas, ${Math.round(b)}.` })
    else if (x - y >= 20) out.push({ id: 'hora', titulo: `A tu hora duermes ${textoMinutos(x - y)} más`, texto: `Cuando te acuestas a tiempo duermes ${textoMinutos(x)}. Cuando te pasas, ${textoMinutos(y)}.` })
  }

  const finde = (n: Noche) => [0, 6].includes(new Date(`${n.day}T12:00:00`).getDay()), hora = (n: Noche) => n.inicio ? desfase(n.inicio, m.cama) : undefined
  const f = prom(mes.filter(finde), hora), l = prom(mes.filter(n => !finde(n)), hora)
  if (f !== null && l !== null && mes.filter(finde).length >= 3 && f - l >= 45) out.push({ id: 'finde', titulo: 'El fin de semana te desacomoda', texto: `Viernes y sábado te duermes ${textoMinutos(f - l)} más tarde. Que no pase de media hora y el lunes cuesta menos.` })

  const con = semana.filter(n => n.fases)
  if (con.length >= 4) {
    const rem = prom(con, n => porcentaje(n.fases!, 'rem'))!, pro = prom(con, n => porcentaje(n.fases!, 'profundo'))!
    if (rem < IDEAL.rem[0]) out.push({ id: 'rem', titulo: 'Te falta sueño REM', texto: `Llevas ${Math.round(rem)}% y lo ideal empieza en ${IDEAL.rem[0]}%. Sale sobre todo al final de la noche: dormir media hora más es lo que más ayuda.` })
    if (pro < IDEAL.profundo[0]) out.push({ id: 'profundo', titulo: 'Te falta sueño profundo', texto: `Llevas ${Math.round(pro)}% y lo ideal empieza en ${IDEAL.profundo[0]}%. Ayuda un cuarto fresco y oscuro, y no entrenar fuerte justo antes de dormir.` })
  }
  const w = prom(semana, n => n.detalle?.veces)
  if (w !== null && semana.length >= 4 && w >= 3) out.push({ id: 'veces', titulo: `Despiertas unas ${Math.round(w)} veces por noche`, texto: 'Prueba tomar menos agua en la última hora y dejar el teléfono fuera de la cama.' })
  return out.slice(0, 3)
}
