import { useState } from 'react'
import type { AppData } from './lib/model'
import { contestaSueno, cuantasNoches as cuantas, dejaPlan, desdeDondeVoy, enNoches, FUENTES_HORARIO, horasCreibles, horasDeHoy, leePlan, metaDespertar, metaDormir, nochesPara, NOCHES_FIJAR, pasoDe, ponHorasMeta, ponMeta, ponSeccion, type PasoHorario } from './lib/adaptar'
import { hhmm, minutesOf } from './lib/reminders'
import { mideGarmin, nocheDe, noches } from './lib/sueno'
import { haptic } from './lib/haptic'
import { DuoIcon, type DuoIconName } from './DuoIcons'
import { Sheet } from './Sheet'

type Commit = (update: (d: AppData) => AppData) => void
const HORAS = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12]
const opciones = (h: number) => [...new Set([h, ...HORAS])].sort((a, b) => a - b).map(x => <option key={x} value={x}>{x} h</option>)

export function HorarioCara({ cama, despertar, dia, total, inicio, meta, llego = false }: { cama: string; despertar: string; dia: number; total: number; inicio: string; meta: string; llego?: boolean }) {
  return <>
    <div className="d-hn-dos">
      <p className="noche"><DuoIcon name="luna" size={38} /><span>Duerme</span><b key={cama}>{cama}</b></p>
      <p className="dia"><DuoIcon name="sol" size={38} /><span>Despierta</span><b key={despertar}>{despertar}</b></p>
    </div>
    <div className="d-hn-va" role="img" aria-label={llego ? `Noche ${dia} de ${total} para fijar tu hora` : `Día ${dia} de ${total}, de ${inicio} a ${meta}`}>
      <i>{Array.from({ length: total }, (_, i) => <u key={i} className={i < dia - 1 ? 'ya' : i === dia - 1 ? 'hoy' : ''} />)}</i>
      {!llego && <p><span>{inicio}</span><span>{meta}</span></p>}
    </div>
  </>
}

export function accionesDe(p: Pick<PasoHorario, 'cama' | 'despertar'>): [DuoIconName, string, string][] {
  return [
    ['cama', `Levántate a las ${p.despertar}`, 'Deja la alarma lejos de la cama.'],
    ['sol', 'Sal a la luz del día', 'Media hora al despertar, si puedes.'],
    ['luna', `Baja las luces a las ${hhmm(minutesOf(p.cama) - 120)}`, 'Y acuéstate cuando te dé sueño.'],
  ]
}

const AYUDAN: [DuoIconName, string, string][] = [
  ['plato', 'Café solo en la mañana', 'En la tarde todavía te quita sueño.'],
  ['pesa', 'Entrena temprano', 'De 7 a 10 de la noche atrasa tu reloj.'],
  ['reloj', 'Sábado y domingo igual', 'Levantarte tarde te regresa días.'],
  ['luna', 'Siesta, nunca después de las 4', 'Te quita el sueño de la noche.'],
  ['cama', 'Si no te duermes, levántate', 'Haz algo tranquilo y vuelve con sueño.'],
]

function Consejos({ p, onClose, dejar }: { p: PasoHorario; onClose: () => void; dejar: () => void }) {
  return <Sheet title="Para que te cueste menos" tall onClose={onClose}><div className="d-hn-hoja">
    <ul className="d-hn-haz">{AYUDAN.map(([i, a, b]) => <li key={a}><DuoIcon name={i} size={34} /><span><b>{a}</b><small>{b}</small></span></li>)}</ul>
    <p className="d-sn-dato">Tienes 20 minutos de tolerancia. Si una noche no sale, al otro día repites la misma hora.</p>
    <p className="d-sn-dato">Si en unas semanas no puedes dormir, consulta a un médico.</p>
    <p className="d-sn-pie">Fuentes: {FUENTES_HORARIO.map((f, i) => <span key={f.url}>{i > 0 && (i === FUENTES_HORARIO.length - 1 ? ' y ' : ', ')}<a href={f.url} target="_blank" rel="noreferrer">{f.nombre}</a></span>)}, en inglés.</p>
    <button type="button" className="d-btn white wide" onClick={dejar}>Quedarme en las {p.despertar}</button>
  </div></Sheet>
}

export function HorarioCard({ data, commit, today, onMessage }: { data: AppData; commit: Commit; today: string; onMessage: (t: string) => void }) {
  const [ver, setVer] = useState(false), plan = leePlan(data), p = pasoDe(data)
  if (!plan || !p) return null
  const falta = plan.inicio < today && !nocheDe(data, today) && !mideGarmin(data, today), ultimas = [...noches(data).values()].filter(n => n.day <= today).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 3)
  const dice = p.llego ? 'Mantén tu hora para que se quede.' : falta ? 'Pon la hora de anoche para avanzar.' : p.repite ? 'Hoy repites la misma hora. Es normal.' : p.dia === 1 ? 'Cada noche que lo logres, media hora más temprano.' : p.faltan === 1 ? 'Es la última noche.' : `Te faltan ${cuantas(p.faltan)}.`
  return <div className="d-card d-hn">
    <div className="d-card-head"><p className="d-eyebrow">{p.llego ? 'Ya llegaste' : 'Horario nuevo'}</p><button type="button" className="d-link" onClick={() => { haptic(8); setVer(true) }}>Consejos</button></div>
    <h2>{p.llego ? `Noche ${p.fijas + 1} de ${NOCHES_FIJAR}` : `Día ${p.dia} de ${p.total}`}</h2>
    <HorarioCara cama={p.cama} despertar={p.despertar} dia={p.llego ? p.fijas + 1 : p.dia} total={p.llego ? NOCHES_FIJAR : p.total} inicio={plan.despertar} meta={plan.meta} llego={p.llego} />
    <p className="d-hn-dice">{dice}</p>
    {!p.llego && p.repite >= 3 && <button type="button" className="d-btn blue wide" onClick={() => { haptic(12); commit(d => desdeDondeVoy(d, ultimas, today)); onMessage('Listo. Seguimos desde donde vas.') }}>Seguir desde donde voy</button>}
    <ul className="d-hn-haz">{accionesDe(p).map(([i, a, b]) => <li key={i}><DuoIcon name={i} size={34} /><span><b>{a}</b><small>{b}</small></span></li>)}</ul>
    {ver && <Consejos p={p} onClose={() => setVer(false)} dejar={() => { haptic(10); commit(dejaPlan); setVer(false); onMessage(`Tu hora se queda en las ${p.despertar}.`) }} />}
  </div>
}

export function ArmaHorario({ data, commit, today, directo = false, onListo }: { data: AppData; commit: Commit; today: string; directo?: boolean; onListo: () => void }) {
  const semana = [...noches(data).values()].filter(n => n.day <= today && n.inicio && n.fin).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 7), van = horasDeHoy(data, semana)
  const [paso, setPaso] = useState<0 | 1 | 2>(directo ? 1 : 0), [cama, setCama] = useState(van?.cama ?? ''), [despertar, setDespertar] = useState(van?.despertar ?? '')
  const [meta, setMeta] = useState(metaDespertar(data)), [horas, setHoras] = useState(data.settings.sleepTarget)
  const h = { cama, despertar }, llenas = !!cama && !!despertar, ok = llenas && horasCreibles(h), n = ok && meta ? nochesPara(h, meta, horas) : 0, aCama = meta ? hhmm(minutesOf(meta) - horas * 60) : ''
  const va = (x: 0 | 1 | 2) => { haptic(8); setPaso(x) }
  const guarda = () => { haptic(12); commit(d => contestaSueno(d, { meta, horas, ahora: h }, today)); onListo(); window.scrollTo({ top: 0 }) }
  if (paso === 0) return <div className="d-hn-pide">
    <h2>¿Te ayudo con tu horario de sueño?</h2>
    <p>Te hago 2 preguntas y te acerco a tu meta de media hora en media hora.</p>
    <button type="button" className="d-btn green wide" onClick={() => va(1)}>Sí, ayúdame</button>
    <button type="button" className="d-btn white wide" onClick={() => { haptic(8); commit(d => ponSeccion(d, 'lista', today)); onListo() }}>No, solo ver mis noches</button>
  </div>
  if (paso === 1) return <div className="d-hn-pide">
    <small>Pregunta 1 de 2</small>
    <h2>¿A qué hora duermes ahora?</h2>
    <p>{van ? `Es el promedio de tus últimas ${cuantas(semana.length)}. Cámbialo si no es así.` : 'Más o menos está bien.'}</p>
    <label className="d-field row">Me duermo<input className="d-input" type="time" value={cama} onChange={e => setCama(e.target.value)} /></label>
    <label className="d-field row">Despierto<input className="d-input" type="time" value={despertar} onChange={e => setDespertar(e.target.value)} /></label>
    {llenas && !ok && <p className="d-hn-mal" role="alert">Revisa las horas: no cuadran con una noche.</p>}
    <button type="button" className="d-btn green wide" disabled={!ok} onClick={() => va(2)}>Continuar</button>
    {!directo && <button type="button" className="d-link gris" onClick={() => va(0)}>Atrás</button>}
  </div>
  return <div className="d-hn-pide">
    <small>Pregunta 2 de 2</small>
    <h2>¿A qué hora quieres despertar?</h2>
    <label className="d-field row">Despertar<input className="d-input" type="time" value={meta} onChange={e => setMeta(e.target.value)} /></label>
    <label className="d-field row">Horas de sueño<select className="d-input" value={horas} onChange={e => setHoras(Number(e.target.value))}>{opciones(horas)}</select></label>
    {meta && <p className="d-sn-sube"><b>{n ? `Llegas ${enNoches(n)}` : 'Ya estás en tu hora'}</b><span>{n ? `Media hora por noche hasta dormir a las ${aCama} y despertar a las ${meta}.` : `Duerme a las ${aCama} y despierta a las ${meta}.`}</span></p>}
    <button type="button" className="d-btn green wide" disabled={!meta} onClick={guarda}>{n ? 'Empezar hoy' : 'Guardar'}</button>
    <button type="button" className="d-link gris" onClick={() => va(1)}>Atrás</button>
  </div>
}

export function MetaSueno({ data, commit, today }: { data: AppData; commit: Commit; today: string }) {
  const [abre, setAbre] = useState(false), plan = leePlan(data), p = pasoDe(data), horas = data.settings.sleepTarget
  return <div className="d-card">
    <h2>Tu meta</h2>
    <label className="d-field row">Despertar<input className="d-input" type="time" value={metaDespertar(data)} onChange={e => { const v = e.target.value; if (v) commit(d => ponMeta(d, v)) }} /></label>
    <label className="d-field row">Horas de sueño<select className="d-input" value={horas} onChange={e => { const v = Number(e.target.value); commit(d => ponHorasMeta(d, v)) }}>{opciones(horas)}</select></label>
    <p className="d-sn-dato">Entonces te toca dormirte a las <b>{metaDormir(data)}</b>.</p>
    {plan && p ? <p className="d-sn-dato">Hoy vas a las <b>{p.cama}</b> y <b>{p.despertar}</b>.</p>
      : <button type="button" className="d-btn blue wide" onClick={() => { haptic(8); setAbre(true) }}>Llegar poco a poco</button>}
    {abre && <Sheet title="Tu horario de sueño" tall onClose={() => setAbre(false)}><ArmaHorario data={data} commit={commit} today={today} directo onListo={() => setAbre(false)} /></Sheet>}
  </div>
}
