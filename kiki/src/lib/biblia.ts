import { localStorage } from './almacen'
import { book, bookOrder, nextAfter } from './bible'
import type { AppData, BibleMark } from './model'

export type Cap = { book: number; chapter: number }
export const ANTES = 'antes'
const DIA_LEIDO = '2000-01-01', DIA_VOY = '2000-01-02', POS = 'bambu.biblia.pos'
const id = (c: Cap) => `${c.book}:${c.chapter}`
const completos = (data: AppData) => new Set(data.bible.filter(m => !m.verses).map(m => m.id))

export function posGuardada(): Cap | null {
  try {
    const v = JSON.parse(localStorage.getItem(POS) ?? 'null') as Cap | null, b = v && book(v.book)
    return v && b && Number.isInteger(v.chapter) && v.chapter >= 1 && v.chapter <= b.chapters ? { book: v.book, chapter: v.chapter } : null
  } catch { return null }
}
export function guardaPos(c: Cap) { try { localStorage.setItem(POS, JSON.stringify({ book: c.book, chapter: c.chapter })) } catch { return } }

export const empezada = (data: AppData, pos: Cap | null) => !!pos || data.bible.length > 0

function ultima(data: AppData): BibleMark | null {
  let u: BibleMark | null = null
  for (const m of data.bible) if (!u || m.day > u.day || (m.day === u.day && (m.book !== u.book || m.chapter > u.chapter))) u = m
  return u
}

export function siguen(data: AppData, pos: Cap | null, cuantos: number): Cap[] {
  if (!empezada(data, pos)) return []
  const orden = data.settings.bibleOrder, leidos = completos(data), out: Cap[] = [], u = pos ?? ultima(data)!
  for (let c: Cap | null = { book: u.book, chapter: u.chapter }; c && out.length < cuantos; c = nextAfter(c.book, c.chapter, orden)) if (!leidos.has(id(c))) out.push(c)
  if (!out.length) for (const b of bookOrder(orden)) for (let c = 1; c <= book(b).chapters && out.length < cuantos; c++) if (!leidos.has(`${b}:${c}`)) out.push({ book: b, chapter: c })
  return out
}
export const dondeVas = (data: AppData, pos: Cap | null): Cap | null => siguen(data, pos, 1)[0] ?? null

export function marcaAntes(data: AppData, libros: number[], voy: Cap | null): AppData {
  const ya = new Set(data.bible.map(m => m.id)), nuevas: BibleMark[] = []
  const pon = (b: number, hasta: number, day: string) => { for (let c = 1; c <= hasta; c++) { const k = `${b}:${c}`; if (!ya.has(k)) { ya.add(k); nuevas.push({ id: k, book: b, chapter: c, day, source: ANTES }) } } }
  if (voy) pon(voy.book, voy.chapter - 1, DIA_VOY)
  for (const b of libros) if (b !== voy?.book) pon(b, book(b).chapters, DIA_LEIDO)
  return nuevas.length ? { ...data, bible: [...data.bible, ...nuevas] } : data
}
