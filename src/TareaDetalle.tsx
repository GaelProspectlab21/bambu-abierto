/**
 * Notas y pasos de una tarea, en todos lados donde sale una tarea (Tareas, Hoy y el bloque de enfoque).
 *
 * - NotaPlegable: la marca chica bajo la tarea ("Nota · 1 de 3 pasos"). Cerrada por default; un toque la abre.
 * - BotonCopiar: copia título, nota y pasos sin depender de seleccionar texto (en un botón no se puede).
 * - TareaDetalle: la hoja con todo editable: texto, nota, pasos, fecha y repetir.
 *
 * Nada aquí anima ni suena: también vive dentro del bloque de enfoque.
 */
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { AppData } from './lib/model'
import type { PersonalTask } from './lib/personal'
import { Sheet } from './Sheet'
import { DiaPicker, RepetirPicker } from './DiaPicker'
import { moverTarea, repetirTarea } from './lib/tareas'
import { agregarPaso, alternarPaso, archivarTarea, copiarTexto, editarTarea, marcaDe, pasosDe, quitarPaso, textoParaCopiar, trozosDeNota, type Cambio, type Paso } from './lib/notaTarea'
import { haptic } from './lib/haptic'

type Commit = (update: (d: AppData) => AppData) => void
type Copiable = { text: string; notes?: string; subtasks?: Paso[] }

const trazo = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const IconoNota = () => <svg className="tarea-ico" viewBox="0 0 20 20" aria-hidden="true"><path {...trazo} d="M5 2.5h7l3.5 3.5v11.5H5z M12 2.5V6h3.5 M8 10h4.5 M8 13.5h4.5" /></svg>
const IconoCopiar = () => <svg className="tarea-ico" viewBox="0 0 20 20" aria-hidden="true"><rect {...trazo} x="7" y="7" width="10" height="10" rx="2.5" /><path {...trazo} d="M13 4.5v-.5A1.5 1.5 0 0 0 11.5 2.5h-7a2 2 0 0 0-2 2v7A1.5 1.5 0 0 0 4 13h.5" /></svg>
const IconoListo = () => <svg className="tarea-ico" viewBox="0 0 20 20" aria-hidden="true"><path {...trazo} d="M4 10.5l4 4 8-9" /></svg>
export const Flecha = () => <svg className="tarea-flecha" viewBox="0 0 20 20" aria-hidden="true"><path {...trazo} d="M6 8l4 4 4-4" /></svg>

/** La nota tal cual la escribieron (con sus saltos de línea) y los links tocables. */
export function NotaTexto({ nota }: { nota: string }) {
  return <p className="tarea-nota-texto">{trozosDeNota(nota).map((t, i) => t.url
    ? <a key={i} href={t.url} target="_blank" rel="noopener noreferrer">{t.texto}</a>
    : <Fragment key={i}>{t.texto}</Fragment>)}</p>
}

function PasosLista({ pasos, onAlternar, onQuitar }: { pasos: Paso[]; onAlternar: (id: string) => void; onQuitar?: (id: string) => void }) {
  return <ul className="tarea-pasos">{pasos.map(p => <li key={p.id} className={p.done ? 'on' : ''}>
    <label><input type="checkbox" checked={p.done} onChange={() => onAlternar(p.id)} /><span>{p.text}</span></label>
    {onQuitar && <button type="button" className="d-x small" aria-label={`Quitar el paso ${p.text}`} onClick={() => onQuitar(p.id)}>×</button>}
  </li>)}</ul>
}

/** La marca chica bajo la tarea. Sin nota ni pasos no se pinta nada. */
export function NotaPlegable({ tarea, commit, onEditar }: { tarea: PersonalTask; commit: Commit; onEditar?: () => void }) {
  const marca = marcaDe(tarea)
  if (!marca) return null
  const nota = (tarea.notes ?? '').trim()
  const pasos = pasosDe(tarea)
  return <details className="tarea-nota">
    <summary aria-label={`${marca} de ${tarea.text}`}><IconoNota /><span>{marca}</span><Flecha /></summary>
    <div className="tarea-nota-cuerpo">
      {nota && <NotaTexto nota={nota} />}
      {pasos.length > 0 && <PasosLista pasos={pasos} onAlternar={id => { haptic(8); commit(d => alternarPaso(d, tarea.id, id)) }} />}
      {onEditar && <button type="button" className="d-link tarea-editar" onClick={onEditar}>Editar</button>}
    </div>
  </details>
}

/** Copia título, nota y pasos. ancho: botón con texto (en la hoja); si no, solo el ícono al lado de la tarea. */
export function BotonCopiar({ tarea, ancho = false }: { tarea: Copiable; ancho?: boolean }) {
  const [hecho, setHecho] = useState<boolean | null>(null)
  useEffect(() => {
    if (hecho === null) return
    const t = window.setTimeout(() => setHecho(null), 1600)
    return () => window.clearTimeout(t)
  }, [hecho])
  async function copiar() {
    const ok = await copiarTexto(textoParaCopiar(tarea))
    haptic(8)
    setHecho(ok)
  }
  const aviso = hecho ? 'Copiada' : hecho === false ? 'No se pudo copiar' : ''
  return <button type="button" className={ancho ? `d-btn white small tarea-copiar-ancho ${hecho ? 'on' : ''}` : `d-x small tarea-copiar ${hecho ? 'on' : ''}`}
    aria-label={ancho ? undefined : aviso || `Copiar ${tarea.text}`} onClick={() => void copiar()}>
    {hecho ? <IconoListo /> : <IconoCopiar />}{ancho && <span>{aviso || 'Copiar'}</span>}
    {!ancho && <span className="sr-only" role="status">{aviso}</span>}
  </button>
}

/** Crece con lo que escribes: una nota larga se lee completa sin scroll adentro del cuadro. */
function useCrece(ref: RefObject<HTMLTextAreaElement | null>, valor: string) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 4}px`
  }, [ref, valor])
}

type DetalleProps = { id: string; data: AppData; commit: Commit; today: string; onClose: () => void; onFocus?: (t: { id: string; text: string }) => void; quieta?: boolean }

/**
 * La hoja de la tarea. El texto y la nota se guardan al salir del cuadro o al cerrar, nunca en cada letra
 * (cada guardado escribe todo en el teléfono). Solo se guarda lo que tú cambiaste: si la nota cambió en la
 * otra compu mientras la hoja estaba abierta y no la tocaste, se actualiza sola en vez de pisarla.
 */
export function TareaDetalle({ id, data, commit, today, onClose, onFocus, quieta }: DetalleProps) {
  const t = data.tasks.find(x => x.id === id && x.status !== 'archived')
  const [texto, setTexto] = useState(t?.text ?? '')
  const [nota, setNota] = useState(t?.notes ?? '')
  const [paso, setPaso] = useState('')
  const base = useRef({ text: t?.text ?? '', notes: t?.notes ?? '' })
  const tituloRef = useRef<HTMLTextAreaElement>(null), notaRef = useRef<HTMLTextAreaElement>(null)
  useCrece(tituloRef, texto)
  useCrece(notaRef, nota)
  useEffect(() => {
    if (!t) return
    if (texto === base.current.text) setTexto(t.text)
    if (nota === base.current.notes) setNota(t.notes ?? '')
    base.current = { text: t.text, notes: t.notes ?? '' }
  }, [t?.text, t?.notes]) // eslint-disable-line react-hooks/exhaustive-deps

  function guardar() {
    const cambio: Cambio = {}
    if (texto.trim() && texto.trim() !== base.current.text) cambio.text = texto
    if (nota !== base.current.notes) cambio.notes = nota
    if (cambio.text !== undefined || cambio.notes !== undefined) commit(d => editarTarea(d, id, cambio))
  }
  function cerrar() { guardar(); onClose() }

  if (!t) return <Sheet title="Tarea" onClose={onClose} quieta={quieta}><p className="d-hint left">Esta tarea ya no está en tu lista.</p></Sheet>
  const pasos = pasosDe(t)
  const links = trozosDeNota(nota).filter(x => x.url)
  return <Sheet title="Tarea" onClose={cerrar} quieta={quieta}>
    <div className="tarea-detalle">
      <textarea ref={tituloRef} className="d-input tarea-titulo" rows={1} value={texto} maxLength={200} aria-label="Texto de la tarea" enterKeyHint="done"
        onChange={e => setTexto(e.target.value.replace(/\n/g, ' '))} onBlur={guardar}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} />

      <label className="fb-label" htmlFor={`nota-${id}`}>Nota</label>
      <textarea ref={notaRef} id={`nota-${id}`} className="d-input tarea-nota-campo" rows={3} value={nota} maxLength={4000}
        placeholder="De qué se trata, links, lo que necesitas para hacerla" onChange={e => setNota(e.target.value)} onBlur={guardar} />
      {links.length > 0 && <div className="tarea-links">{links.map((l, i) => <a key={i} className="d-btn white small" href={l.url} target="_blank" rel="noopener noreferrer"><b>Abrir</b><span>{l.texto.replace(/^https?:\/\/(www\.)?/i, '')}</span></a>)}</div>}

      <div className="fb-label">Pasos</div>
      {pasos.length > 0 && <PasosLista pasos={pasos} onAlternar={pid => { haptic(8); commit(d => alternarPaso(d, id, pid)) }} onQuitar={pid => commit(d => quitarPaso(d, id, pid))} />}
      <form className="fb-add" onSubmit={e => { e.preventDefault(); if (paso.trim()) { commit(d => agregarPaso(d, id, paso)); setPaso('') } }}>
        <input className="d-input" value={paso} maxLength={200} onChange={e => setPaso(e.target.value)} placeholder={pasos.length ? 'Otro paso' : 'Agregar un paso'} aria-label="Agregar un paso" enterKeyHint="done" />
        {paso.trim() && <button type="submit" className="d-btn white">Agregar</button>}
      </form>

      <div className="fb-label">Cuándo</div>
      <DiaPicker today={today} value={t.dueDate} sinFecha={!t.repite} onPick={day => commit(d => moverTarea(d, id, day))}>
        <RepetirPicker value={t.repite} onPick={cada => commit(d => repetirTarea(d, id, cada, today))} />
      </DiaPicker>

      <div className="tarea-acciones">
        <BotonCopiar tarea={{ text: texto.trim() || t.text, notes: nota, subtasks: pasos }} ancho />
        {onFocus && <button type="button" className="d-btn white small" onClick={() => { guardar(); onClose(); onFocus({ id, text: texto.trim() || t.text }) }}>Enfocarme en esta</button>}
        <button type="button" className="d-btn white small tarea-borrar" onClick={() => { onClose(); commit(d => archivarTarea(d, id)) }}>Borrar</button>
      </div>
    </div>
  </Sheet>
}
