import { useState } from 'react'
import { book, bookOrder, CANON } from './lib/bible'
import { guardaPos, marcaAntes, type Cap } from './lib/biblia'
import type { AppData } from './lib/model'
import { haptic } from './lib/haptic'

type Commit = (update: (d: AppData) => AppData) => void
type Orden = AppData['settings']['bibleOrder']
const LIBROS = CANON.map(id => book(id))

export function BibliaInicio({ commit, onListo }: { commit: Commit; onListo: (c: Cap) => void }) {
  const [como, setComo] = useState<'nuevo' | 'llevo' | null>(null), [libro, setLibro] = useState(0), [cap, setCap] = useState(1), [leidos, setLeidos] = useState<number[]>([])
  const elige = (c: typeof como) => { haptic(8); setComo(c); setLibro(0); setCap(1); setLeidos([]) }
  function listo(c: Cap, orden?: Orden) {
    haptic([12, 30, 12])
    guardaPos(c)
    commit(d => marcaAntes(orden ? { ...d, settings: { ...d.settings, bibleOrder: orden } } : d, leidos, c.chapter > 1 ? c : null))
    onListo(c)
  }
  const primero = (o: Orden): Cap => ({ book: bookOrder(o)[0], chapter: 1 })
  const cambia = (id: number) => setLeidos(leidos.includes(id) ? leidos.filter(x => x !== id) : [...leidos, id])
  const elegir = <select className="d-input" value={libro} onChange={e => { setLibro(Number(e.target.value)); setCap(1) }} aria-label="Libro"><option value={0}>Escoge el libro</option>{LIBROS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>

  return <div className="d-form d-bi">
    <h2>¿En qué parte de la Biblia vas?</h2>
    <div className="d-choice">
      <button type="button" className={como === 'nuevo' ? 'on' : ''} aria-pressed={como === 'nuevo'} onClick={() => elige('nuevo')}><b>Apenas empiezo</b></button>
      <button type="button" className={como === 'llevo' ? 'on' : ''} aria-pressed={como === 'llevo'} onClick={() => elige('llevo')}><b>Ya llevo algo</b></button>
    </div>
    {como === 'nuevo' && <>
      <p className="d-field">¿Por dónde quieres empezar?</p>
      <div className="d-choice">
        <button type="button" onClick={() => listo(primero('ruta'), 'ruta')}><b>{book(bookOrder('ruta')[0]).name}</b><small>Ruta recomendada</small></button>
        <button type="button" onClick={() => listo(primero('canonico'), 'canonico')}><b>{book(bookOrder('canonico')[0]).name}</b><small>En orden</small></button>
      </div>
      <div className="d-field">Otro libro{elegir}</div>
      {libro > 0 && <button type="button" className="d-btn green wide" onClick={() => listo({ book: libro, chapter: 1 })}>Empezar en {book(libro).name}</button>}
    </>}
    {como === 'llevo' && <>
      <div className="d-field">Voy en
        <div className="d-bi-voy">{elegir}<select className="d-input" value={cap} disabled={!libro} onChange={e => setCap(Number(e.target.value))} aria-label="Capítulo">{Array.from({ length: libro ? book(libro).chapters : 1 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></div>
      </div>
      {libro > 0 && <details className="d-more"><summary>{leidos.length ? `Ya terminaste ${leidos.length} ${leidos.length === 1 ? 'libro' : 'libros'}` : '¿Ya terminaste otros libros?'}</summary>
        <div className="d-chips"><button type="button" onClick={() => setLeidos(CANON.slice(0, CANON.indexOf(libro)))}>Todos los de antes</button>{leidos.length > 0 && <button type="button" onClick={() => setLeidos([])}>Ninguno</button>}</div>
        <div className="d-chips d-bi-libros">{LIBROS.filter(b => b.id !== libro).map(b => <button key={b.id} type="button" className={leidos.includes(b.id) ? 'on' : ''} aria-pressed={leidos.includes(b.id)} onClick={() => cambia(b.id)}>{b.name}</button>)}</div>
      </details>}
      <button type="button" className="d-btn green wide" disabled={!libro} onClick={() => listo({ book: libro, chapter: cap })}>Guardar</button>
    </>}
  </div>
}
