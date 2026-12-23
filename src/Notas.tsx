import { useEffect, useMemo, useRef, useState } from 'react'
import { dateKey, makeId, type AppData, type Nota } from './lib/model'
import { borrarNota, buscarNotas, fijarNota, guardarNota, tituloDe } from './lib/notas'
import { Cabecera, fmtDay } from './ui'
import { Sheet } from './Sheet'
import { haptic } from './lib/haptic'
import { DuoIcon } from './DuoIcons'

type Commit = (fn: (d: AppData) => AppData) => void

/**
 * Notas (22-dic, idea de Gael): notas sueltas de cualquier cosa. Buscar, fijar arriba, copiar y borrar con deshacer.
 * El editor guarda solo mientras escribes (cada pausa) y al cerrar.
 */
export function NotasPage({ data, commit, onMessage }: { data: AppData; commit: Commit; onMessage: (t: string, undo?: () => void) => void }) {
  const [q, setQ] = useState('')
  const [abierta, setAbierta] = useState<string | 'nueva' | null>(null)
  const notas = useMemo(() => buscarNotas(data, q), [data, q])
  const fijadas = data.notas.filter(n => n.fijada).length
  const ultima = data.notas.reduce((m, n) => Math.max(m, n.editada), 0)

  return <section className="d-page nt">
    <Cabecera className="nt-cab" eyebrow="Notas" title={data.notas.length ? `${data.notas.length} ${data.notas.length === 1 ? 'nota' : 'notas'}` : 'Tus notas'}
      text={data.notas.length ? `La última la tocaste ${fmtDay(diaLocal(ultima)).toLowerCase()}.` : 'Ideas, pendientes largos, apuntes de la escuela, lo que sea. Aquí no se pierde.'}
      datos={data.notas.length ? [
        { label: 'Notas', valor: String(data.notas.length), unidad: 'guardadas' },
        { label: 'Fijadas', valor: String(fijadas), unidad: 'arriba' },
        { label: 'Palabras', valor: palabras(data.notas).toLocaleString('es-MX'), unidad: 'escritas' },
      ] : undefined} />

    <div className="nt-barra">
      <button type="button" className="d-btn green" onClick={() => { haptic(8); setAbierta('nueva') }}><DuoIcon name="mas" size={22} />Nueva nota</button>
      {data.notas.length > 3 && <input className="d-input nt-buscar" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar en tus notas" aria-label="Buscar en tus notas" />}
    </div>

    {!data.notas.length && <p className="d-hint">Toca Nueva nota y escribe. Se guarda solo.</p>}
    {data.notas.length > 0 && !notas.length && <p className="d-hint">Ninguna nota dice "{q}".</p>}
    <ul className="nt-lista">
      {notas.map(n => <li key={n.id}>
        <button type="button" className={`nt-card ${n.fijada ? 'fijada' : ''}`} onClick={() => setAbierta(n.id)}>
          <b>{tituloDe(n)}</b>
          {resumen(n) && <span className="nt-resumen">{resumen(n)}</span>}
          <small>{n.fijada ? 'Fijada · ' : ''}{fmtDay(diaLocal(n.editada))}</small>
        </button>
      </li>)}
    </ul>

    {abierta && <Editor key={abierta} nota={abierta === 'nueva' ? undefined : data.notas.find(n => n.id === abierta)} commit={commit} onMessage={onMessage} onClose={() => setAbierta(null)} />}
  </section>
}

function Editor({ nota, commit, onMessage, onClose }: { nota?: Nota; commit: Commit; onMessage: (t: string, undo?: () => void) => void; onClose: () => void }) {
  const [titulo, setTitulo] = useState(nota?.titulo ?? '')
  const [texto, setTexto] = useState(nota?.texto ?? '')
  const id = useRef<string | undefined>(nota?.id)
  const area = useRef<HTMLTextAreaElement>(null)
  const guardar = (t = titulo, x = texto) => {
    commit(d => { const r = guardarNota(d, { titulo: t, texto: x }, id.current); id.current = r.id ?? undefined; return r.data })
  }
  // Guarda en cada pausa de escritura (700 ms), así no pierdes nada si cierras la app.
  useEffect(() => { const h = window.setTimeout(() => guardar(), 700); return () => window.clearTimeout(h) }, [titulo, texto]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const a = area.current; if (!a) return; a.style.height = 'auto'; a.style.height = `${Math.max(220, a.scrollHeight)}px` }, [texto])
  useEffect(() => { if (!nota) requestAnimationFrame(() => area.current?.focus()) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const cerrar = () => { guardar(); onClose() }
  const borrar = () => {
    const copia = id.current ? { titulo, texto, id: id.current } : null
    if (copia) {
      commit(d => borrarNota(d, copia.id))
      onMessage('Nota borrada', () => commit(d => guardarNota(d, { titulo: copia.titulo, texto: copia.texto }).data))
    }
    haptic(10); onClose()
  }
  const copiar = async () => {
    try { await navigator.clipboard.writeText([titulo.trim(), texto].filter(Boolean).join('\n\n')); haptic(6); onMessage('Nota copiada') } catch { onMessage('No se pudo copiar') }
  }
  // 22-dic (tarde): una nota que se vuelve pendiente pasa a Tareas para hoy. El título es la tarea y el texto, sus notas.
  const aTarea = () => {
    guardar()
    const lineas = texto.trim().split('\n'), tarea = (titulo.trim() || lineas[0] || '').trim().slice(0, 200)
    if (!tarea) return
    const notas = (titulo.trim() ? texto : lineas.slice(1).join('\n')).trim().slice(0, 4000)
    commit(d => ({ ...d, tasks: [{ id: `t-${makeId()}`, text: tarea, status: 'pending', minutes: 25, level: null, updatedAt: Date.now(), notes: notas, project: '', subtasks: [], dueDate: dateKey() }, ...d.tasks] }))
    haptic(10); onMessage('Lista en Tareas, para hoy. La nota se queda aquí.')
  }
  const fijar = () => { guardar(); if (id.current) { const i = id.current; commit(d => fijarNota(d, i)); haptic(8); onMessage(nota?.fijada ? 'Ya no está fijada' : 'Fijada arriba') } }
  return <Sheet title={nota ? 'Nota' : 'Nueva nota'} tall onClose={cerrar}>
    <input className="nt-titulo" value={titulo} maxLength={120} onChange={e => setTitulo(e.target.value)} placeholder="Título (opcional)" aria-label="Título" />
    <textarea ref={area} className="nt-texto" value={texto} onChange={e => setTexto(e.target.value)} placeholder="Escribe aquí" aria-label="Texto de la nota" />
    <div className="nt-acciones">
      <button type="button" className="d-btn green" onClick={cerrar}>Listo</button>
      <button type="button" className="d-btn white" onClick={copiar} disabled={!titulo.trim() && !texto.trim()}>Copiar</button>
      <button type="button" className="d-btn white" onClick={fijar} disabled={!titulo.trim() && !texto.trim()}>{nota?.fijada ? 'Desfijar' : 'Fijar'}</button>
    </div>
    {(texto.trim() || titulo.trim()) && <button type="button" className="d-link nt-tarea" onClick={aTarea}>Pasarla a Tareas, para hoy</button>}
    {(nota || texto || titulo) && <button type="button" className="d-link nt-borrar" onClick={borrar}>Borrar esta nota</button>}
  </Sheet>
}

const resumen = (n: Nota) => (n.titulo ? n.texto : n.texto.split('\n').slice(1).join('\n')).trim().slice(0, 220)
const palabras = (ns: Nota[]) => ns.reduce((s, n) => s + (`${n.titulo ?? ''} ${n.texto}`.match(/\S+/g)?.length ?? 0), 0)
function diaLocal(ms: number): string { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
