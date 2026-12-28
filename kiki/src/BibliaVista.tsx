import { useMemo, useState } from 'react'
import { BibleReader, TravelCard } from './BibleReader'
import { CANON, ETAPAS, TOTAL_CHAPTERS, bibleProgress, book } from './lib/bible'
import { ANTES, dondeVas, empezada, posGuardada } from './lib/biblia'
import { dateKey, type AppData, type BibleMark } from './lib/model'
import { BibliaInicio } from './BibliaInicio'
import { ReadSheet } from './LeerSheet'
import { Sheet } from './Sheet'
import { plural } from './lib/text'
import { Chips, fmtDay } from './ui'

type Commit = (update: (d: AppData) => AppData) => void
type Props = { data: AppData; commit: Commit; onMessage: (text: string, undo?: () => void) => void }

export function BibliaVista({ data, commit, onMessage }: Props) {
  const order = data.settings.bibleOrder
  const p = useMemo(() => bibleProgress(data, order), [data, order])
  const [pos, setPos] = useState(posGuardada), voy = dondeVas(data, pos), [hoja, setHoja] = useState<'mano' | 'voy' | null>(null)
  const [openBook, setOpenBook] = useState<number | null>(voy?.book ?? null)
  const [reading, setReading] = useState<{ book: number; chapter: number } | null>(null)
  const today = dateKey()
  function toggle(bookId: number, chapter: number) {
    const id = `${bookId}:${chapter}`
    const existing = data.bible.find(m => m.id === id)
    if (existing) {
      commit(d => ({ ...d, bible: d.bible.filter(m => m.id !== id) }))
      onMessage(`${book(bookId).name} ${chapter} desmarcado.`, () => commit(d => ({ ...d, bible: [...d.bible, existing] })))
    } else {
      const mark: BibleMark = { id, book: bookId, chapter, day: today, source: 'bambu' }
      commit(d => ({ ...d, bible: [...d.bible, mark] }))
    }
  }
  const groups = order === 'ruta' ? ETAPAS.map(e => ({ name: e.nombre, why: e.porQue, books: e.libros })) : [{ name: 'Antiguo Testamento', why: '', books: CANON.filter(id => book(id).testament === 'AT') }, { name: 'Nuevo Testamento', why: '', books: CANON.filter(id => book(id).testament === 'NT') }]
  if (reading) return <BibleReader data={data} commit={commit} onMessage={onMessage} start={reading} onClose={() => { setReading(null); setPos(posGuardada()) }} />
  if (!empezada(data, pos)) return <div className="d-card"><BibliaInicio commit={commit} onListo={c => { setPos(c); setOpenBook(c.book) }} /></div>
  return <>
    {voy && <div className="d-card d-lec-hoy"><p className="d-eyebrow">Vas en</p><h2>{book(voy.book).name} {voy.chapter}</h2>
      <button type="button" className="d-btn green wide" onClick={() => setReading(voy)}>Empezar lectura</button>
      <button type="button" className="d-btn white wide" onClick={() => setHoja('mano')}>Registrar lectura a mano</button>
      <button type="button" className="d-link" onClick={() => setHoja('voy')}>Voy en otra parte</button></div>}
    <div className="d-card"><h2>{p.read.toLocaleString('es-MX')} de {TOTAL_CHAPTERS.toLocaleString('es-MX')} capítulos, {p.percent}%</h2>
      <div className="d-bible-bar"><i style={{ width: `${Math.max(p.percent, p.read ? 2 : 0)}%` }} /></div>
      <p>{p.next ? '' : '¡La terminaste! '}{p.finishOn ? `A tu ritmo de 30 días (${p.perDay30.toFixed(1)} capítulos al día) terminas el ${new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${p.finishOn}T12:00:00`))}.` : 'Lee unos días y te digo cuándo terminas.'}{p.partial ? ` ${plural(p.partial, 'capítulo', 'capítulos')} a medias.` : ''}</p>
      <Chips label="Orden" value={order} onChange={v => commit(d => ({ ...d, settings: { ...d.settings, bibleOrder: v } }))} options={[['ruta', 'Ruta recomendada'], ['canonico', 'Orden de la Biblia']]} /></div>
    {groups.map(g => <div key={g.name} className="d-card"><h2>{g.name}</h2>{g.why && <p className="d-hint left">{g.why}</p>}
      <div className="books">{g.books.map(id => {
        const b = book(id), done = p.byBook.get(id)
        const count = done ? [...done.values()].filter(m => !m.verses).length : 0
        return <div key={id} className="book">
          <button className="book-head" onClick={() => setOpenBook(openBook === id ? null : id)} aria-expanded={openBook === id}><strong>{b.name}</strong><small>{count}/{b.chapters}</small><span className="trazo" style={{ ['--pct' as string]: `${count / b.chapters * 100}%` }} /></button>
          {openBook === id && <button type="button" className="d-btn white small" onClick={() => setReading({ book: id, chapter: Array.from({ length: b.chapters }, (_, i) => i + 1).find(c => !done?.get(c) || done.get(c)!.verses) ?? 1 })}>Leer {b.name} aquí</button>}
          {openBook === id && <div className="chapters">{Array.from({ length: b.chapters }, (_, i) => { const m = done?.get(i + 1); return <button key={i} className={m ? m.verses ? 'ch partial' : 'ch read' : 'ch'} aria-pressed={!!m} title={m ? `Leído ${m.source === ANTES ? 'antes' : fmtDay(m.day)}${m.verses ? ` (versículos ${m.verses})` : ''}` : 'Sin leer'} onClick={() => toggle(id, i + 1)}>{i + 1}</button> })}</div>}
        </div>
      })}</div></div>)}
    <TravelCard />
    {hoja === 'mano' && <ReadSheet data={data} commit={commit} biblia inicio="yes" onClose={() => { setHoja(null); setPos(posGuardada()) }} onMessage={onMessage} />}
    {hoja === 'voy' && <Sheet verde title="Tu Biblia" tall onClose={() => setHoja(null)}><BibliaInicio commit={commit} onListo={c => { setPos(c); setOpenBook(c.book); setHoja(null) }} /></Sheet>}
    <p className="d-hint left">Tocar un capítulo lo marca como leído hoy. Tocarlo otra vez lo desmarca.</p>
  </>
}
