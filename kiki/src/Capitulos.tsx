import { useState } from 'react'
import { CANON, book } from './lib/bible'

export function ChapterPicker({ onAdd }: { onAdd: (id: string) => void }) {
  const [bookId, setBookId] = useState(43)
  const [chapter, setChapter] = useState(1)
  return <div className="d-cap-otro"><select className="d-input" value={bookId} onChange={e => { setBookId(Number(e.target.value)); setChapter(1) }} aria-label="Libro">{CANON.map(id => book(id)).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
    <select className="d-input" value={chapter} onChange={e => setChapter(Number(e.target.value))} aria-label="Capítulo">{Array.from({ length: book(bookId).chapters }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
    <button type="button" className="d-btn white small" onClick={() => onAdd(`${bookId}:${chapter}`)}>Añadir</button></div>
}
