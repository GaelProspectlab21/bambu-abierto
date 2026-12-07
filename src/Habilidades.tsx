import { useEffect, useRef, useState } from 'react'
import { dateKey, makeId, type AppData } from './lib/model'
import { HABILIDADES, faseDe, intervalo, moverPaso, notaPractica, pasoDe, planDe, ponerPaso, practicasDe, type Habilidad, type Intervalo, type PlanPaso } from './lib/habilidades'
import { imageOf } from './lib/exercises'
import { Sheet } from './Sheet'
import { Plegable } from './Plegable'
import { playSound } from './lib/sounds'
import { chime, MoveImage } from './ui'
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
      const hoy = practicasDe(data.activities, h).ultima === dateKey()
      return <button key={h.id} type="button" className="hab-fila" onClick={() => setAbierta(h)}>
        <span><b>{h.nombre}</b><small>{niveles?.[h.id] === undefined ? 'Sin empezar' : h.pasos[i].nombre}{hoy ? ' · practicaste hoy' : ''}</small></span>
        <Nudos total={h.pasos.length} hechos={niveles?.[h.id] === undefined ? 0 : i} />
      </button>
    })}</div>
    {abierta && <HabilidadSheet h={abierta} data={data} commit={commit} onMessage={onMessage} onClose={() => setAbierta(null)} />}
  </Plegable>
}

function HabilidadSheet({ h, data, commit, onMessage, onClose }: { h: Habilidad; data: AppData; commit: Commit; onMessage: (t: string, undo?: () => void) => void; onClose: () => void }) {
  const niveles = data.settings.habilidades
  const empezado = niveles?.[h.id] !== undefined
  const i = pasoDe(niveles, h)
  // El paso que estás viendo: el tuyo al abrir; tocar la escalera enseña cualquier otro sin moverte de paso.
  const [visto, setVisto] = useState(i)
  const k = Math.min(visto, h.pasos.length - 1)
  const paso = h.pasos[k]
  const propio = k === i
  const ref = imageOf(paso.img)
  const plan = planDe(paso.meta)
  const hist = practicasDe(data.activities, h)
  const tarjeta = useRef<HTMLDivElement>(null)
  const [practica, setPractica] = useState(false)
  const ver = (n: number) => {
    setVisto(n); setPractica(false)
    requestAnimationFrame(() => tarjeta.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }
  const subir = (delta: 1 | -1, el?: HTMLElement) => {
    commit(d => ({ ...d, settings: { ...d.settings, habilidades: moverPaso(d.settings.habilidades, h, delta) } }))
    setVisto(Math.max(0, Math.min(h.pasos.length - 1, i + delta)))
    if (delta === 1) { if (el) reward(el); playSound('achieve'); haptic(); onMessage(`Nuevo paso: ${h.pasos[Math.min(h.pasos.length - 1, i + 1)].nombre}.`) }
  }
  const brincar = (el: HTMLElement) => {
    commit(d => ({ ...d, settings: { ...d.settings, habilidades: ponerPaso(d.settings.habilidades, h, k) } }))
    if (k > i) { reward(el); playSound('achieve'); haptic() }
    onMessage(`Ahora vas en el paso ${k + 1}: ${paso.nombre}.`)
  }
  const empezar = () => { if (!empezado) commit(d => ({ ...d, settings: { ...d.settings, habilidades: { ...(d.settings.habilidades ?? {}), [h.id]: 0 } } })) }
  const terminar = (seg: number) => {
    setPractica(false)
    if (seg < 15) return // "Terminar ya" al arrancar no cuenta como práctica
    const min = Math.max(1, Math.round(seg / 60))
    commit(d => ({ ...d, activities: [...d.activities, { id: makeId(), day: dateKey(), kind: 'other', minutes: min, note: notaPractica(h, paso) }] }))
    onMessage(`Guardé tu práctica de ${h.nombre}: ${min} min.`)
  }
  return <Sheet title={h.nombre} onClose={onClose} tall>
    <p className="d-hint left">{h.para}.</p>
    {hist.veces > 0 && hist.ultima && <p className="hab-historial">Practicaste {hist.veces} {hist.veces === 1 ? 'vez' : 'veces'}. La última, {hace(hist.ultima, dateKey())}.</p>}
    <ol className="hab-escalera">{h.pasos.map((p, n) => <li key={p.nombre} className={`${n < i ? 'hecho' : n === i ? 'ahora' : ''}${n === k ? ' visto' : ''}`}>
      <button type="button" onClick={() => ver(n)} aria-current={n === k ? 'step' : undefined}><b>{p.nombre}</b><small>{p.meta}</small></button>
    </li>)}</ol>
    <div className="d-card hab-paso crece" key={k} ref={tarjeta}>
      <span className="eyebrow">PASO {k + 1} DE {h.pasos.length}{!propio && empezado ? ` · TÚ VAS EN EL ${i + 1}` : ''}</span>
      <h3>{paso.nombre} · {paso.meta}</h3>
      {ref && <MoveImage start={ref.start} end={ref.end} alt={paso.nombre} similar={paso.parecido ?? ref.similar} drawn={ref.drawn} />}
      <p className="hab-como-titulo">¿Cómo se hace?</p>
      <ol className="hab-como">{paso.como.map(t => <li key={t}>{t}</li>)}</ol>
      <p className="hab-listo"><b>Pasas al siguiente cuando:</b> {paso.listo}</p>
    </div>
    {practica ? (plan.segundos
      ? <Practica iv={intervalo(plan.veces, plan.cuanto, paso.intentos ? 30 : 45)} cada={paso.intentos ? 'intento' : 'serie'} onFin={terminar} />
      : <Series plan={plan} onFin={terminar} />)
      : <div className="hab-acciones">
        <button type="button" className="d-btn green wide" onClick={() => { if (propio) empezar(); setPractica(true) }}>{paso.intentos ? 'Practicar por intentos' : 'Practicar este paso'}</button>
        {propio && k < h.pasos.length - 1 && <button type="button" className="d-btn white wide" onClick={e => { empezar(); subir(1, e.currentTarget) }}>Ya me sale, siguiente paso</button>}
        {propio && k === h.pasos.length - 1 && <p className="d-hint">Es el último paso. Ahora hazlo más largo o más limpio.</p>}
        {!propio && <button type="button" className="d-btn white wide" onClick={e => brincar(e.currentTarget)}>{k > i ? 'Empezar en este paso' : 'Regresar a este paso'}</button>}
        {!propio && <button type="button" className="d-link" onClick={() => ver(i)}>{empezado ? 'Ver mi paso' : 'Ver el primer paso'}</button>}
        {propio && !empezado && <button type="button" className="d-link" onClick={empezar}>Empezar aquí</button>}
        {propio && i > 0 && <button type="button" className="d-link" onClick={() => subir(-1)}>No me sale con técnica, bajar un paso</button>}
      </div>}
  </Sheet>
}

/** "hoy", "ayer" o "hace N días" entre dos claves de día (AAAA-MM-DD). */
function hace(dia: string, hoy: string): string {
  const n = Math.round((Date.parse(hoy) - Date.parse(dia)) / 864e5)
  return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`
}

/** Series por repeticiones: haces la serie, tocas "Serie hecha" y corre un minuto de descanso. */
const DESCANSO_SERIE = 60
function Series({ plan, onFin }: { plan: PlanPaso; onFin: (segundos: number) => void }) {
  const [inicio] = useState(() => Date.now())
  const [hechas, setHechas] = useState(0)
  const [hasta, setHasta] = useState(0)
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    if (!hasta) return
    const t = window.setInterval(() => setAhora(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [hasta])
  const quedan = hasta ? Math.max(0, Math.ceil((hasta - ahora) / 1000)) : 0
  useEffect(() => { if (hasta && quedan === 0) { setHasta(0); haptic(); playSound('complete') } }, [hasta, quedan])
  const hecha = () => {
    const n = hechas + 1
    setHechas(n); haptic(10)
    if (n >= plan.veces) { onFin((Date.now() - inicio) / 1000); return }
    chime(); setAhora(Date.now()); setHasta(Date.now() + DESCANSO_SERIE * 1000)
  }
  return <div className={`hab-reloj ${hasta ? 'descanso' : 'arriba'}`} role="timer" aria-live="polite">
    <span>{hasta ? `Descansa · luego la serie ${hechas + 1} de ${plan.veces}` : `Serie ${hechas + 1} de ${plan.veces}`}</span>
    <b>{hasta ? quedan : plan.cuanto}</b>
    <small className="hab-unidad">{hasta ? 'segundos' : `repeticiones${plan.lado ? ` por ${plan.lado}` : ''}`}</small>
    {hasta ? <button type="button" className="d-btn white wide" onClick={() => setHasta(0)}>Ya descansé</button>
      : <button type="button" className="d-btn green wide" onClick={hecha}>Serie hecha</button>}
    <button type="button" className="d-link" onClick={() => onFin((Date.now() - inicio) / 1000)}>Terminar ya</button>
  </div>
}

/** El reloj de aguantar: series o intentos con descanso entre uno y otro. Suena y vibra en cada cambio. */
function Practica({ iv, cada, onFin }: { iv: Intervalo; cada: 'intento' | 'serie'; onFin: (segundos: number) => void }) {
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
    <span>{f.fase === 'arriba' ? (cada === 'intento' ? 'Arriba' : 'Aguanta') : 'Descansa'} · {cada} {f.intento} de {iv.intentos}</span>
    <b>{Math.ceil(f.quedan)}</b>
    <span className="fin-pista"><i style={{ width: `${(1 - f.quedan / (f.dura || 1)) * 100}%`, animation: 'none' }} /></span>
    <button type="button" className="d-link" onClick={() => onFin(seg)}>Terminar ya</button>
  </div>
}
