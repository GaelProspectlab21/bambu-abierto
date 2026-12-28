import { useMemo, useState } from 'react'
import { dateKey, makeId, modulesOf, type AppData, type BibleMark, type Reading, type Work } from './lib/model'
import { book as libroBiblia, describeRanges, toRanges } from './lib/bible'
import { ANTES, empezada, posGuardada } from './lib/biblia'
import { avanza, BIBLIA, books, readingStats } from './lib/lectura'
import { readingSeconds } from './lib/readingSession'
import { backfillDays } from './lib/progress'
import { usaEtiquetas } from './lib/etiquetas'
import { haptic } from './lib/haptic'
import { BibliaVista } from './BibliaVista'
import { BibleProgressLine, ReadSheet } from './LeerSheet'
import { DuoIcon } from './DuoIcons'
import { Sheet } from './Sheet'
import { fmtDay, mmss, useNow } from './ui'

type Commit = (update: (d: AppData) => AppData) => void
type Props = { data: AppData; commit: Commit; onMessage: (text: string, undo?: () => void) => void }
const avance = (w: Work) => w.totalPages ? Math.min(100, Math.round((w.currentPage ?? 0) / w.totalPages * 100)) : null
const numero = (v: string, max: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(max, n) : undefined }

function Libro({ w, abrir }: { w: Work; abrir: (id: string) => void }) {
  const p = avance(w)
  return <li><button type="button" onClick={() => abrir(w.id)} aria-label={`${w.title}, cambiar`}>
    <DuoIcon name="libro" size={38} /><span><b>{w.title}</b><small>{w.status === 'done' ? 'Terminado' : w.currentPage ? `Página ${w.currentPage}${w.totalPages ? ` de ${w.totalPages}` : ''}` : w.author ?? 'Sin empezar'}</small>{p !== null && w.status !== 'done' && <i aria-hidden="true"><u style={{ width: `${p}%` }} /></i>}</span>{p !== null && w.status !== 'done' && <em>{p}%</em>}
  </button></li>
}

function LibroHoja({ w, commit, onMessage, onClose }: { w: Work | null; commit: Commit; onMessage: Props['onMessage']; onClose: () => void }) {
  const [titulo, setTitulo] = useState(w?.title ?? ''), [autor, setAutor] = useState(w?.author ?? ''), [voy, setVoy] = useState(w?.currentPage ? String(w.currentPage) : ''), [son, setSon] = useState(w?.totalPages ? String(w.totalPages) : '')
  const [como, setComo] = useState<'nuevo' | 'voy' | 'ya' | null>(w ? 'voy' : null)
  const today = dateKey()
  function guarda() {
    const title = titulo.trim()
    if (!title) return
    const { author: _a, totalPages: _t, ...base } = w ?? { id: `work:${makeId()}`, title, status: 'reading' as const, startedOn: today }
    const total = numero(son, 20000), fila = avanza({ ...base, title, ...(autor.trim() ? { author: autor.trim() } : {}), ...(total ? { totalPages: total } : {}) } as Work, como === 'nuevo' ? 0 : como === 'ya' ? total ?? 0 : numero(voy, 20000) ?? 0, today)
    if (como === 'ya') { fila.status = 'done'; fila.finishedOn ??= today }
    haptic(12)
    commit(d => ({ ...d, works: d.works.some(x => x.id === fila.id) ? d.works.map(x => x.id === fila.id ? fila : x) : [...d.works, fila] }))
    onMessage(fila.status === 'done' && w?.status !== 'done' ? `¡Terminaste ${title}!` : 'Libro guardado.'); onClose()
  }
  const estado = (status: Work['status'], t: string) => { if (!w) return; commit(d => ({ ...d, works: d.works.map(x => x.id === w.id ? { ...x, status, finishedOn: status === 'done' ? today : undefined } : x) })); onMessage(t); onClose() }
  return <Sheet verde title={w ? 'Tu libro' : 'Agregar libro'} onClose={onClose}><div className="d-form">
    <label className="d-field">Título<input className="d-input" value={titulo} maxLength={200} autoFocus={!w} onChange={e => setTitulo(e.target.value)} /></label>
    <label className="d-field"><span>Autor <small>opcional</small></span><input className="d-input" value={autor} maxLength={120} onChange={e => setAutor(e.target.value)} /></label>
    {!w && <div className="d-field"><span>¿Cómo vas con este libro?</span><div className="d-chips">{([['nuevo', 'Apenas empiezo'], ['voy', 'Ya voy leyéndolo'], ['ya', 'Ya lo terminé']] as const).map(([id, t]) => <button key={id} type="button" className={como === id ? 'on' : ''} aria-pressed={como === id} onClick={() => { haptic(8); setComo(id) }}>{t}</button>)}</div></div>}
    {como && <div className={como === 'voy' ? 'd-lec-dos' : ''}>{como === 'voy' && <label className="d-field">{w ? 'Voy en la página' : '¿En qué página vas?'}<input className="d-input" type="number" inputMode="numeric" min={0} max={20000} value={voy} onChange={e => setVoy(e.target.value)} /></label>}<label className="d-field"><span>Total de páginas <small>opcional</small></span><input className="d-input" type="number" inputMode="numeric" min={1} max={20000} value={son} onChange={e => setSon(e.target.value)} /></label></div>}
    <button type="button" className="d-btn green wide" disabled={!titulo.trim() || !como || (!w && como === 'voy' && !numero(voy, 20000))} onClick={guarda}>Guardar</button>
    {w && <div className="d-lec-acciones">
      {w.status === 'done' ? <button type="button" className="d-link" onClick={() => estado('reading', 'De vuelta en tus libros.')}>Volver a leerlo</button> : <button type="button" className="d-link" onClick={() => estado('done', `¡Terminaste ${w.title}!`)}>Ya lo terminé</button>}
      <button type="button" className="d-link rojo" onClick={() => { commit(d => ({ ...d, works: d.works.filter(x => x.id !== w.id) })); onMessage(`${w.title} salió de tus libros.`, () => commit(d => d.works.some(x => x.id === w.id) ? d : { ...d, works: [...d.works, w] })); onClose() }}>Quitar</button>
    </div>}
  </div></Sheet>
}

function Historial({ data, onClose }: { data: AppData; onClose: () => void }) {
  const [busca, setBusca] = useState(''), [tope, setTope] = useState(60)
  const dias = useMemo(() => {
    const m = new Map<string, { lecturas: Reading[]; marcas: BibleMark[] }>(), de = (d: string) => { const e = m.get(d) ?? { lecturas: [], marcas: [] }; m.set(d, e); return e }
    data.reading.forEach(r => de(r.day).lecturas.push(r)); data.bible.forEach(b => { if (b.source !== ANTES) de(b.day).marcas.push(b) })
    return [...m].sort((a, b) => b[0].localeCompare(a[0]))
  }, [data.reading, data.bible])
  const titulo = (r: Reading) => r.title || data.works.find(w => w.id === r.workId)?.title || 'Lectura'
  const q = busca.trim().toLowerCase(), ver = q ? dias.filter(([, e]) => e.lecturas.some(r => [titulo(r), r.note, r.takeaway, r.location].join(' ').toLowerCase().includes(q)) || e.marcas.some(b => libroBiblia(b.book).name.toLowerCase().includes(q))) : dias
  return <Sheet verde title="Todo lo que has leído" tall onClose={onClose}><div className="d-form">
    <input className="d-input" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar un libro o una nota" aria-label="Buscar en tus lecturas" />
    {!ver.length && <p className="d-hint" role="status">{q ? 'No hay lecturas con eso.' : 'Aquí sale tu primera lectura cuando la guardes.'}</p>}
    <ul className="d-lec-historia">{ver.slice(0, tope).map(([day, e]) => { const min = e.lecturas.reduce((s, r) => s + r.minutes, 0), ideas = e.lecturas.map(r => r.takeaway || r.note).filter(Boolean); return <li key={day}>
      <div><b>{fmtDay(day)}</b>{min > 0 && <span>{min} min</span>}</div>
      <p>{[...new Set([...(e.marcas.length ? [describeRanges(toRanges(e.marcas))] : []), ...e.lecturas.filter(r => !r.bible || !e.marcas.length).map(titulo)])].join(', ')}</p>
      {ideas.map((t, i) => <blockquote key={i}>{t}</blockquote>)}
    </li> })}</ul>
    {ver.length > tope && <button type="button" className="d-btn white wide" onClick={() => setTope(tope + 60)}>Ver más</button>}
  </div></Sheet>
}

export function ReadingPage({ data, commit, onMessage }: Props) {
  const today = dateKey(), activa = data.activeReading, now = useNow(!!activa && !activa.pausedAt)
  const [hoja, setHoja] = useState<{ que: 'leer'; modo: 'yes' | 'no'; dia?: string } | { que: 'libro'; id: string | null } | { que: 'historial' } | null>(null), [biblia, setBiblia] = useState(false)
  const s = readingStats(data, today), dias = backfillDays(data).slice(-7), conBiblia = modulesOf(data.settings).bible
  const lista = books(data).filter(w => w.title !== BIBLIA), terminados = data.works.filter(w => w.status === 'done' && w.title !== BIBLIA), actual = lista.find(w => w.status === 'reading')
  const abrir = (id: string) => setHoja({ que: 'libro', id })
  if (biblia) return <section className="d-page d-lec"><button type="button" className="d-back-link" onClick={() => { setBiblia(false); window.scrollTo(0, 0) }}>‹ Lectura</button><BibliaVista data={data} commit={commit} onMessage={onMessage} /></section>
  return <section className="d-page d-lec">
    <h1 className="d-title">Lectura</h1>

    <div className="d-card d-lec-hoy">
      {activa ? <>
        <p className="d-eyebrow">{activa.pausedAt ? 'En pausa' : 'Estás leyendo'}</p>
        <h2>{activa.title || 'Tu lectura'}</h2><strong className="d-lec-reloj">{mmss(readingSeconds(activa, now))}</strong>
        <button type="button" className="d-btn green wide" onClick={() => setHoja({ que: 'leer', modo: 'no' })}>Ver mi lectura</button>
      </> : <>
        <p className="d-eyebrow">{s.todayMinutes ? `Hoy llevas ${s.todayMinutes} min` : 'Hoy'}</p>
        <h2>{actual ? actual.title : 'Empieza con el libro que quieras'}</h2>
        {actual?.currentPage ? <p className="d-lec-va">Te quedaste en la página {actual.currentPage}.</p> : null}
        <button type="button" className="d-btn green wide" onClick={() => setHoja({ que: 'leer', modo: 'no' })}>Empezar lectura</button>
        <button type="button" className="d-btn white wide" onClick={() => setHoja({ que: 'leer', modo: 'yes' })}>Registrar a mano</button>
        {usaEtiquetas(data, today) && <p className="d-hint">También puedes acercar el teléfono a tu etiqueta.</p>}
      </>}
    </div>

    <div className="d-card">
      <div className="d-lec-racha"><DuoIcon name="fuego" size={46} /><div><strong>{s.streak}</strong><span>{s.streak === 1 ? 'día leyendo' : 'días seguidos leyendo'}</span></div><div><strong>{s.weekMinutes}</strong><span>min esta semana</span></div></div>
      <ol className="d-lec-dias">{dias.map(d => <li key={d.day}><button type="button" className={d.read ? 'ok' : ''} disabled={d.read} onClick={() => setHoja({ que: 'leer', modo: 'yes', dia: d.day })} aria-label={d.read ? `${fmtDay(d.day)}, leíste` : `Anotar lectura de ${fmtDay(d.day)}`}>{d.read ? '✓' : '+'}</button><small>{['D', 'L', 'M', 'M', 'J', 'V', 'S'][new Date(`${d.day}T12:00:00`).getDay()]}</small></li>)}</ol>
      <p className="d-hint left">¿Se te olvidó anotar un día? Tócalo.</p>
    </div>

    <div className="d-card">
      <h2>Tus libros</h2>
      {lista.length > 0 && <ul className="d-lec-libros">{lista.map(w => <Libro key={w.id} w={w} abrir={abrir} />)}</ul>}
      {!lista.length && <p className="d-lec-va">Agrega el libro que estás leyendo y Bambú recuerda en qué página vas.</p>}
      <button type="button" className="d-btn white wide" onClick={() => setHoja({ que: 'libro', id: null })}>Agregar libro</button>
      {terminados.length > 0 && <details className="d-ft-tips"><summary>Terminados, {terminados.length}</summary><ul className="d-lec-libros">{terminados.map(w => <Libro key={w.id} w={w} abrir={abrir} />)}</ul></details>}
    </div>

    {conBiblia && <div className="d-card d-lec-biblia">{!empezada(data, posGuardada()) ? <div className="d-bible-progress"><h3><DuoIcon name="libro" size={26} />Tu Biblia</h3><p className="d-lec-va">Dile a Bambú en qué parte vas y desde ahí sigues.</p></div> : <BibleProgressLine data={data} />}<button type="button" className="d-btn green wide" onClick={() => { setBiblia(true); window.scrollTo(0, 0) }}>{empezada(data, posGuardada()) ? 'Abrir mi Biblia' : 'Decir en qué voy'}</button></div>}

    {s.recent.length > 0 && <div className="d-card"><h2>Lo último que leíste</h2><ul className="d-read-list">{s.recent.slice(0, 4).map((r, i) => <li key={i}><span>{fmtDay(r.day)}</span><b>{r.book}</b><em>{r.minutes} min</em></li>)}</ul><button type="button" className="d-link" onClick={() => setHoja({ que: 'historial' })}>Ver todo</button></div>}

    {hoja?.que === 'leer' && <ReadSheet data={data} commit={commit} inicio={hoja.modo} dia={hoja.dia} onClose={() => setHoja(null)} onMessage={onMessage} />}
    {hoja?.que === 'libro' && <LibroHoja w={data.works.find(w => w.id === hoja.id) ?? null} commit={commit} onMessage={onMessage} onClose={() => setHoja(null)} />}
    {hoja?.que === 'historial' && <Historial data={data} onClose={() => setHoja(null)} />}
  </section>
}
