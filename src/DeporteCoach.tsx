import { useState } from 'react'
import { DuoIcon } from './DuoIcons'
import { DeporteSheet } from './DeporteSheet'
import { Sello } from './Sello'
import { haptic } from './lib/haptic'
import { muscleLabel, type Muscle } from './lib/exercises'
import { agujetasPorPreguntar, INTENSIDADES, lista, nombreDeporte } from './lib/deportes'
import { shift } from './lib/coach'
import { selloActividad } from './lib/sello'
import { dateKey, type Activity, type AppData, type Checkin } from './lib/model'
import type { Commit } from './TrainingParts'

type OnMessage = (t: string, undo?: () => void) => void
const esFuera = (a: Activity) => !!a.deporte || a.id.startsWith('deporte:')
const nombre = (a: Activity) => a.kind === 'football' ? 'Fútbol' : nombreDeporte(a)

/**
 * 4-dic: el coach no tenía dónde anotar un deporte. Gael escala, al día siguiente no completa la rutina por las
 * agujetas y la app lo veía como un día perdido. Aquí registra lo de hoy o lo de ayer y ve lo que ya anotó.
 */
export function DeporteCoach({ data, commit, onMessage }: { data: AppData; commit: Commit; onMessage: OnMessage }) {
  const today = dateKey(), ayer = shift(today, -1)
  const [abierta, setAbierta] = useState(false)
  const hechos = data.activities.filter(a => (a.day === today || a.day === ayer) && esFuera(a)).sort((a, b) => b.day.localeCompare(a.day))
  const borrar = (a: Activity) => {
    commit(d => ({ ...d, activities: d.activities.filter(x => x.id !== a.id) }))
    onMessage(`${nombre(a)} borrado.`, () => commit(d => d.activities.some(x => x.id === a.id) ? d : { ...d, activities: [...d.activities, a] }))
  }
  return <div className="d-deporte-hoy">
    {abierta && <DeporteSheet data={data} commit={commit} onClose={() => setAbierta(false)} onMessage={onMessage} />}
    {hechos.length > 0 && <div className="d-card">
      <div className="d-card-head"><h2>Fuera del plan</h2><DuoIcon name="trofeo" size={34} /></div>
      <ul className="d-deporte-hechos">{hechos.map(a => <li key={a.id}>
        <span><b>{nombre(a)}<Sello tipo={selloActividad(a)} /></b><small>{a.day === today ? 'Hoy' : 'Ayer'} · {a.km ? `${a.km.toLocaleString('es-MX')} km · ` : ''}{a.minutes ?? 90} min · {INTENSIDADES.find(([v]) => v === (a.intensity ?? 2))?.[1]}</small></span>
        <button type="button" className="d-x" aria-label={`Borrar ${nombre(a)}`} onClick={() => borrar(a)}>×</button>
      </li>)}</ul>
      <p className="d-hint left">Cuenta como series en tu semana y los músculos que cargó descansan antes de volver al plan.</p>
    </div>}
    <button type="button" className="d-btn white wide" onClick={() => { haptic(8); setAbierta(true) }}><DuoIcon name="trofeo" size={24} />Hice otro deporte</button>
  </div>
}

const yaPregunto = (day: string) => { try { return localStorage.getItem(`bambu.agujetas.${day}`) === '1' } catch { return false } }

/**
 * El día después de escalar (o de un partido), pregunta por agujetas con solo los músculos que ese deporte cargó.
 * Lo que marques entra a tu check-in de hoy y el coach lo deja descansar, igual que si lo anotaras en Cuerpo.
 */
export function AgujetasAsk({ data, commit, onMessage }: { data: AppData; commit: Commit; onMessage: OnMessage }) {
  const today = dateKey()
  const [sel, setSel] = useState<Muscle[]>([])
  const [, force] = useState(0)
  const ask = agujetasPorPreguntar(data, today)
  if (!ask || yaPregunto(today)) return null
  const cerrar = () => { try { localStorage.setItem(`bambu.agujetas.${today}`, '1') } catch { /* si no se guarda, mañana no importa */ } force(n => n + 1) }
  const toggle = (m: Muscle) => { haptic(6); setSel(s => s.includes(m) ? s.filter(x => x !== m) : [...s, m]) }
  function guardar() {
    haptic([12, 30, 12])
    const antes = data.checkins.find(c => c.day === today)
    const row: Checkin = { ...(antes ?? { id: today, day: today }), id: today, day: today, soreness: [...new Set([...(antes?.soreness ?? []), ...sel])] }
    commit(d => ({ ...d, checkins: [...d.checkins.filter(c => c.day !== today), row] }))
    onMessage(`Anotado: ${lista(sel.map(m => muscleLabel(m).toLowerCase()))} descansa${sel.length > 1 ? 'n' : ''} hoy. Tu plan ya cambió.`,
      () => commit(d => ({ ...d, checkins: [...d.checkins.filter(c => c.day !== today), ...(antes ? [antes] : [])] })))
    cerrar()
  }
  return <div className="d-card agujetas-ask">
    <div className="d-card-head"><h2>¿Te dejó agujetas?</h2><DuoIcon name="pesa" size={34} /></div>
    <p className="d-hint left">Ayer: {ask.texto}. Toca lo que te duele y el coach lo deja descansar hoy.</p>
    <div className="d-chips" role="group" aria-label="Músculos con agujetas">{ask.musculos.map(m => <button key={m} type="button" className={sel.includes(m) ? 'on' : ''} aria-pressed={sel.includes(m)} onClick={() => toggle(m)}>{muscleLabel(m)}</button>)}</div>
    <div className="agujetas-acciones">
      <button type="button" className="d-btn blue" disabled={!sel.length} onClick={guardar}>Guardar</button>
      <button type="button" className="d-btn white" onClick={() => { haptic(8); cerrar() }}>Nada, estoy bien</button>
    </div>
  </div>
}
