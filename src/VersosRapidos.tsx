import { useEffect, useState } from 'react'
import { loadBook } from './BibleReader'
import { parseVerses } from './lib/verses'
import { haptic } from './lib/haptic'
import { Stepper } from './ui'

/**
 * 6-dic-2026 · Subraya lo que leíste. Leer unos versículos con la etiqueta y marcarlos sin teclado:
 * los versículos del capítulo son cuentas; tocas el primero y el último y queda el tramo. Arriba ves cómo
 * empieza cada uno para reconocerlos por el texto, no por el número. Arranca donde te quedaste: si ya
 * llevabas del 1 al 15, el primero es el 16 y solo tocas el último.
 * Sin el texto (sin señal y sin guardarlo para el viaje) quedan dos contadores, del y al.
 */
export function VersosRapidos({ book, chapter, ya, onChange }: { book: number; chapter: number; ya?: string; onChange: (versos: number[], total: number) => void }) {
  const leidos = parseVerses(ya)
  const desde = leidos.size ? Math.max(...leidos) + 1 : 1
  const [texto, setTexto] = useState<[number, string][] | null>(null)
  const [falla, setFalla] = useState(false)
  const [a, setA] = useState(desde)
  const [b, setB] = useState(desde)
  const [esperando, setEsperando] = useState(true)
  useEffect(() => {
    let vivo = true
    setTexto(null); setFalla(false)
    loadBook(book).then(t => {
      if (!vivo) return
      const cap = t.capitulos[chapter - 1] ?? []
      if (desde > cap.length) { setA(1); setB(1) }
      setTexto(cap)
    }).catch(() => { if (vivo) setFalla(true) })
    return () => { vivo = false }
  }, [book, chapter])
  const total = texto?.length ?? 0
  const lo = Math.min(a, b), hi = Math.max(a, b)
  useEffect(() => {
    const fin = total ? Math.min(hi, total) : hi
    onChange(Array.from({ length: Math.max(0, fin - lo + 1) }, (_, i) => lo + i), total)
  }, [lo, hi, total]) // eslint-disable-line react-hooks/exhaustive-deps

  function tocar(n: number) {
    haptic(8)
    if (esperando) { setB(n); setEsperando(false) } else { setA(n); setB(n); setEsperando(true) }
  }
  // El versículo completo; el CSS lo corta a dos renglones (.vr-citas p).
  const inicio = (n: number) => texto?.[n - 1]?.[1] ?? ''

  if (falla) return <div className="vr vr-sin">
    <p className="vr-guia">Sin el texto a la mano. Dime del cuál al cuál:</p>
    <div className="vr-pasos"><Stepper label="desde el versículo" value={a} min={1} max={176} onChange={v => { setA(v); if (b < v) setB(v) }} /><Stepper label="hasta el versículo" value={b} min={1} max={176} onChange={v => setB(Math.max(v, a))} /></div>
  </div>
  if (!texto) return <p className="vr-guia">Abriendo el capítulo.</p>
  return <div className="vr">
    <p className="vr-guia">{esperando ? <>Empiezas en el <b>{lo}</b>. Toca el último que leíste.</> : <>Del <b>{lo}</b> al <b>{hi}</b>. Toca otro para empezar de nuevo.</>}</p>
    <div className="vr-citas">
      <p><b>{lo}</b>{inicio(lo)}</p>
      {hi !== lo && <p><b>{hi}</b>{inicio(hi)}</p>}
    </div>
    <div className="vr-cuentas" role="group" aria-label={`Versículos del capítulo ${chapter}`}>
      {texto.map(([n]) => {
        const on = n >= lo && n <= hi
        return <button key={n} type="button" aria-pressed={on} aria-label={`Versículo ${n}${leidos.has(n) ? ', ya leído' : ''}`}
          className={`${on ? 'on' : ''} ${n === lo || n === hi ? 'ancla' : ''} ${leidos.has(n) ? 'ya' : ''}`} onClick={() => tocar(n)}>{n}</button>
      })}
    </div>
    <button type="button" className="d-link vr-todo" onClick={() => { setA(1); setB(total); setEsperando(false) }}>Todo el capítulo ({total})</button>
  </div>
}
