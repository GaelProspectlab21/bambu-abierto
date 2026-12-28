import type { AppData } from './model'
import { shiftDay } from './jardin'
import { hhmm, minutesOf } from './reminders'
import { leePlan, PASO_HORARIO } from './adaptar'
import { desfase, IDEAL, media, metasSueno, nocheDe, noches, porcentaje, resumenSueno, seguidas, textoMinutos, TOLERANCIA, type Noche } from './sueno'

export const PASO = 15
export const ADELANTO = 30
const MAX_GARMIN = 570
const a5 = (m: number) => Math.round(m / 5) * 5
const promedio = (l: Noche[], f: (n: Noche) => number | undefined) => media(l.flatMap(n => { const v = f(n); return v === undefined ? [] : [v] }))

export type Parte = 'duracion' | 'profundo' | 'ligero' | 'rem' | 'estres' | 'inquietud'
const ORDEN: Parte[] = ['duracion', 'profundo', 'ligero', 'rem', 'estres', 'inquietud']

export function horaSugerida(data: AppData, today: string): string {
  if (leePlan(data)) return metasSueno(data).cama
  const m = metasSueno(data), meta = m.horas * 60, todas = noches(data), pide = nocheDe(data, today)?.detalle?.manana
  const extra = pide ? a5(Math.min(MAX_GARMIN, pide) - meta) : 0
  const camas = [0, 1, 2].flatMap(i => { const n = todas.get(shiftDay(today, -i)); return n?.inicio ? [desfase(n.inicio, m.cama)] : [] })
  const vas = camas.length ? Math.min(camas[0], media(camas)!) : 0
  return hhmm(minutesOf(m.cama) + (vas > TOLERANCIA ? Math.max(0, a5(vas - PASO_HORARIO)) : extra >= PASO ? -Math.min(ADELANTO, extra) : 0))
}

export type Consejo = { titulo: string; texto: string; corta?: boolean }

export function consejoSueno(data: AppData, today: string): Consejo | null {
  const m = metasSueno(data), hoy = nocheDe(data, today), r = resumenSueno(data, today, 7), sigue = leePlan(data) ? 'Repite la hora de hoy.' : 'Ve adelantando media hora.'
  if (!r.con.length) return null
  const meta = m.horas * 60
  if (hoy?.minutos && (hoy.minutos <= Math.max(300, meta - 150) || (hoy.puntos !== undefined && hoy.puntos < 60)))
    return { titulo: 'Hoy, rutina corta', texto: `Dormiste ${textoMinutos(hoy.minutos)} y tu cuerpo lo siente.`, corta: true }
  const tarde = seguidas(data, today, n => n.durmio === false)
  if (tarde >= 2) return { titulo: `${tarde} noches tarde`, texto: sigue }
  if (r.varia !== null && r.varia > 45) return { titulo: 'Escoge una sola hora', texto: `La tuya cambia ${textoMinutos(r.varia)} cada noche.` }
  if (r.promedio !== null && r.con.length >= 3 && r.promedio < meta - 45) return { titulo: `Te faltan ${textoMinutos(meta - r.promedio)} por noche`, texto: sigue }
  const bien = seguidas(data, today, n => !!n.durmio && !!n.desperto)
  if (bien >= 2) return { titulo: `${bien} noches a tu hora`, texto: 'Sigue así.' }
  return { titulo: `Tu meta son ${m.horas} h`, texto: 'Repite tu hora hoy.' }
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

export type Esencial = { id: Parte; nombre: string; que: string; mejora: string; nivel: number; dato: string | null; extra: string | null }

export const FUENTES = [
  { nombre: 'Cómo se calcula', url: 'https://www.garmin.com/en-US/garmin-technology/health-science/sleep-tracking/' },
  { nombre: 'Cómo dormir mejor', url: 'https://www.garmin.com/en-US/blog/fitness/start-sleeping-better-today-not-tonight/' },
]

export function esencialesSueno(data: AppData, today: string): { noche: Noche; lista: Esencial[]; floja: Esencial | null } | null {
  const noche = [...noches(data).values()].filter(n => n.garmin && n.puntos && n.day <= today).sort((a, b) => b.day.localeCompare(a.day))[0]
  if (!noche) return null
  const d = noche.detalle, f = noche.fases, fase = (k: 'profundo' | 'ligero' | 'rem') => f ? [textoMinutos(f[k]), `${porcentaje(f, k)}% de tu noche`] : []
  const fila = (id: Parte, nombre: string, [dato = null, extra = null]: (string | null)[], que: string, mejora: string): Esencial => ({ id, nombre, dato, extra, que, mejora, nivel: d?.partes?.[ORDEN.indexOf(id)] ?? 0 })
  const lista = [
    fila('duracion', 'Duración', noche.minutos ? [textoMinutos(noche.minutos), noche.necesita ? `Tu cuerpo pedía ${textoMinutos(noche.necesita)}` : null] : [], 'Se compara con lo recomendado para tu edad. En adultos, de 7 a 9 h.', 'Acuéstate un poco antes cada noche.'),
    fila('estres', 'Estrés', d?.estres !== undefined ? [String(d.estres), 'De 100, mientras duermes'] : [], 'Tus latidos dicen si tu cuerpo descansó. Entre más bajo, mejor.', 'No entrenes fuerte ni tomes alcohol antes de dormir.'),
    fila('profundo', 'Profundo', fase('profundo'), 'Repara tus músculos y te da energía.', 'Si cenas pesado, que sea 2 horas antes de dormir.'),
    fila('rem', 'REM', fase('rem'), 'Es cuando sueñas. Ayuda a tu memoria y crece al final de la noche.', 'No recortes la noche.'),
    fila('ligero', 'Ligero', fase('ligero'), 'Prepara a tu cuerpo para el sueño profundo.', 'Acuéstate y levántate a la misma hora.'),
    fila('inquietud', 'Despertares', d?.veces !== undefined ? [d.veces === 1 ? '1 vez' : `${d.veces} veces`, f ? `${textoMinutos(f.despierto)} despierto` : null] : [], 'Cuenta cuánto te mueves y los ratos despierto.', 'Baja las luces y deja las pantallas antes de dormir.'),
  ]
  const peor = lista.filter(x => x.nivel > 0).sort((a, b) => a.nivel - b.nivel)[0]
  return { noche, lista, floja: peor && peor.nivel < 3 ? peor : null }
}
