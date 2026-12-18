/**
 * Avisos de la versión de Ricardo. Quien los prendió tiene su fila en `bambu_avisos` y recibe estos
 * en vez de los recordatorios de siempre; el fin del pase y el despertador le llegan igual a todos.
 *
 * Lógica pura, como reminders.ts: `now` es la hora de pared del usuario y `real` la hora real.
 * Nada suena de 10 de la noche a 7 de la mañana: lo que pasó de noche sale en la mañana.
 */
import { dateKey } from './model'
import { mondayOf } from './libre'
import { shiftDay } from './jardin'
import { estadoReto, lugarDe, lugares, aVencer, valorTexto, VENCE, type Reto } from './retos'
import { plural } from './text'

export type FilaAvisos = { user_id: string; hora: string; ultimo: string; hecho: boolean; racha: number; fijos: string[]; cobros: string[]; pagos: string[]; liga: { semana?: string; detras?: string[] } }
export type AvisoKiki = { kind: string; key: string; title: string; body: string; url: string }
export type PerfilLiga = { uid: string; xp: number; semanaDe: string }

const APP = '/kiki/'
const GRACIA = 45
export const VENTANA_KIKI_MS = VENCE
const dias = (n: number) => plural(n, 'día', 'días')

export const callado = (now: number): boolean => { const h = new Date(now).getHours(); return h >= 22 || h < 7 }

function delDia(f: FilaAvisos, now: number): AvisoKiki[] {
  const d = new Date(now), hoy = dateKey(d), minuto = d.getHours() * 60 + d.getMinutes()
  const activo = f.ultimo === hoy
  const racha = activo || f.ultimo === shiftDay(hoy, -1) ? f.racha : 0
  const out: AvisoKiki[] = []
  if (d.getHours() >= 9) {
    const url = `${APP}?ir=finanzas`
    if (f.fijos.includes(hoy)) out.push({ kind: 'fijo', key: `fijo:${hoy}`, url, title: '💸 Hoy toca un gasto fijo', body: 'Ya quedó anotado en Finanzas. Entra y confirma si lo pagaste.' })
    if (f.cobros.includes(hoy)) out.push({ kind: 'cobro', key: `cobro:${hoy}`, url, title: '💰 Hoy toca cobrar', body: 'Tienes algo por recibir hoy. Cuando te llegue, anótalo en Finanzas.' })
    if (f.pagos.includes(hoy)) out.push({ kind: 'pago', key: `pago:${hoy}`, url, title: '📌 Hoy toca pagar una deuda', body: 'Quedaste de pagar hoy. Cuando lo hagas, anótalo en Finanzas.' })
  }
  const [h, m] = f.hora.split(':').map(Number), meta = h * 60 + m
  if (minuto >= meta && minuto < meta + GRACIA && !(activo && f.hecho)) {
    const giro = [...hoy].reduce((s, c) => s + c.charCodeAt(0), 0)
    const [title, body] = activo ? ['¡Vas bien! ⚡', 'Te falta poco para tu meta de hoy. Remátala.']
      : racha > 0 ? [['Brote te está esperando 🌱', `Tu racha de ${dias(racha)} no se va a cuidar sola.`], ['¿Hoy no? 🔥', `Llevas ${dias(racha)} seguidos. Cinco minutos y sigue viva.`], ['Tu bambú tiene sed 💧', `${dias(racha)} de racha y hoy todavía no entrenas.`]][giro % 3]
        : [['Brote te está esperando 🌱', 'Cinco minutos. Eso es todo lo que te pido hoy.'], ['¿Una serie rápida? 💪', 'Abre la cámara, haz una serie y ya cuenta para hoy.']][giro % 2]
    out.push({ kind: 'recordatorio', key: `rec:${hoy}`, url: APP, title, body })
  }
  if (racha > 0 && !activo && d.getHours() === 21 && d.getMinutes() < GRACIA) out.push({ kind: 'racha', key: `racha:${hoy}`, url: APP, title: `🔥 Tu racha de ${dias(racha)} está en peligro`, body: 'Se acaba a la medianoche. Brote ya se está poniendo nervioso.' })
  return out
}

function deRetos(lista: Reto[], uid: string, nombre: (id: string) => string, real: number): AvisoKiki[] {
  const out: AvisoKiki[] = [], url = `${APP}?ir=retos`
  for (const r of lista) {
    if (!r.participantes.includes(uid) || r.participantes.length < 2) continue
    const que = r.tipo === 'aguante' ? `Aguantar más en ${r.ejercicio.toLowerCase()}` : r.tipo === 'cindy' ? 'Cindy, 20 minutos' : `${r.ejercicio} en 60 segundos`
    if (estadoReto(r, uid, real) === 'te-toca') {
      const top = aVencer(r), grupo = r.participantes.length > 2 ? ` con ${r.participantes.length - 1} personas` : ''
      // Misma llave que avisosReto: si ya salió por el otro camino, no se repite.
      out.push({ kind: 'reto', key: `reto:${r.id}`, url, title: `⚔️ ${nombre(r.de)} te retó${grupo}`, body: `${que}.${top && top.valor > 0 ? ` A vencer: ${valorTexto(r, top.valor)}.` : ''} ${r.tipo === 'aguante' ? '¿Aguantas más?' : '¿Te vas a dejar?'}` })
      continue
    }
    if (!r.participantes.every(p => p in r.marcas) || real - r.movido >= 24 * 3600000) continue
    const mio = lugarDe(r, uid), primero = lugares(r)[0]
    if (!mio) continue
    const mia = valorTexto(r, r.marcas[uid])
    out.push({
      kind: 'reto', key: `retofin:${r.id}`, url,
      title: mio.lugar > 1 ? `Quedaste ${mio.lugar}.º de ${mio.de}` : mio.empate ? '🤝 Empate en primer lugar' : '🏆 ¡Felicidades, ganaste el reto!',
      body: mio.lugar > 1 ? `${r.ejercicio}: ganó ${nombre(primero.uid)} con ${valorTexto(r, primero.valor)}. Tú: ${mia}. ¿Revancha?`
        : mio.empate ? `${r.ejercicio}: ${mia}. Pide el desempate.` : `${r.ejercicio}: hiciste ${mia} y nadie te alcanzó.`,
    })
  }
  return out
}

/** Te pasaron en la liga: solo cuando alguien que iba detrás de ti esta semana ya va adelante. */
function deLiga(f: FilaAvisos, yo: PerfilLiga | undefined, amigos: PerfilLiga[], nombre: (id: string) => string, hoy: string): { notas: AvisoKiki[]; liga: FilaAvisos['liga'] } {
  const semana = mondayOf(hoy)
  if (!yo || yo.semanaDe !== semana) return { notas: [], liga: f.liga }
  const xp = (p: PerfilLiga) => p.semanaDe === semana ? p.xp : 0
  const antes = f.liga.semana === semana ? f.liga.detras ?? [] : []
  const detras = amigos.filter(a => xp(a) <= yo.xp).map(a => a.uid).sort()
  const notas = amigos.filter(a => antes.includes(a.uid) && xp(a) > yo.xp).map(a => ({
    kind: 'liga', key: `liga:${a.uid}:${hoy}`, url: `${APP}?ir=amigos`, title: `📉 ${nombre(a.uid)} te pasó en la liga`, body: `Tiene ${xp(a)} XP esta semana y tú ${yo.xp}. ¿Lo vas a permitir?`,
  }))
  return { notas, liga: { semana, detras } }
}

export type Alrededor = { retos: Reto[]; solicitudes: { de: string; creado: number }[]; yo?: PerfilLiga; amigos: PerfilLiga[]; nombre: (id: string) => string }
/** Todo lo que toca mandarle ahora a quien tiene prendidos los avisos de Ricardo, y cómo queda su liga. */
export function avisosKiki(f: FilaAvisos, a: Alrededor, now: number, real: number): { notas: AvisoKiki[]; liga: FilaAvisos['liga'] } {
  if (callado(now)) return { notas: [], liga: f.liga }
  const amistad = a.solicitudes.filter(s => real - s.creado < VENTANA_KIKI_MS).map(s => ({ kind: 'amigos', key: `amistad:${s.de}:${s.creado}`, url: `${APP}?ir=amigos`, title: `👋 ${a.nombre(s.de)} quiere ser tu amigo`, body: 'Acéptalo en Amigos para competir juntos.' }))
  const liga = deLiga(f, a.yo, a.amigos, a.nombre, dateKey(new Date(now)))
  return { notas: [...delDia(f, now), ...deRetos(a.retos, f.user_id, a.nombre, real), ...amistad, ...liga.notas], liga: liga.liga }
}

/** La fila tal como llega de la base, con lo raro corregido. */
export function filaAvisos(v: Record<string, unknown>): FilaAvisos {
  const fechas = (x: unknown) => Array.isArray(x) ? x.filter((d): d is string => typeof d === 'string') : []
  const liga = v.liga && typeof v.liga === 'object' ? v.liga as FilaAvisos['liga'] : {}
  return {
    user_id: String(v.user_id), hora: typeof v.hora === 'string' && /^\d{2}:\d{2}$/.test(v.hora) ? v.hora : '19:00', ultimo: typeof v.ultimo === 'string' ? v.ultimo : '',
    hecho: v.hecho === true, racha: Number(v.racha) || 0, fijos: fechas(v.fijos), cobros: fechas(v.cobros), pagos: fechas(v.pagos), liga: { semana: typeof liga.semana === 'string' ? liga.semana : undefined, detras: fechas(liga.detras) },
  }
}
