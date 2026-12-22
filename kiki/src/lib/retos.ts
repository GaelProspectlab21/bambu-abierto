import { mmss, wodDe, wodTexto } from './wod'

export type TipoReto = 'reps' | 'aguante' | 'cindy'
/** `marcado`: cuándo puso su marca cada quien (ms). Las filas de antes del 30-nov no lo traen. */
export type Reto = { id: string; de: string; participantes: string[]; tipo: TipoReto; ejercicio: string; marcas: Record<string, number>; marcado?: Record<string, number>; creado: number; movido: number; version: string }
export type EstadoReto = 'te-toca' | 'esperando' | 'terminado' | 'vencido'

export const VENCE = 48 * 3600 * 1000
export const GUARDA = 7 * 86400 * 1000
export const MAX_PERSONAS = 10
export const SEG_REPS = 60
export const TOPE_AGUANTE = 600
export const SE_ACABA = 3000

export const TIPOS: { tipo: TipoReto; nombre: string; texto: string; ejercicios: string[] }[] = [
  { tipo: 'reps', nombre: 'Más repeticiones', texto: '60 segundos con la cámara. Gana quien haga más.', ejercicios: ['Lagartijas', 'Sentadillas', 'Fondos', 'Dominadas', 'Burpees', 'Jumping jacks', 'Lagartijas diamante', 'Pike push ups', 'Chin ups', 'Dominadas australianas'] },
  { tipo: 'aguante', nombre: 'Aguantar más', texto: 'Sin límite. El tiempo corre con la postura correcta; si la pierdes 3 segundos, se acaba.', ejercicios: ['Plancha', 'Plancha con brazos estirados', 'Plancha lateral', 'Wall sit', 'Colgarse de la barra', 'Hollow hold', 'L sit'] },
  { tipo: 'cindy', nombre: 'Cindy', texto: '20 minutos de 5 dominadas, 10 lagartijas y 15 sentadillas. Gana quien haga más.', ejercicios: ['Cindy'] },
]
export const tipoDeReto = (t: string): TipoReto => t === 'aguante' || t === 'cindy' ? t : 'reps'
export const nombreTipo = (t: TipoReto) => TIPOS.find(x => x.tipo === t)?.nombre ?? ''

export function valorTexto(r: Pick<Reto, 'tipo' | 'ejercicio'>, v: number): string {
  if (r.tipo === 'aguante') return mmss(v)
  if (r.tipo === 'cindy') { const w = wodDe(r.ejercicio) ?? wodDe('Cindy'); return w ? wodTexto(w, v) : String(v) }
  return String(v)
}

export function estadoReto(r: Reto, uid: string, ahora = Date.now()): EstadoReto {
  const vencido = r.creado > 0 && ahora - r.creado > VENCE
  if (r.participantes.every(p => p in r.marcas)) return 'terminado'
  if (!(uid in r.marcas)) return vencido ? 'vencido' : 'te-toca'
  return vencido ? 'terminado' : 'esperando'
}

export function lugares(r: Pick<Reto, 'marcas' | 'participantes'>): { uid: string; valor: number; lugar: number }[] {
  const filas = r.participantes.filter(p => p in r.marcas).map(p => ({ uid: p, valor: r.marcas[p] })).sort((a, b) => b.valor - a.valor || a.uid.localeCompare(b.uid))
  return filas.map(f => ({ ...f, lugar: filas.findIndex(x => x.valor === f.valor) + 1 }))
}

export function lugarDe(r: Reto, uid: string): { lugar: number; de: number; empate: boolean } | null {
  const l = lugares(r)
  const mio = l.find(x => x.uid === uid)
  if (!mio) return null
  return { lugar: mio.lugar, de: l.length, empate: l.filter(x => x.lugar === mio.lugar).length > 1 }
}

export function leQueda(r: Pick<Reto, 'creado'>, ahora = Date.now()): string {
  const min = Math.ceil((r.creado + VENCE - ahora) / 60000)
  if (!r.creado || min <= 0) return ''
  if (min < 60) return min === 1 ? 'queda 1 minuto' : `quedan ${min} minutos`
  const h = Math.floor(min / 60)
  return h === 1 ? 'queda 1 hora' : `quedan ${h} horas`
}

export function visibles(lista: Reto[], uid: string, ocultos: string[] = [], ahora = Date.now()): Reto[] {
  return lista.filter(r => {
    if (ocultos.includes(r.id)) return false
    const e = estadoReto(r, uid, ahora)
    if (e === 'te-toca' || e === 'esperando') return true
    const cuando = Math.max(r.creado, r.movido)
    return !cuando || ahora - cuando <= GUARDA
  })
}

export function marcador(lista: Reto[], uid: string, desde: number, ahora = Date.now()): { ganados: number; perdidos: number; empates: number } {
  const out = { ganados: 0, perdidos: 0, empates: 0 }
  for (const r of lista) {
    if (estadoReto(r, uid, ahora) !== 'terminado' || Math.max(r.creado, r.movido) < desde) continue
    const l = lugarDe(r, uid)
    if (!l || l.de < 2) continue
    if (l.lugar === 1 && l.empate) out.empates++
    else if (l.lugar === 1) out.ganados++
    else out.perdidos++
  }
  return out
}

export function aVencer(r: Reto): { uid: string; valor: number } | null {
  const l = lugares(r)
  return l.length ? { uid: l[0].uid, valor: l[0].valor } : null
}

/**
 * A quién puedes retar: los del directorio con la amistad ACEPTADA (el servidor les pone `siguiendo = [tú]`;
 * a las pendientes, `[]`). Antes salía de `settings.amigos`, que nunca guarda un uid de Supabase.
 */
export const amigosDeReto = <T extends { uid: string; siguiendo: string[] }>(dir: T[], uid: string): T[] => dir.filter(d => d.uid !== uid && d.siguiendo.includes(uid))

/** Lo que se reta, en corto: "Lagartijas, más repeticiones" o "Cindy". */
export const queReto = (r: Pick<Reto, 'tipo' | 'ejercicio'>) => r.tipo === 'cindy' ? 'Cindy' : `${r.ejercicio}, ${nombreTipo(r.tipo).toLowerCase()}`

/** Una fila de `bambu_retos` como Reto. La usan la app y el servidor de avisos (mismo código). */
export type FilaReto = { id: string; de: string; participantes: string[] | null; tipo: string; ejercicio: string; marcas: Record<string, unknown> | null; marcado?: Record<string, unknown> | null; creado: string; movido: string }
export function retoDesdeFila(f: FilaReto): Reto {
  const nums = (o: Record<string, unknown> | null | undefined) => {
    const out: Record<string, number> = {}
    for (const [k, v] of Object.entries(o ?? {})) if (typeof v === 'number' && Number.isFinite(v)) out[k] = v
    return out
  }
  return { id: f.id, de: f.de, participantes: f.participantes ?? [], tipo: tipoDeReto(f.tipo), ejercicio: f.ejercicio, marcas: nums(f.marcas), marcado: nums(f.marcado), creado: Date.parse(f.creado) || 0, movido: Date.parse(f.movido) || 0, version: f.movido }
}

/**
 * Avisos push de retos (los manda bambu-remind, que corre cada 5 min):
 *  - "X te retó": un reto nuevo que te toca.
 *  - "X te superó": alguien marcó DESPUÉS de ti y te pasó. Si tú marcaste después y perdiste, ya lo viste
 *    en la pantalla: no se avisa. Por eso hace falta `marcado`.
 * Solo cuenta lo que pasó en la ventana; la llave evita mandarlo dos veces.
 */
export const AVISO_RETO_VENTANA_MS = 30 * 60000
export type AvisoReto = { kind: 'reto'; key: string; title: string; body: string; url: string }
export function avisosReto(lista: Reto[], uid: string, nombre: (id: string) => string, ahora = Date.now()): AvisoReto[] {
  const out: AvisoReto[] = []
  const url = '/?ir=retos'
  for (const r of lista) {
    if (!r.participantes.includes(uid)) continue
    const que = r.tipo === 'cindy' ? 'Cindy' : `${nombreTipo(r.tipo)} en ${r.ejercicio}`
    const mia = r.marcas[uid]
    if (mia === undefined) {
      if (estadoReto(r, uid, ahora) !== 'te-toca' || ahora - r.creado >= AVISO_RETO_VENTANA_MS) continue
      const top = aVencer(r)
      out.push({ kind: 'reto', key: `reto:${r.id}`, url, title: `${nombre(r.de)} te retó`, body: `${que}${top ? `, a vencer ${valorTexto(r, top.valor)}` : ''}. Tienes 2 días.` })
      continue
    }
    const cuando = r.marcado ?? {}, yoCuando = cuando[uid] ?? 0
    const rival = lugares(r).filter(x => x.uid !== uid && x.valor > mia && (cuando[x.uid] ?? 0) > yoCuando).sort((a, b) => cuando[b.uid] - cuando[a.uid])[0]
    if (!rival || ahora - cuando[rival.uid] >= AVISO_RETO_VENTANA_MS) continue
    out.push({ kind: 'reto', key: `reto:${r.id}:${rival.uid}`, url, title: `${nombre(rival.uid)} te superó`, body: `${valorTexto(r, rival.valor)} contra tu ${valorTexto(r, mia)} en ${r.ejercicio}.` })
  }
  return out
}
