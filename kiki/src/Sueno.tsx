import { useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import { anioSueno, calidad, conHoras, consejoSueno, contestada, corrige, cumplio, guardaNoche, masConsejos, media, metasSueno, nocheDe, noches, ponSueno, porcentaje, resumenSueno, suenoActivo, textoMinutos, type Noche } from './lib/sueno'
import { shiftDay } from './lib/jardin'
import { haptic } from './lib/haptic'
import type { Section } from './secciones'
import { BroteArt } from './Brote'
import { DuoIcon } from './DuoIcons'
import { Sheet } from './Sheet'
import { PreguntasSueno } from './SuenoPreguntas'
import { Anillo, FASES, GraficaBateria, GraficaHoras, GraficaHorario, GraficaLinea, GraficaMeses, GraficaPuntos, nombreDia, TiraFases, type Vista } from './SuenoGraficas'
import { Cumplio, DetalleNoche } from './SuenoDetalle'
import { AnioSuenoCard, MesSuenoHoja, nombreMes } from './SuenoAnio'
import { RachaSuenoCard } from './SuenoRacha'

type Commit = (update: (d: AppData) => AppData) => void

function Corregir({ n, commit, onClose }: { n: Noche; commit: Commit; onClose: () => void }) {
  const [d, setD] = useState(!!n.durmio), [l, setL] = useState(!!n.desperto), [a, setA] = useState(n.inicio ?? ''), [b, setB] = useState(n.fin ?? '')
  const si = (v: boolean, pon: (v: boolean) => void, t: string) => <div className="d-field"><span>{t}</span><div className="d-seg"><button type="button" className={v ? 'on' : ''} aria-pressed={v} onClick={() => pon(true)}>Sí</button><button type="button" className={!v ? 'on' : ''} aria-pressed={!v} onClick={() => pon(false)}>No</button></div></div>
  const guarda = () => { haptic(12); commit(x => { const y = nocheDe(x, n.day) ?? n; return guardaNoche(x, n.garmin ? corrige(y, d, l) : conHoras(y, a || undefined, b || undefined)) }); onClose() }
  return <Sheet title={`Noche del ${nombreDia(n.day)}`} onClose={onClose}>
    <div className="d-form">
      {n.garmin ? <>
        {si(d, setD, '¿Te dormiste a tu hora?')}
        {si(l, setL, '¿Te despertaste a tu hora?')}
        <p className="d-hint left">Si la corriges, esa noche deja de contar como medida por tu Garmin.</p>
      </> : <>
        <label className="d-field row">Te dormiste<input className="d-input" type="time" value={a} onChange={e => setA(e.target.value)} /></label>
        <label className="d-field row">Te despertaste<input className="d-input" type="time" value={b} onChange={e => setB(e.target.value)} /></label>
        <p className="d-hint left">La hora aproximada está bien. Sirve para tus gráficas y no cambia lo que contestaste.</p>
      </>}
      <button type="button" className="d-btn green wide" onClick={guarda}>Guardar</button>
    </div>
  </Sheet>
}
const editar = (n: Noche) => n.garmin ? 'Corregir' : n.inicio && n.fin ? 'Cambiar la hora' : 'Poner la hora'

const VISTAS: { id: Vista; nombre: string; titulo: string }[] = [{ id: 'puntos', nombre: 'Puntuación', titulo: 'Puntuación' }, { id: 'horas', nombre: 'Horas', titulo: 'Horas y fases' }, { id: 'horario', nombre: 'Horario', titulo: 'Tu horario' }, { id: 'pulso', nombre: 'Pulso', titulo: 'Pulso dormido' }, { id: 'hrv', nombre: 'Variabilidad', titulo: 'Variabilidad' }, { id: 'bateria', nombre: 'Body Battery', titulo: 'Body Battery' }]

function Tendencia({ data, today, abrir, abrirMes }: { data: AppData; today: string; abrir: (n: Noche) => void; abrirMes: (mes: string) => void }) {
  const metas = metasSueno(data), [dias, setDias] = useState<7 | 30 | 365>(7), [pedida, setPedida] = useState<Vista>('puntos')
  const r = resumenSueno(data, today, dias), previo = resumenSueno(data, shiftDay(today, -dias), dias), mes = resumenSueno(data, today, 30).con
  const valor: Record<Vista, (n: Noche) => number | undefined> = { puntos: n => n.puntos, horas: n => n.minutos, horario: n => n.inicio && n.fin ? +cumplio(n) : undefined, pulso: n => n.detalle?.pulso?.[0], hrv: n => n.detalle?.hrv?.[0], bateria: n => n.detalle?.bateria ? n.detalle.bateria[1] - n.detalle.bateria[0] : undefined }
  const vistas = VISTAS.filter(v => mes.filter(n => valor[v.id](n) !== undefined).length > 1)
  if (!vistas.length) return null
  const v = vistas.find(x => x.id === pedida) ?? vistas[0], f = valor[v.id], junta = (l: Noche[]) => l.flatMap(n => { const x = f(n); return x === undefined ? [] : [x] })
  const ahora = junta(r.con), viejas = junta(previo.con), prom = media(ahora), ant = viejas.length >= 3 ? media(viejas) : null
  const dice = prom === null ? 'Sin dato' : v.id === 'horario' ? `${r.bien} de ${r.medidas}` : v.id === 'horas' ? textoMinutos(prom) : v.id === 'bateria' ? `+${Math.round(prom)}` : String(Math.round(prom))
  const pie = v.id === 'horario' ? 'noches a tu hora' : v.id === 'puntos' && prom !== null ? `promedio, ${calidad(Math.round(prom)).nombre.toLowerCase()}` : { horas: 'promedio por noche', pulso: 'lpm en promedio', hrv: 'ms en promedio', bateria: 'puntos por noche', puntos: '' }[v.id]
  const dif = prom !== null && ant !== null && v.id !== 'horario' ? Math.round(prom) - Math.round(ant) : 0
  const mejor = v.id === 'pulso' ? dif < 0 : dif > 0
  const banda = [...mes].reverse().find(n => n.detalle?.hrv?.[3])?.detalle?.hrv
  const comun = { dias: r.dias, onSel: abrir }, anual = dias === 365
  const meses = anual ? anioSueno(data, today).meses.map(m => { const x = junta(m.con), y = media(x); return { mes: m.mes, nombre: nombreMes(m.mes), v: y === null ? null : v.id === 'horario' ? y * 100 : v.id === 'horas' ? y / 60 : y } }) : []
  const unidad = { puntos: '', horas: 'h', horario: '%', pulso: 'lpm', hrv: 'ms', bateria: '' }[v.id]
  return <div className="d-card d-sn-tend">
    <div className="d-chips scroll" role="group" aria-label="Qué ver">{vistas.map(x => <button key={x.id} type="button" className={x.id === v.id ? 'on' : ''} aria-pressed={x.id === v.id} onClick={() => { haptic(8); setPedida(x.id) }}>{x.nombre}</button>)}</div>
    <div className="d-sn-cabeza"><h2>{v.id === 'horas' && !mes.some(n => n.fases) ? 'Horas dormidas' : v.titulo}</h2><div className="d-seg" role="group" aria-label="Periodo">{([7, 30, 365] as const).map(x => <button key={x} type="button" className={dias === x ? 'on' : ''} aria-pressed={dias === x} aria-label={x === 365 ? 'Un año' : `${x} noches`} onClick={() => { haptic(8); setDias(x) }}>{x === 365 ? 'Año' : x}</button>)}</div></div>
    <p className="d-sn-gran"><strong>{dice}</strong><span>{pie}</span></p>
    {dif !== 0 && <p className={`d-sn-dif ${mejor ? 'ok' : 'mal'}`}>{dif > 0 ? '▲' : '▼'} {v.id === 'horas' ? textoMinutos(Math.abs(dif)) : Math.abs(dif)} {dif > 0 ? 'más' : 'menos'} que {anual ? 'el año anterior' : `las ${dias} noches anteriores`}</p>}
    {anual && <GraficaMeses meses={meses} unidad={unidad} nombre={v.titulo} onSel={abrirMes} />}
    {!anual && v.id === 'puntos' && <><GraficaPuntos {...comun} /><ul className="d-sn-clave">{[95, 85, 70, 40].map(p => { const q = calidad(p); return <li key={q.id}><i className={q.id} />{q.nombre} {{ excelente: '90 o más', buena: '80 a 89', regular: '60 a 79', mala: 'menos de 60' }[q.id]}</li> })}</ul></>}
    {!anual && v.id === 'horas' && <><GraficaHoras {...comun} metas={metas} /><ul className="d-sn-clave">{r.con.some(n => n.fases) && FASES.slice(0, 3).map(x => <li key={x.id}><i className={`f${x.i}`} />{x.nombre}</li>)}<li><i className="meta" />Meta {metas.horas} h</li></ul></>}
    {!anual && v.id === 'horario' && <><GraficaHorario {...comun} metas={metas} /><ul className="d-sn-clave"><li><i className="ok" />A tu hora</li><li><i className="mal" />Fallaste</li><li><i className="zona" />Tu meta, {metas.cama} a {metas.despertar}</li></ul></>}
    {!anual && v.id === 'pulso' && <><GraficaLinea {...comun} valor={f} unidad="lpm" nombre="Pulso dormido" clase="c-pulso" /><p className="d-sn-dato">Mientras más bajo y parejo, mejor descansaste.</p></>}
    {!anual && v.id === 'hrv' && <><GraficaLinea {...comun} valor={f} unidad="ms" nombre="Variabilidad del pulso" clase="c-hrv" banda={banda ? [banda[3], banda[4]] : undefined} />{banda && <ul className="d-sn-clave"><li><i className="zona" />Lo normal para ti, {banda[3]} a {banda[4]}</li></ul>}</>}
    {!anual && v.id === 'bateria' && <><GraficaBateria {...comun} /><p className="d-sn-dato">Cada barra va de la energía con la que te acostaste a la que tenías al despertar.</p></>}
    <p className="d-sn-pista-toca">{anual ? 'Toca un mes para ver sus noches' : 'Toca una noche para ver todos sus datos'}</p>
  </div>
}

export function SuenoPage({ data, commit, onMessage, go }: { data: AppData; commit: Commit; onMessage: (t: string) => void; go: (s: Section) => void }) {
  const today = dateKey(), metas = metasSueno(data), activo = suenoActivo(data)
  const [hoja, setHoja] = useState<'preguntas' | null>(null), [mes, setMes] = useState<string | null>(null), [color, setColor] = useState<'puntos' | 'hora'>('puntos'), [vista, setVista] = useState<string | null>(null), [corrigiendo, setCorrigiendo] = useState<string | null>(null)
  const lista = [...noches(data).values()].sort((a, b) => a.day.localeCompare(b.day)), hoy = nocheDe(data, today), falta = !contestada(hoy)
  const consejo = activo ? consejoSueno(data, today) : null, mas = activo ? masConsejos(data, today) : []
  const st = data.settings
  const abierta = vista ? nocheDe(data, vista) : null, porCorregir = corrigiendo ? nocheDe(data, corrigiendo) : null
  const horas = (x: Noche) => x.inicio && x.fin ? `${x.inicio} a ${x.fin}` : ''
  const abrir = (n: Noche) => { haptic(8); setVista(n.day) }

  return <section className="d-page d-sueno">
    <h1 className="d-title">Sueño</h1>

    {hoy && !falta ? <div className="d-card d-sn-hoy">
      <div className="d-card-head"><p className="d-eyebrow">Anoche</p><button type="button" className="d-link" onClick={() => setCorrigiendo(today)}>{editar(hoy)}</button></div>
      <button type="button" className={`d-sn-cara ${hoy.puntos ? '' : 'sola'}`} onClick={() => abrir(hoy)} aria-label="Ver todos los datos de anoche">
        {hoy.puntos ? <Anillo puntos={hoy.puntos} size={156} /> : <DuoIcon name="luna" size={64} />}
        <span><strong>{hoy.minutos ? textoMinutos(hoy.minutos) : `${+!!hoy.durmio + +!!hoy.desperto} de 2`}</strong><small>{horas(hoy) || 'Sin hora'}</small><small>{hoy.garmin ? hoy.corregida ? 'Corregida por ti' : 'Medido por tu Garmin' : 'Lo contestaste tú'}</small></span>
      </button>
      {hoy.fases && <div className="d-sn-fases"><TiraFases fases={hoy.fases} /><ul>{FASES.map(f => <li key={f.id}><i className={`f${f.i}`} aria-hidden="true" /><span>{f.nombre} {porcentaje(hoy.fases!, f.id)}%</span><b>{textoMinutos(hoy.fases![f.id])}</b></li>)}</ul></div>}
      {!hoy.fases && <Cumplio n={hoy} metas={metas} />}
      <button type="button" className="d-btn blue wide" onClick={() => abrir(hoy)}>Ver todos los datos</button>
    </div> : <div className="d-card d-sn-pide">
      <BroteArt mood="sueno" size={96} />
      <h2>¿Cómo dormiste?</h2>
      <p className="d-hint">Dos preguntas al despertar, una sola vez. Con ellas Bambú arma tu año y te da consejos.</p>
      <button type="button" className="d-btn green wide" onClick={() => { if (!activo) commit(d => ponSueno(d, true, today)); setHoja('preguntas') }}>Contestar</button>
    </div>}

    {consejo && <div className="d-card d-sn-consejo">
      <BroteArt mood="animo" size={72} />
      <div><p className="d-eyebrow blue">Consejo de hoy</p><h2>{consejo.titulo}</h2><p>{consejo.texto}</p></div>
      {consejo.corta && st.modules?.training !== false && <button type="button" className="d-btn blue wide" onClick={() => go('Entrenar')}>Ver rutina corta</button>}
      {mas.length > 0 && <ul className="d-sn-mas">{mas.map(x => <li key={x.id}><b>{x.titulo}</b><span>{x.texto}</span></li>)}</ul>}
    </div>}

    <RachaSuenoCard data={data} commit={commit} today={today} go={go} onMessage={onMessage} />

    <AnioSuenoCard data={data} today={today} color={color} setColor={setColor} abrirMes={setMes} />

    <Tendencia data={data} today={today} abrir={abrir} abrirMes={setMes} />

    <div className="d-card">
      <h2>Tu meta</h2>
      <label className="d-field row">Despertar<input className="d-input" type="time" value={st.reminders.wake} onChange={e => { const v = e.target.value; if (v) commit(d => ({ ...d, settings: { ...d.settings, reminders: { ...d.settings.reminders, wake: v } } })) }} /></label>
      <label className="d-field row">Horas de sueño<select className="d-input" value={st.sleepTarget} onChange={e => { const v = Number(e.target.value); commit(d => ({ ...d, settings: { ...d.settings, sleepTarget: v } })) }}>{[...new Set([st.sleepTarget, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12])].sort((a, b) => a - b).map(h => <option key={h} value={h}>{h} h</option>)}</select></label>
      <p className="d-sn-dato">Entonces te toca dormirte a las <b>{metas.cama}</b>.</p>
      {activo ? <button type="button" className="d-link" onClick={() => { commit(d => ponSueno(d, false, today)); onMessage('Ya no te pregunto en la mañana. Tu historial sigue guardado.') }}>No preguntarme en la mañana</button>
        : <button type="button" className="d-link" onClick={() => { commit(d => ponSueno(d, true, today)); onMessage('Listo. Mañana te pregunto al despertar.') }}>Preguntarme cada mañana</button>}
    </div>

    {hoja === 'preguntas' && <Sheet title="Tu sueño" tall onClose={() => setHoja(null)}><PreguntasSueno data={data} commit={commit} onListo={() => { setHoja(null); onMessage('Noche guardada.') }} /></Sheet>}
    {mes && !abierta && !porCorregir && <MesSuenoHoja data={data} today={today} mes={mes} color={anioSueno(data, today).puntos === null ? 'hora' : color} abrir={abrir} cambiar={setMes} onClose={() => setMes(null)} />}
    {abierta && !porCorregir && <DetalleNoche data={data} today={today} noche={abierta} lista={lista} ver={n => setVista(n.day)} editar={editar(abierta)} corregir={() => setCorrigiendo(abierta.day)} onClose={() => setVista(null)} />}
    {porCorregir && <Corregir n={porCorregir} commit={commit} onClose={() => setCorrigiendo(null)} />}
  </section>
}
