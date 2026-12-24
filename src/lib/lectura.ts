import { makeId, type AppData, type BibleMark, type Reading, type Work } from './model'
import { addChapterMarks, book as libroBiblia, describeRanges, toRanges } from './bible'
import { realReading } from './progress'
import { rachaLectura } from './rachaLectura'
import { finishReading, LECTURA_MIN, minutosDeLectura, readingSeconds } from './readingSession'
import { addVerseMark, parseVerses } from './verses'

export const TIMER_PREFIX = 'timer:'

export function readOn(data: AppData, day: string): boolean {
  return data.reading.some(r => r.day === day && realReading(r))
}

export function books(data: AppData): Work[] {
  const used = new Map<string, number>()
  data.reading.forEach(r => { if (r.workId) used.set(r.workId, Math.max(used.get(r.workId) ?? 0, r.day ? Date.parse(r.day) : 0)) })
  return data.works.filter(w => w.status !== 'done').sort((a, b) => (used.get(b.id) ?? 0) - (used.get(a.id) ?? 0))
}

export function ensureBook(data: AppData, title: string): { data: AppData; id: string | undefined } {
  const clean = title.trim().slice(0, 200)
  if (!clean) return { data, id: undefined }
  const found = data.works.find(w => w.title.toLowerCase() === clean.toLowerCase())
  if (found) return { data, id: found.id }
  const work: Work = { id: `work:${makeId()}`, title: clean, status: 'reading' }
  return { data: { ...data, works: [...data.works, work] }, id: work.id }
}

/**
 * Guarda una lectura. Con `rowId` (la lectura del cronómetro), si esa fila ya existe se
 * ACTUALIZA en lugar de crear otra: el segundo toque de la etiqueta ya la había guardado
 * en el servidor y el botón Terminar la duplicaba (26 y 27-nov-2026).
 */
export function logReading(data: AppData, day: string, opts: { minutes: number; seconds?: number; book?: string; pageTo?: number; mode: 'manual' | 'timer'; rowId?: string }): AppData {
  const { data: withBook, id } = ensureBook(data, opts.book ?? '')
  const minutes = Math.max(0, Math.round(opts.minutes))
  const row: Reading = {
    id: opts.rowId ?? `reading:${makeId()}`, day, minutes, note: '', captureMode: opts.mode, source: 'bambu',
    ...(opts.seconds ? { seconds: Math.round(opts.seconds) } : {}), ...(id ? { workId: id } : {}), ...(opts.pageTo ? { pageTo: opts.pageTo } : {}),
  } as Reading
  const works = id && opts.pageTo ? withBook.works.map(w => w.id === id ? { ...w, currentPage: Math.max(w.currentPage ?? 0, opts.pageTo!) } : w) : withBook.works
  const old = withBook.reading.find(r => r.id === row.id)
  const reading = old ? withBook.reading.map(r => r.id === row.id ? { ...old, ...row, note: old.note || row.note } : r) : [...withBook.reading, row]
  return { ...withBook, works, reading }
}

/**
 * Junta las lecturas que quedaron dobles por el error de arriba: mismo día, mismo cronómetro
 * (segundos idénticos). Se queda con la primera y le suma lo que traía la otra (libro, capítulos, idea).
 */
export function mergeDuplicateReadings(data: AppData): AppData {
  const keep = new Map<string, Reading>()
  let changed = false
  const out: Reading[] = []
  for (const r of data.reading) {
    const key = r.captureMode === 'timer' && r.seconds ? `${r.day}|${r.seconds}` : ''
    const first = key ? keep.get(key) : undefined
    if (!first) { if (key) keep.set(key, r); out.push(r); continue }
    changed = true
    const merged: Reading = { ...r, ...first, minutes: Math.max(first.minutes, r.minutes) }
    for (const k of Object.keys(r) as (keyof Reading)[]) if (!first[k] && r[k]) (merged as Record<string, unknown>)[k] = r[k]
    if (merged.title === 'Lectura' && r.title) merged.title = r.title
    merged.id = first.id
    keep.set(key, merged)
    out[out.indexOf(first)] = merged
  }
  return changed ? { ...data, reading: out } : data
}

export function startReading(data: AppData, day: string, book: string, timerMinutes: number | null, now = Date.now()): AppData {
  return { ...data, activeReading: { id: `reading:${makeId()}`, day, startedAt: now, title: book.trim().slice(0, 300), location: '', ...(timerMinutes ? { note: `${TIMER_PREFIX}${timerMinutes}` } : {}) } }
}

export function timerOf(data: AppData): number | null {
  const note = data.activeReading?.note ?? ''
  return note.startsWith(TIMER_PREFIX) ? Number(note.slice(TIMER_PREFIX.length)) || null : null
}

export function stopReading(data: AppData, now = Date.now()): AppData {
  const s = data.activeReading
  if (!s) return data
  const done = finishReading(s, now)
  const seconds = readingSeconds(done, now)
  const next = { ...data, activeReading: null }
  if (seconds < LECTURA_MIN) return next
  return logReading(next, s.day, { minutes: minutosDeLectura(seconds), seconds, book: s.title, mode: 'timer', rowId: s.id })
}

/** De la más nueva a la más vieja. Se agregan al final: dentro del mismo día la última va primero. */
export const masRecientes = (lecturas: Reading[]) => [...lecturas].reverse().sort((a, b) => b.day.localeCompare(a.day))

export type ReadingStats = { weekMinutes: number; todayMinutes: number; streak: number; best: number; recent: { day: string; minutes: number; book: string }[]; perBook: { title: string; minutes: number; page?: number }[] }
export function readingStats(data: AppData, today: string): ReadingStats {
  const monday = new Date(`${today}T12:00:00`)
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7)
  const mon = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`
  const real = data.reading.filter(realReading)
  // La etiqueta y el lector guardan el nombre en la lectura, sin libro de tu librero: 'La Biblia' salía como 'Sin libro'.
  const title = (r: Reading) => data.works.find(w => w.id === r.workId)?.title ?? (r.title && r.title !== 'Lectura' ? r.title : 'Sin libro')
  const st = rachaLectura(real.map(r => r.day), today)
  const per = new Map<string, number>()
  real.forEach(r => per.set(title(r), (per.get(title(r)) ?? 0) + r.minutes))
  return {
    weekMinutes: real.filter(r => r.day >= mon && r.day <= today).reduce((a, r) => a + r.minutes, 0),
    todayMinutes: real.filter(r => r.day === today).reduce((a, r) => a + r.minutes, 0),
    streak: st.actual, best: st.mejor,
    recent: masRecientes(real).slice(0, 6).map(r => ({ day: r.day, minutes: r.minutes, book: title(r) })),
    perBook: [...per.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t, minutes]) => ({ title: t, minutes, page: data.works.find(w => w.title === t)?.currentPage })),
  }
}

export const BIBLIA = 'La Biblia'
/**
 * "Ya leí la Biblia, 30 min". Si hoy quedó una lectura del cronómetro sin decir de qué fue, los capítulos se le pegan a
 * esa. Si no (en la mañana leíste una novela), es una lectura nueva con SUS minutos: antes se perdían y decía "guardada".
 */
export function guardarBiblia(data: AppData, day: string, minutes: number, chapters: { book: number; chapter: number }[], verses = '', total = 0): { data: AppData; pegada: boolean } {
  const last = data.reading.filter(r => r.day === day && realReading(r)).at(-1)
  const biblia = data.works.find(w => w.title === BIBLIA)?.id
  const pegada = !!last && last.captureMode === 'timer' && !last.bible?.length && (last.workId ? last.workId === biblia : !last.title || last.title === 'Lectura' || last.title === BIBLIA)
  return { pegada, data: markBible(pegada ? data : logReading(data, day, { minutes, book: BIBLIA, mode: 'manual' }), day, chapters, verses, total) }
}

/** "Terminé el capítulo" en el lector: marca el capítulo y guarda la lectura, que es lo que mueve la racha. */
export function terminarCapitulo(data: AppData, day: string, pos: { book: number; chapter: number }, segundos: number, id = `reading:${makeId()}`): AppData {
  const seconds = Math.round(Math.max(60, Math.min(segundos, 45 * 60)))
  const row = { id, day, minutes: minutosDeLectura(seconds), seconds, title: BIBLIA, note: '', bible: toRanges([pos]), location: `${libroBiblia(pos.book).name} ${pos.chapter}`, captureMode: 'manual', source: 'bambu' } as Reading
  return { ...data, reading: [...data.reading, row], bible: addChapterMarks(data.bible, [pos], day) }
}
/**
 * Marca capítulos de la Biblia en la última lectura de ese día (o en una nueva si no hay).
 * Con UN capítulo y versículos ("1 al 12") queda como lectura parcial: no cuenta el capítulo entero.
 */
export function markBible(data: AppData, day: string, chapters: { book: number; chapter: number }[], verses = '', total = 0): AppData {
  if (!chapters.length) return data
  const v = verses.trim().slice(0, 60)
  const partial = chapters.length === 1 && v
  const ranges = toRanges(chapters)
  const location = describeRanges(ranges) + (partial ? `, versículos ${v}` : '')
  const last = data.reading.filter(r => r.day === day).at(-1)
  const bibleWork = data.works.find(w => w.title === BIBLIA)?.id
  const target = last && !last.bible?.length && (!last.workId || last.workId === bibleWork) ? last : null
  const reading = target
    ? data.reading.map(r => r.id === target.id ? { ...r, title: BIBLIA, bible: [...(r.bible ?? []), ...ranges], location } : r)
    : [...data.reading, { id: `reading:${makeId()}`, day, minutes: 0, note: '', title: BIBLIA, bible: ranges, location, captureMode: 'manual', source: 'bambu' } as Reading]
  let bible: BibleMark[]
  if (partial) {
    const { book, chapter } = chapters[0]; const id = `${book}:${chapter}`
    // 6-dic: versículos en números ("16-18", de VersosRapidos) se SUMAN a lo que llevabas y, con `total`, completan
    // el capítulo. Texto libre viejo ("1 al 12") se guarda como antes.
    const nums = [...parseVerses(v)]
    const full = data.bible.some(m => m.id === id && !m.verses)
    bible = nums.length ? addVerseMark(data.bible, book, chapter, nums, total, day)
      : full ? data.bible : [...data.bible.filter(m => m.id !== id), { id, book, chapter, day, verses: v, source: 'bambu' }]
  } else bible = addChapterMarks(data.bible, chapters, day)
  return { ...data, reading, bible }
}
