import { useState } from 'react'
import type { AppData } from './lib/model'
import { esencialesSueno, FUENTES, PASO, planSueno } from './lib/planSueno'
import { metasSueno, NIVEL_PARTE, textoMinutos } from './lib/sueno'
import { haptic } from './lib/haptic'
import { nombreDia } from './SuenoGraficas'

type Commit = (update: (d: AppData) => AppData) => void
const NIVELES = ['', 'mala', 'regular', 'buena', 'excelente']
const HORAS = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12]

export function PlanSuenoCard({ data, commit, today }: { data: AppData; commit: Commit; today: string }) {
  const p = planSueno(data, today), metas = metasSueno(data), st = data.settings, [abierto, setAbierto] = useState(false)
  const ponHoras = (v: number) => { haptic(10); commit(d => ({ ...d, settings: { ...d.settings, sleepTarget: v } })) }
  const dias = p.escalera.length > 5 ? [...p.escalera.slice(0, 4), p.destino] : p.escalera
  const cual = (i: number) => i === dias.length - 1 ? `Noche ${p.noches}` : i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : `Noche ${i + 1}`
  return <div className="d-card d-sn-plan">
    <p className="d-eyebrow blue">Tu plan de sueño</p>
    <h2>Hoy, a dormir a las</h2>
    <p className="d-sn-plan-hora">{p.cama}</p>
    <p className="d-sn-dato">{p.antes ? <>Unos {PASO} minutos antes que estos días. En {p.noches} noches llegas a las <b>{p.destino}</b>.</> : p.extra ? <>Hoy tu Garmin pide <b>{textoMinutos(p.pide!)}</b>. Son {p.extra} minutos antes de tu meta.</> : <>Así completas tus <b>{metas.horas} h</b>.</>}</p>
    {p.antes > 0 && dias.length > 1 && <ol className="d-sn-esc" style={{ gridTemplateColumns: `repeat(${dias.length}, minmax(0, 1fr))` }}>{dias.map((h, i) => <li key={h} className={i === 0 ? 'hoy' : i === dias.length - 1 ? 'fin' : ''}><i style={{ height: 16 + (dias.length - 1 - i) * 12 }} aria-hidden="true" /><b>{h}</b><small>{cual(i)}</small></li>)}</ol>}
    <ul className="d-sn-pasos">
      {p.pasos.map(x => <li key={x.id}><b>{x.hora ?? 'De día'}</b><span>{x.texto}</span></li>)}
      <li className="fin"><b>{p.cama}</b><span>A dormir</span></li>
    </ul>
    {p.promedio !== null && <div className="d-sn-avance">
      <p><span>Esta semana</span><b>{textoMinutos(p.promedio)} por noche</b></p>
      <div className="d-sn-barrita"><i style={{ width: `${Math.min(100, p.promedio / (metas.horas * 60) * 100)}%` }} /></div>
      {p.cambio !== null && Math.abs(p.cambio) >= 5 && <p className={`d-sn-dif ${p.cambio > 0 ? 'ok' : 'mal'}`}>{p.cambio > 0 ? '▲' : '▼'} {textoMinutos(Math.abs(p.cambio))} {p.cambio > 0 ? 'más' : 'menos'} que la semana pasada</p>}
    </div>}
    {p.subirMeta && <div className="d-sn-entra"><b>Tu Garmin suele pedirte {textoMinutos(p.subirMeta.suele)}</b><p>Tu meta hoy es de {metas.horas} h.</p><button type="button" className="d-btn blue wide" onClick={() => ponHoras(p.subirMeta!.horas)}>Poner {p.subirMeta.horas} h de meta</button></div>}
    <button type="button" className="d-link" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>Cambiar mi meta</button>
    {abierto && <div className="d-sn-ajuste">
      <label className="d-field row">Despertar<input className="d-input" type="time" value={st.reminders.wake} onChange={e => { const v = e.target.value; if (v) commit(d => ({ ...d, settings: { ...d.settings, reminders: { ...d.settings.reminders, wake: v } } })) }} /></label>
      <label className="d-field row">Horas de sueño<select className="d-input" value={st.sleepTarget} onChange={e => ponHoras(Number(e.target.value))}>{[...new Set([st.sleepTarget, ...HORAS])].sort((a, b) => a - b).map(h => <option key={h} value={h}>{h} h</option>)}</select></label>
      <p className="d-sn-dato">Tu meta es dormirte a las <b>{metas.cama}</b>.</p>
    </div>}
  </div>
}

export function EsencialesCard({ data, today }: { data: AppData; today: string }) {
  const e = esencialesSueno(data, today)
  if (!e) return null
  return <div className="d-card d-sn-esen">
    <h2>Lo esencial para una buena puntuación</h2>
    <p className="d-sn-dato">Esto califica tu Garmin. Así saliste {e.noche.day === today ? 'anoche' : `el ${nombreDia(e.noche.day)}`}.</p>
    <div>{e.lista.map(x => <details key={x.id}>
      <summary><span>{x.nombre}</span>{x.nivel > 0 && <><i aria-hidden="true">{[1, 2, 3, 4].map(z => <u key={z} className={z <= x.nivel ? NIVELES[x.nivel] : ''} />)}</i><b>{NIVEL_PARTE[x.nivel]}</b></>}</summary>
      {x.tuyo && <p className="tuyo">{x.tuyo}</p>}
      <p>{x.que}</p>
      <p className="mejora"><b>Para mejorar</b>{x.mejora}</p>
    </details>)}</div>
    <p className="d-sn-pie">Fuente: Garmin. {FUENTES.map((f, i) => <span key={f.url}>{i > 0 && ' y '}<a href={f.url} target="_blank" rel="noreferrer">{f.nombre}</a></span>)}, en inglés.</p>
  </div>
}
