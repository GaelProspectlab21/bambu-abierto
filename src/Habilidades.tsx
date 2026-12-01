import { useEffect, useRef, useState } from 'react'
import { dateKey, makeId, type AppData } from './lib/model'
import { HABILIDADES, faseDe, intervalo, moverPaso, pasoDe, type Habilidad } from './lib/habilidades'
import { Sheet } from './Sheet'
import { Plegable } from './Plegable'
import { playSound } from './lib/sounds'
import { chime } from './ui'
import { haptic } from './lib/haptic'
import { reward } from './juice'

type Commit = (update: (d: AppData) => AppData) => void

/** Una caña con un nudo por paso: los llenos son los que ya lograste. Crece por nudos, como todo en Bambú. */
function Nudos({ total, hechos }: { total: number; hechos: number }) {
  return <span className="hab-nudos" role="img" aria-label={`Paso ${hechos + 1} de ${total}`}>
    {Array.from({ length: total }, (_, i) => <i key={i} className={i < hechos ? 'lleno' : i === hechos ? 'ahora' : ''} />)}
  </span>
}

/**
 * v14 · Habilidades (Ricardo + voto de Gael). Escaleras para principiantes con guía por paso y la práctica
 * por intentos de Ricardo. Subir de paso es decisión tuya, cuando ya sale con técnica.
 */
export function HabilidadesCard({ data, commit, onMessage }: { data: AppData; commit: Commit; onMessage: (t: string, undo?: () => void) => void }) {
  const [abierta, setAbierta] = useState<Habilidad | null>(null)
  const niveles = data.settings.habilidades
  const empezadas = HABILIDADES.filter(h => niveles?.[h.id] !== undefined)
  const resumen = empezadas.length ? empezadas.slice(0, 2).map(h => `${h.nombre}: paso ${pasoDe(niveles, h) + 1} de ${h.pasos.length}`).join(' · ') : 'Seis escaleras desde cero, paso por paso'
  return <Plegable className="hab-card" titulo="Habilidades" resumen={resumen}>
    <p className="d-hint left">Desde cero, paso por paso. Cada nudo es un paso que ya te sale con técnica.</p>
    <div className="hab-lista crece-nudos">{HABILIDADES.map(h => {
      const i = pasoDe(niveles, h)
      return <button key={h.id} type="button" className="hab-fila" onClick={() => setAbierta(h)}>
        <span><b>{h.nombre}</b><small>{niveles?.[h.id] === undefined ? 'Sin empezar' : h.pasos[i].nombre}</small></span>
        <Nudos total={h.pasos.length} hechos={niveles?.[h.id] === undefined ? 0 : i} />
      </button>
    })}</div>
    {abierta && <HabilidadSheet h={abierta} data={data} commit={commit} onMessage={onMessage} onClose={() => setAbierta(null)} />}
  </Plegable>
}

function HabilidadSheet({ h, data, commit, onMessage, onClose }: { h: Habilidad; data: AppData; commit: Commit; onMessage: (t: string, undo?: () => void) => void; onClose: () => void }) {
  const niveles = data.settings.habilidades
  const i = pasoDe(niveles, h)
  const paso = h.pasos[i]
  const [practica, setPractica] = useState(false)
  const subir = (delta: 1 | -1, el?: HTMLElement) => {
    commit(d => ({ ...d, settings: { ...d.settings, habilidades: moverPaso(d.settings.habilidades, h, delta) } }))
    if (delta === 1) { if (el) reward(el); playSound('achieve'); haptic(); onMessage(`Nuevo paso: ${h.pasos[Math.min(h.pasos.length - 1, i + 1)].nombre}.`) }
  }
  const empezar = () => { if (niveles?.[h.id] === undefined) commit(d => ({ ...d, settings: { ...d.settings, habilidades: { ...(d.settings.habilidades ?? {}), [h.id]: 0 } } })) }
  return <Sheet title={h.nombre} onClose={onClose} tall>
    <p className="d-hint left">{h.para}.</p>
    <ol className="hab-escalera">{h.pasos.map((p, k) => <li key={p.nombre} className={k < i ? 'hecho' : k === i ? 'ahora' : ''}><b>{p.nombre}</b><small>{p.meta}</small></li>)}</ol>
    <div className="d-card hab-paso crece" key={i}>
      <span className="eyebrow">PASO {i + 1} DE {h.pasos.length}</span>
      <h3>{paso.nombre} · {paso.meta}</h3>
      <p className="hab-como-titulo">¿Cómo se hace?</p>
      <ol className="hab-como">{paso.como.map(t => <li key={t}>{t}</li>)}</ol>
      <p className="hab-listo"><b>Pasas al siguiente cuando:</b> {paso.listo}</p>
    </div>
    {practica ? <Practica onFin={(seg) => {
      setPractica(false)
      const min = Math.max(1, Math.round(seg / 60))
      commit(d => ({ ...d, activities: [...d.activities, { id: makeId(), day: dateKey(), kind: 'other', minutes: min, note: `Habilidad: ${h.nombre}, ${paso.nombre}` }] }))
      onMessage(`Práctica guardada: ${h.nombre}, ${min} min.`)
    }} />
      : <div className="hab-acciones">
        {paso.intentos && <button type="button" className="d-btn green wide" onClick={() => { empezar(); setPractica(true) }}>Practicar por intentos</button>}
        {i < h.pasos.length - 1 && <button type="button" className={`d-btn ${paso.intentos ? 'white' : 'green'} wide`} onClick={e => { empezar(); subir(1, e.currentTarget) }}>Ya me sale, siguiente paso</button>}
        {i === h.pasos.length - 1 && <p className="d-hint">Es el último paso. Ahora hazlo más largo o más limpio.</p>}
        {niveles?.[h.id] === undefined && !paso.intentos && <button type="button" className="d-link" onClick={empezar}>Empezar aquí</button>}
        {i > 0 && <button type="button" className="d-link" onClick={() => subir(-1)}>No me sale con técnica, bajar un paso</button>}
      </div>}
  </Sheet>
}

/** El reloj de intentos: 5 de 30 s arriba con 30 s de descanso. Suena y vibra en cada cambio. */
function Practica({ onFin }: { onFin: (segundos: number) => void }) {
  const iv = intervalo(5)
  const [inicio] = useState(() => Date.now())
  const [ahora, setAhora] = useState(Date.now())
  const previa = useRef('')
  const seg = (ahora - inicio) / 1000
  const f = faseDe(iv, seg)
  useEffect(() => { const t = window.setInterval(() => setAhora(Date.now()), 250); return () => window.clearInterval(t) }, [])
  useEffect(() => {
    const clave = `${f.fase}${f.intento}`
    if (previa.current && previa.current !== clave) { haptic(); if (f.fase === 'arriba') playSound('complete'); else chime() }
    previa.current = clave
    if (f.fase === 'fin') onFin(iv.total)
  }, [f.fase, f.intento]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={`hab-reloj ${f.fase}`} role="timer" aria-live="polite">
    <span>{f.fase === 'arriba' ? 'Arriba' : 'Descansa'} · intento {f.intento} de {iv.intentos}</span>
    <b>{Math.ceil(f.quedan)}</b>
    <span className="fin-pista"><i style={{ width: `${(1 - f.quedan / (f.dura || 1)) * 100}%`, animation: 'none' }} /></span>
    <button type="button" className="d-link" onClick={() => onFin(seg)}>Terminar ya</button>
  </div>
}
