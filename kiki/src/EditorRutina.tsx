import { useEffect, useRef, useState } from 'react'
import type { Routine, RoutineItem, RoutineKind, TrainPlan } from './lib/model'
import { bloquesDe, CATALOG, label, newItem, roundsOf, WEEK_DAYS } from './lib/rutina'
import { minutosDe } from './lib/armar'
import { sinAcentos } from './lib/musculoNombre'
import { conRondas, conSitio, mover, type Sitio } from './lib/editarRutina'
import { haptic } from './lib/haptic'
import { Sheet } from './Sheet'

const SITIOS: [Sitio, string, string][] = [['before', 'Antes', 'Antes de las rondas'], ['', 'Rondas', 'En las rondas'], ['after', 'Al final', 'Al final']]
const TIPOS: [RoutineKind, string][] = [['reps', 'Reps'], ['seconds', 'Segundos'], ['free', 'Solo marcar']]
const GRUPOS = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Antebrazo', 'Abdomen', 'Piernas', 'Cardio', 'Movilidad']
const JUNTAR: Record<string, string> = { 'Cardio intenso': 'Cardio', WOD: 'Cardio', Obligatorio: 'Movilidad' }
const grupoDe = (c: (typeof CATALOG)[number]) => JUNTAR[c[3]] ?? c[3]
const veces = (n: number) => `${n} ${n === 1 ? 'ronda' : 'rondas'}`

function Pasos({ titulo, valor, min, max, paso = 1, onCambia }: { titulo: string; valor: number; min: number; max: number; paso?: number; onCambia: (n: number) => void }) {
  const [texto, setTexto] = useState<string | null>(null)
  const pon = (n: number) => { haptic(6); setTexto(null); onCambia(Math.max(min, Math.min(max, n))) }
  return <div className="d-er-pasos"><b>{titulo}</b><span>
    <button type="button" onClick={() => pon(valor - paso)} disabled={valor <= min} aria-label={`Menos ${titulo.toLowerCase()}`}>−</button>
    <input type="number" inputMode="numeric" min={min} max={max} value={texto ?? valor} onFocus={e => e.target.select()} onBlur={() => setTexto(null)} onChange={e => { setTexto(e.target.value); if (e.target.value !== '') onCambia(Math.max(min, Math.min(max, Math.round(Number(e.target.value)) || min))) }} aria-label={titulo} />
    <button type="button" onClick={() => pon(valor + paso)} disabled={valor >= max} aria-label={`Más ${titulo.toLowerCase()}`}>+</button>
  </span></div>
}

function Agregar({ onElegir, onClose }: { onElegir: (it: RoutineItem) => void; onClose: () => void }) {
  const [busca, setBusca] = useState(''), [grupo, setGrupo] = useState(GRUPOS[0])
  const q = sinAcentos(busca.trim().toLowerCase()), salen = CATALOG.filter(c => q ? sinAcentos(c[0].toLowerCase()).includes(q) : grupoDe(c) === grupo)
  const exacto = CATALOG.some(c => sinAcentos(c[0].toLowerCase()) === q)
  return <Sheet title="Agregar ejercicio" onClose={onClose} tall>
    <input className="d-input" value={busca} maxLength={80} onChange={e => setBusca(e.target.value)} placeholder="Busca o escribe uno tuyo" aria-label="Buscar ejercicio" />
    {!q && <div className="d-er-grupos" role="group" aria-label="Músculo">{GRUPOS.map(g => <button key={g} type="button" className={g === grupo ? 'on' : ''} aria-pressed={g === grupo} onClick={() => setGrupo(g)}>{g}</button>)}</div>}
    <ul className="d-er-catalogo">
      {q && !exacto && <li><button type="button" onClick={() => onElegir(newItem(busca.trim(), 'reps', 10))}><b>Agregar “{busca.trim()}”</b><i aria-hidden="true">+</i></button></li>}
      {salen.map(c => <li key={c[0]}><button type="button" onClick={() => onElegir({ ...newItem(c[0], c[1], c[2]), ...(c[4] ? { sides: true } : {}), ...(c[3] === 'Obligatorio' || c[3] === 'Cardio intenso' ? { when: 'after' as const } : {}) })}><b>{c[0]}</b><i aria-hidden="true">+</i></button></li>)}
    </ul>
  </Sheet>
}

export function EditorRutina({ plan, day, onSave, onCancel }: { plan: TrainPlan; day: number; onSave: (p: TrainPlan) => void; onCancel: () => void }) {
  const [rt, setRt] = useState<Routine | null>(() => plan.week[day] ? structuredClone(plan.week[day]) : null)
  const [abierto, setAbierto] = useState<string | null>(null), [detalle, setDetalle] = useState(false), [masDia, setMasDia] = useState(false), [agregar, setAgregar] = useState(false)
  const [quitado, setQuitado] = useState<{ item: RoutineItem; en: number } | null>(null)
  const [inicial] = useState(() => JSON.stringify(plan.week[day] ?? null)), cambio = JSON.stringify(rt) !== inicial
  const lista = useRef<HTMLDivElement>(null)
  useEffect(() => { lista.current?.scrollIntoView({ block: 'start' }) }, [])
  useEffect(() => { if (abierto) lista.current?.querySelector('.d-er-item.abierto')?.scrollIntoView({ block: detalle ? 'start' : 'nearest', behavior: 'smooth' }) }, [abierto, detalle])

  const cambia = (id: string, f: (it: RoutineItem) => RoutineItem) => setRt(r => r && { ...r, items: r.items.map(it => it.id === id ? f(it) : it) })
  const abre = (id: string) => { haptic(8); setDetalle(false); setAbierto(a => a === id ? null : id) }
  const quita = (it: RoutineItem) => { haptic(12); setQuitado({ item: it, en: rt!.items.indexOf(it) }); setAbierto(null); setRt({ ...rt!, items: rt!.items.filter(x => x.id !== it.id) }) }
  const pone = (it: RoutineItem) => { haptic(10); setRt(r => r && { ...r, items: [...r.items.filter(x => x.when !== 'after'), ...(it.when ? [] : [it]), ...r.items.filter(x => x.when === 'after'), ...(it.when ? [it] : [])] }); setAgregar(false); setQuitado(null); setDetalle(false); setAbierto(it.id) }
  const cancela = () => { if (!cambio || window.confirm('¿Salir sin guardar tus cambios?')) onCancel() }
  const guarda = () => onSave({ ...plan, week: plan.week.map((x, i) => i === day ? (rt && rt.items.length ? { ...rt, title: rt.title.trim() || 'Rutina', items: rt.items.map(it => ({ ...it, name: it.name.trim() || 'Ejercicio' })) } : null) : x) })
  const bloque = bloquesDe(rt)[0]

  return <div className="d-card d-editor" ref={lista}>
    <div className="d-er-cabeza"><h2>{WEEK_DAYS[day]}</h2>{rt && <b>{rt.title}</b>}{rt && rt.items.length > 0 && <small>{rt.items.length} {rt.items.length === 1 ? 'ejercicio' : 'ejercicios'} · unos {minutosDe(rt, plan.restSeconds)} min</small>}</div>
    {!rt ? <><p className="d-hint left">Día de descanso.</p><button type="button" className="d-btn blue wide" onClick={() => setRt({ title: 'Rutina', rounds: 3, items: [] })}>Poner rutina</button></> : <>
      <Pasos titulo="Rondas" valor={rt.rounds} min={1} max={5} onCambia={n => setRt({ ...rt, rounds: n })} />
      {SITIOS.map(([sitio, , titulo]) => {
        const suyos = rt.items.filter(i => (i.when ?? '') === sitio)
        return suyos.length > 0 && <section key={sitio} className="d-er-grupo" aria-label={titulo}>
          <h3>{titulo}</h3>
          <ul>{suyos.map((it, k) => {
            const esta = abierto === it.id, n = roundsOf(rt, it)
            return <li key={it.id} className={`d-er-item ${esta ? 'abierto' : ''}`}>
              <button type="button" className="d-er-fila" aria-expanded={esta} onClick={() => abre(it.id)}>
                <span><b>{it.name || 'Ejercicio'}</b><small>{label(it)} · {veces(n)}{bloque?.nombres.includes(it.name) && !it.when ? ' · handstand' : ''}</small></span>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
              </button>
              {esta && <div className="d-er-cuerpo">
                {it.kind !== 'free' && <Pasos titulo={it.kind === 'seconds' ? 'Segundos' : 'Reps'} valor={it.target} min={it.kind === 'seconds' ? 1 : 0} max={3600} paso={it.kind === 'seconds' ? 5 : 1} onCambia={t => cambia(it.id, x => ({ ...x, target: t }))} />}
                <Pasos titulo="Rondas" valor={n} min={1} max={6} onCambia={v => cambia(it.id, x => conRondas(rt, x, v))} />
                <div className="d-er-mandos">
                  <button type="button" disabled={k === 0} onClick={() => { haptic(6); setRt(mover(rt, it.id, -1)) }}>↑ Subir</button>
                  <button type="button" disabled={k === suyos.length - 1} onClick={() => { haptic(6); setRt(mover(rt, it.id, 1)) }}>↓ Bajar</button>
                  <button type="button" className="quitar" onClick={() => quita(it)}>Quitar</button>
                </div>
                {!detalle ? <button type="button" className="d-link" onClick={() => setDetalle(true)}>Más opciones</button> : <>
                  <label className="d-field">Nombre<input className="d-input" value={it.name} maxLength={80} onChange={e => cambia(it.id, x => ({ ...x, name: e.target.value }))} /></label>
                  <div className="d-field">Se mide en<div className="d-seg">{TIPOS.map(([t, l]) => <button key={t} type="button" className={it.kind === t ? 'on' : ''} aria-pressed={it.kind === t} onClick={() => cambia(it.id, x => ({ ...x, kind: t }))}>{l}</button>)}</div></div>
                  <div className="d-field">Cuándo va<div className="d-seg">{SITIOS.map(([s, l]) => <button key={s} type="button" className={sitio === s ? 'on' : ''} aria-pressed={sitio === s} onClick={() => cambia(it.id, x => conSitio(rt, x, s))}>{l}</button>)}</div></div>
                  <div className="d-field">Lados<div className="d-seg">{([[false, 'Normal'], [true, 'Por lado']] as const).map(([s, l]) => <button key={l} type="button" className={!!it.sides === s ? 'on' : ''} aria-pressed={!!it.sides === s} onClick={() => cambia(it.id, x => ({ ...x, sides: s || undefined }))}>{l}</button>)}</div></div>
                </>}
              </div>}
            </li>
          })}</ul>
        </section>
      })}
      {quitado && <p className="d-er-quitado" role="status"><span>Quitaste <b>{quitado.item.name}</b></span><button type="button" className="d-link" onClick={() => { setRt({ ...rt, items: [...rt.items.slice(0, quitado.en), quitado.item, ...rt.items.slice(quitado.en)] }); setQuitado(null) }}>Deshacer</button></p>}
      <button type="button" className="d-btn blue wide" onClick={() => setAgregar(true)}>Agregar ejercicio</button>
      {!masDia ? <button type="button" className="d-link" onClick={() => setMasDia(true)}>Cambiar nombre, copiar o descansar</button> : <>
      <label className="d-field">Nombre de la rutina<input className="d-input" value={rt.title} maxLength={80} onChange={e => setRt({ ...rt, title: e.target.value })} /></label>
      <label className="d-field">Copiar de otro día<select className="d-input" value="" onChange={e => { const src = plan.week[Number(e.target.value)]; if (src) { setQuitado(null); setAbierto(null); setRt(structuredClone({ ...src, items: src.items.map(it => ({ ...it, id: newItem(it.name, it.kind, it.target).id })) })) } }}>
        <option value="">Elegir día</option>{WEEK_DAYS.map((d, i) => i !== day && plan.week[i] ? <option key={i} value={i}>{d}: {plan.week[i]!.title}</option> : null)}
      </select></label>
      <button type="button" className="d-link gris" onClick={() => { setQuitado(null); setAbierto(null); setRt(null) }}>Hacerlo descanso</button></>}
    </>}
    <div className="d-row2 d-er-pie">
      <button type="button" className="d-btn white" onClick={cancela}>Cancelar</button>
      <button type="button" className="d-btn green" onClick={guarda}>Guardar</button>
    </div>
    {agregar && <Agregar onElegir={pone} onClose={() => setAgregar(false)} />}
  </div>
}
