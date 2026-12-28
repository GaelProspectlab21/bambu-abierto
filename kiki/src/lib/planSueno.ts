import type { AppData } from './model'
import { shiftDay } from './jardin'
import { hhmm, minutesOf } from './reminders'
import { desfase, IDEAL, media, metasSueno, nocheDe, noches, porcentaje, resumenSueno, seguidas, textoMinutos, TOLERANCIA, type Noche } from './sueno'

export const PASO = 15
export const ADELANTO = 30
const MIN_GARMIN = 390, MAX_GARMIN = 570
const a5 = (m: number) => Math.round(m / 5) * 5
const promedio = (l: Noche[], f: (n: Noche) => number | undefined) => media(l.flatMap(n => { const v = f(n); return v === undefined ? [] : [v] }))

export type Parte = 'duracion' | 'profundo' | 'ligero' | 'rem' | 'estres' | 'inquietud'
const ORDEN: Parte[] = ['duracion', 'profundo', 'ligero', 'rem', 'estres', 'inquietud']

export function nivelSemana(data: AppData, today: string): Partial<Record<Parte, number>> {
  const con = resumenSueno(data, today, 7).con
  return Object.fromEntries(ORDEN.flatMap((id, i) => { const v = promedio(con, n => n.detalle?.partes?.[i] || undefined); return v === null ? [] : [[id, v]] }))
}
export function parteFloja(data: AppData, today: string): Parte | null {
  const n = Object.entries(nivelSemana(data, today)) as [Parte, number][]
  const peor = n.sort((a, b) => a[1] - b[1])[0]
  return peor && peor[1] < 3 ? peor[0] : null
}

export type PasoNoche = { id: 'cafe' | 'entreno' | 'cena' | 'pantallas' | 'agua' | 'luz'; hora: string | null; texto: string }
export type Plan = {
  cama: string
  destino: string
  despertar: string
  pide: number | null
  extra: number
  antes: number
  noches: number
  escalera: string[]
  pasos: PasoNoche[]
  promedio: number | null
  cambio: number | null
  subirMeta: { horas: number; suele: number } | null
}

export function planSueno(data: AppData, today: string): Plan {
  const m = metasSueno(data), meta = m.horas * 60, todas = noches(data), hoy = nocheDe(data, today)
  const pide = hoy?.detalle?.manana, necesita = pide ? Math.min(MAX_GARMIN, Math.max(MIN_GARMIN, pide)) : meta
  const extra = necesita - meta >= PASO ? Math.min(ADELANTO, a5(necesita - meta)) : 0, hora = (x: number) => hhmm(minutesOf(m.cama) + x)
  const camas = [0, 1, 2].flatMap(i => { const n = todas.get(shiftDay(today, -i)); return n?.inicio ? [desfase(n.inicio, m.cama)] : [] })
  const vas = camas.length ? Math.min(camas[0], media(camas)!) : 0, poco = vas <= TOLERANCIA
  const escalera: number[] = []
  if (!poco) for (let x = a5(vas - PASO); x > 0; x -= PASO) escalera.push(x)
  escalera.push(poco ? -extra : 0)
  const cama = escalera[0]
  const semana = resumenSueno(data, today, 7), previa = resumenSueno(data, shiftDay(today, -7), 7), floja = parteFloja(data, today)
  const despierta = semana.con.flatMap(n => n.fin ? [desfase(n.fin, m.despertar)] : []), centro = media(despierta)
  const brinca = despierta.length >= 3 && media(despierta.map(x => Math.abs(x - centro!)))! > 30
  const tarde = semana.con.filter(n => n.durmio === false).length >= 2, veces = promedio(semana.con, n => n.detalle?.veces) ?? 0
  const peso: Record<PasoNoche['id'], number> = {
    luz: brinca ? 5 : 0,
    cafe: tarde ? 3 : 1,
    entreno: floja === 'estres' ? 6 : floja === 'profundo' ? 4 : 0,
    cena: floja === 'estres' || floja === 'profundo' ? 5 : 2,
    pantallas: tarde ? 6 : 4,
    agua: floja === 'inquietud' || veces >= 3 ? 5 : 0,
  }
  const todos: PasoNoche[] = [
    { id: 'luz', hora: m.despertar, texto: 'Levántate y abre las cortinas' },
    { id: 'cafe', hora: null, texto: 'Café, té y refresco solo en la mañana' },
    { id: 'entreno', hora: null, texto: 'Entrena fuerte más temprano' },
    { id: 'cena', hora: hora(cama - 120), texto: 'Última cena pesada' },
    { id: 'agua', hora: hora(cama - 60), texto: 'Ya no tomes mucha agua' },
    { id: 'pantallas', hora: hora(cama - 30), texto: 'Luces bajas y sin pantallas' },
  ]
  const elegidos = new Set([...todos].sort((a, b) => peso[b.id] - peso[a.id]).slice(0, 3).map(p => p.id))
  const pedidas = resumenSueno(data, today, 14).con.flatMap(n => n.necesita ? [n.necesita] : []).sort((a, b) => a - b)
  const suele = pedidas.length >= 5 ? pedidas[pedidas.length >> 1] : 0, nueva = Math.min(9.5, Math.round(suele / 30) / 2)
  return {
    cama: hora(cama), destino: m.cama, despertar: m.despertar, pide: pide ? necesita : null, extra: poco ? extra : 0,
    antes: poco ? 0 : Math.round(vas - cama), noches: escalera.length, escalera: escalera.map(hora),
    pasos: todos.filter(p => elegidos.has(p.id)),
    promedio: semana.promedio,
    cambio: semana.promedio !== null && semana.con.length >= 3 && previa.promedio !== null && previa.con.length >= 3 ? Math.round(semana.promedio - previa.promedio) : null,
    subirMeta: nueva > m.horas ? { horas: nueva, suele } : null,
  }
}

export type Consejo = { titulo: string; texto: string; corta?: boolean }

export function consejoSueno(data: AppData, today: string): Consejo | null {
  const m = metasSueno(data), hoy = nocheDe(data, today), r = resumenSueno(data, today, 7)
  if (!r.con.length) return null
  const meta = m.horas * 60, { cama } = planSueno(data, today)
  if (hoy?.minutos && (hoy.minutos <= Math.max(300, meta - 150) || (hoy.puntos !== undefined && hoy.puntos < 60)))
    return { titulo: 'Hoy, rutina corta', texto: `Dormiste ${textoMinutos(hoy.minutos)} y tu cuerpo lo siente.`, corta: true }
  const tarde = seguidas(data, today, n => n.durmio === false)
  if (tarde >= 2) return { titulo: `${tarde} noches tarde`, texto: `Hoy, a dormir ${cama}.` }
  if (r.varia !== null && r.varia > 45) return { titulo: 'Escoge una sola hora', texto: `La tuya cambia ${textoMinutos(r.varia)} cada noche.` }
  if (r.promedio !== null && r.con.length >= 3 && r.promedio < meta - 45) return { titulo: `Te faltan ${textoMinutos(meta - r.promedio)} por noche`, texto: `Hoy, a dormir ${cama}.` }
  const bien = seguidas(data, today, n => !!n.durmio && !!n.desperto)
  if (bien >= 2) return { titulo: `${bien} noches a tu hora`, texto: `Hoy otra vez, ${cama}.` }
  return { titulo: `Hoy, a dormir ${cama}`, texto: `Así completas tus ${m.horas} h.` }
}

export type Extra = { id: string; titulo: string; texto: string }

export function masConsejos(data: AppData, today: string): Extra[] {
  const m = metasSueno(data), mes = resumenSueno(data, today, 30).con, semana = resumenSueno(data, today, 7).con, hoy = nocheDe(data, today)
  const out: Extra[] = [], antes = mes.filter(n => n.day !== today)

  const v = hoy?.detalle?.hrv
  if (v && v[3] > 0 && v[0] < v[3]) out.push({ id: 'hrv', titulo: 'Entrena ligero hoy', texto: 'Tu cuerpo sigue cansado.' })

  const p = hoy?.detalle?.pulso?.[0], pm = promedio(antes, n => n.detalle?.pulso?.[0])
  if (p !== undefined && pm !== null && antes.length >= 7 && p >= pm + 5) out.push({ id: 'pulso', titulo: 'Cena más temprano', texto: `Tu pulso subió a ${p}. Lo tuyo es ${Math.round(pm)}.` })

  const bien = mes.filter(n => n.durmio && n.minutos), tarde = mes.filter(n => n.durmio === false && n.minutos)
  if (bien.length >= 4 && tarde.length >= 4) {
    const a = promedio(bien, n => n.puntos), b = promedio(tarde, n => n.puntos), x = promedio(bien, n => n.minutos)!, y = promedio(tarde, n => n.minutos)!
    if (a !== null && b !== null && a - b >= 4) out.push({ id: 'hora', titulo: `A tu hora, ${Math.round(a) - Math.round(b)} puntos más`, texto: `A tiempo sacas ${Math.round(a)}; tarde, ${Math.round(b)}.` })
    else if (x - y >= 20) out.push({ id: 'hora', titulo: `A tu hora, ${textoMinutos(x - y)} más`, texto: `A tiempo, ${textoMinutos(x)}; tarde, ${textoMinutos(y)}.` })
  }

  const finde = (n: Noche) => [0, 6].includes(new Date(`${n.day}T12:00:00`).getDay()), hora = (n: Noche) => n.inicio ? desfase(n.inicio, m.cama) : undefined
  const f = promedio(mes.filter(finde), hora), l = promedio(mes.filter(n => !finde(n)), hora)
  if (f !== null && l !== null && mes.filter(finde).length >= 3 && f - l >= 45) out.push({ id: 'finde', titulo: 'Cuida viernes y sábado', texto: `Te duermes ${textoMinutos(f - l)} más tarde.` })

  const con = semana.filter(n => n.fases)
  if (con.length >= 4) {
    const rem = promedio(con, n => porcentaje(n.fases!, 'rem'))!, pro = promedio(con, n => porcentaje(n.fases!, 'profundo'))!
    if (rem < IDEAL.rem[0]) out.push({ id: 'rem', titulo: 'Duerme media hora más', texto: `Tu REM va en ${Math.round(rem)}% y crece al final.` })
    if (pro < IDEAL.profundo[0]) out.push({ id: 'profundo', titulo: 'Entrena fuerte más temprano', texto: `Tu sueño profundo va en ${Math.round(pro)}%.` })
  }
  const w = promedio(semana, n => n.detalle?.veces)
  if (w !== null && semana.length >= 4 && w >= 3) out.push({ id: 'veces', titulo: 'Menos agua en la noche', texto: `Despiertas unas ${Math.round(w)} veces.` })
  return out.slice(0, 2)
}

export type Esencial = { id: Parte; nombre: string; que: string; mejora: string; nivel: number; tuyo: string | null }

export const FUENTES = [
  { nombre: 'Cómo se calcula', url: 'https://www.garmin.com/en-US/garmin-technology/health-science/sleep-tracking/' },
  { nombre: 'Cómo dormir mejor', url: 'https://www.garmin.com/en-US/blog/fitness/start-sleeping-better-today-not-tonight/' },
]

export function esencialesSueno(data: AppData, today: string): { noche: Noche; lista: Esencial[] } | null {
  const noche = [...noches(data).values()].filter(n => n.garmin && n.puntos && n.day <= today).sort((a, b) => b.day.localeCompare(a.day))[0]
  if (!noche) return null
  const d = noche.detalle, f = noche.fases, fase = (k: 'profundo' | 'ligero' | 'rem') => f ? `${textoMinutos(f[k])}, ${porcentaje(f, k)}%` : null
  const fila = (id: Parte, nombre: string, tuyo: string | null, que: string, mejora: string): Esencial => ({ id, nombre, tuyo, que, mejora, nivel: d?.partes?.[ORDEN.indexOf(id)] ?? 0 })
  return { noche, lista: [
    fila('duracion', 'Duración', noche.minutos ? textoMinutos(noche.minutos) : null, 'Se compara con lo recomendado para tu edad. En adultos, de 7 a 9 h.', 'Acuéstate un poco antes cada noche.'),
    fila('estres', 'Estrés dormido', d?.estres !== undefined ? `${d.estres} de 100` : null, 'Tus latidos dicen si tu cuerpo descansó. Entre más bajo, mejor.', 'No entrenes fuerte ni tomes alcohol antes de dormir.'),
    fila('profundo', 'Sueño profundo', fase('profundo'), 'Repara tus músculos y te da energía.', 'Si cenas pesado, que sea 2 horas antes de dormir.'),
    fila('rem', 'Sueño REM', fase('rem'), 'Es cuando sueñas. Ayuda a tu memoria y crece al final de la noche.', 'No recortes la noche.'),
    fila('ligero', 'Sueño ligero', fase('ligero'), 'Prepara a tu cuerpo para el sueño profundo.', 'Acuéstate y levántate a la misma hora.'),
    fila('inquietud', 'Despertares', d?.veces !== undefined ? d.veces === 0 ? 'Sin despertar' : `Despertaste ${d.veces} ${d.veces === 1 ? 'vez' : 'veces'}` : null, 'Cuenta cuánto te mueves y los ratos despierto.', 'Baja las luces y deja las pantallas antes de dormir.'),
  ] }
}
