import { useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import { consejoSueno, contestada, corrige, desfase, guardaNoche, metasSueno, nocheDe, noches, ponSueno, resumenSueno, suenoActivo, textoMinutos, TOLERANCIA, type Noche } from './lib/sueno'
import { haptic } from './lib/haptic'
import type { Section } from './secciones'
import { BroteArt } from './Brote'
import { DuoIcon } from './DuoIcons'
import { Sheet } from './Sheet'
import { PreguntasSueno } from './SuenoPreguntas'
import { BarraFases, cumplio, GraficaHoras, GraficaHorario, GraficaPuntos, nombreDia } from './SuenoGraficas'

type Commit = (update: (d: AppData) => AppData) => void

function Cumplio({ n, metas }: { n: Noche; metas: { cama: string; despertar: string } }) {
  const tarde = (h: string | undefined, meta: string) => { const d = h ? desfase(h, meta) : 0; return d > TOLERANCIA ? `${textoMinutos(d)} tarde` : 'tarde' }
  const fila = (ok: boolean | undefined, si: string, no: string) => ok === undefined ? null : <li className={ok ? 'ok' : ''}><span>{ok ? '✓' : '×'}</span>{ok ? si : no}</li>
  return <ul className="d-quiz-sum">
    {fila(n.durmio, 'Te dormiste a tu hora', `Te dormiste ${tarde(n.inicio, metas.cama)}`)}
    {fila(n.desperto, 'Te despertaste a tu hora', `Te despertaste ${tarde(n.fin, metas.despertar)}`)}
  </ul>
}

function Corregir({ n, commit, onClose }: { n: Noche; commit: Commit; onClose: () => void }) {
  const [d, setD] = useState(!!n.durmio), [l, setL] = useState(!!n.desperto)
  const si = (v: boolean, pon: (v: boolean) => void, t: string) => <div className="d-field"><span>{t}</span><div className="d-seg"><button type="button" className={v ? 'on' : ''} aria-pressed={v} onClick={() => pon(true)}>Sí</button><button type="button" className={!v ? 'on' : ''} aria-pressed={!v} onClick={() => pon(false)}>No, fallé</button></div></div>
  return <Sheet title={`Noche del ${nombreDia(n.day)}`} onClose={onClose}>
    <div className="d-form">
      {si(d, setD, '¿Te dormiste a tu hora?')}
      {si(l, setL, '¿Te despertaste a tu hora?')}
      <button type="button" className="d-btn green wide" onClick={() => { haptic(12); commit(x => guardaNoche(x, corrige(nocheDe(x, n.day) ?? n, d, l))); onClose() }}>Guardar</button>
    </div>
  </Sheet>
}

export function SuenoPage({ data, commit, onMessage, go }: { data: AppData; commit: Commit; onMessage: (t: string) => void; go: (s: Section) => void }) {
  const today = dateKey(), metas = metasSueno(data), activo = suenoActivo(data)
  const [dias, setDias] = useState<7 | 30>(7)
  const [elegida, setElegida] = useState<string | null>(null)
  const [hoja, setHoja] = useState<'preguntas' | Noche | null>(null)
  const hoy = nocheDe(data, today), falta = !contestada(hoy)
  const r = resumenSueno(data, today, dias), hay = r.con.length > 0
  const n = r.con.find(x => x.day === elegida) ?? r.con.at(-1) ?? null
  const consejo = activo ? consejoSueno(data, today) : null
  const st = data.settings
  const historial = [...noches(data).values()].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 60)
  const horas = (x: Noche) => x.inicio && x.fin ? `${x.inicio} a ${x.fin}` : ''
  const lee = (t: string) => n && <p className="d-sn-lee"><b>{nombreDia(n.day)}</b><span>{t || 'Sin dato'}</span></p>

  return <section className="d-page d-sueno">
    <h1 className="d-title">Sueño</h1>

    {hoy && !falta ? <div className="d-card d-sn-hoy">
      <div className="d-card-head"><p className="d-eyebrow">Anoche</p><button type="button" className="d-link" onClick={() => setHoja(hoy)}>Corregir</button></div>
      <div className="d-sn-heroe"><DuoIcon name="luna" size={56} /><div>{hoy.puntos ? <><strong>{hoy.puntos}</strong><span>de 100</span></> : <strong className="largo">{hoy.minutos ? textoMinutos(hoy.minutos) : `${+!!hoy.durmio + +!!hoy.desperto} de 2`}</strong>}</div></div>
      <p className="d-sn-dato">{[horas(hoy), hoy.puntos && hoy.minutos ? textoMinutos(hoy.minutos) : '', hoy.garmin ? 'medido por tu Garmin' : 'hora aproximada'].filter(Boolean).join(' · ')}</p>
      <Cumplio n={hoy} metas={metas} />
    </div> : <div className="d-card d-sn-pide">
      <BroteArt mood="sueno" size={96} />
      <h2>¿Cómo dormiste?</h2>
      <p className="d-hint">Dos preguntas al despertar y Bambú arma tus gráficas y te da un consejo al día.</p>
      <button type="button" className="d-btn green wide" onClick={() => { if (!activo) commit(d => ponSueno(d, true, today)); setHoja('preguntas') }}>Contestar</button>
    </div>}

    {consejo && <div className="d-card d-sn-consejo">
      <BroteArt mood="animo" size={72} />
      <div><p className="d-eyebrow blue">Consejo de hoy</p><h2>{consejo.titulo}</h2><p>{consejo.texto}</p></div>
      {consejo.corta && st.modules?.training !== false && <button type="button" className="d-btn blue wide" onClick={() => go('Entrenar')}>Ver rutina corta</button>}
    </div>}

    {hay && <>
      <div className="d-seg" role="group" aria-label="Periodo">{([7, 30] as const).map(x => <button key={x} type="button" className={dias === x ? 'on' : ''} aria-pressed={dias === x} onClick={() => { haptic(8); setDias(x) }}>{x} noches</button>)}</div>
      <div className="d-tb-stats d-sn-cifras">
        <span><b>{r.promedio !== null ? textoMinutos(r.promedio) : 'Sin dato'}</b><small>Promedio por noche</small></span>
        <span><b>{r.bien} de {r.medidas}</b><small>Noches a tu hora</small></span>
        <span><b>{r.puntos !== null ? Math.round(r.puntos) : r.varia !== null ? textoMinutos(r.varia) : 'Sin dato'}</b><small>{r.puntos !== null ? 'Puntuación promedio' : 'Varía tu hora de dormir'}</small></span>
        {r.puntos !== null && <span><b>{r.varia !== null ? textoMinutos(r.varia) : 'Sin dato'}</b><small>Varía tu hora de dormir</small></span>}
      </div>
      <div className="d-card"><h2>Tu horario</h2>{n && lee(horas(n))}<GraficaHorario dias={r.dias} metas={metas} sel={n?.day ?? null} onSel={setElegida} />
        <ul className="d-sn-clave"><li><i className="ok" />A tu hora</li><li><i className="mal" />Fallaste</li><li><i className="meta" />Meta {metas.cama} y {metas.despertar}</li></ul></div>
      <div className="d-card"><h2>Horas dormidas</h2>{n && lee(n.minutos ? textoMinutos(n.minutos) : '')}<GraficaHoras dias={r.dias} metas={metas} sel={n?.day ?? null} onSel={setElegida} />
        <ul className="d-sn-clave"><li><i className="meta" />Meta {metas.horas} h</li></ul></div>
      {r.con.filter(x => x.puntos).length > 1 && <div className="d-card"><h2>Puntuación</h2>{n && lee(n.puntos ? `${n.puntos} de 100` : '')}<GraficaPuntos dias={r.dias} sel={n?.day ?? null} onSel={setElegida} /></div>}
      {n?.fases && <div className="d-card"><h2>Fases</h2><p className="d-sn-lee"><b>{nombreDia(n.day)}</b></p><BarraFases fases={n.fases} /></div>}
      <details className="d-card d-sn-tabla"><summary>Historial</summary>
        <ul>{historial.map(x => <li key={x.day}><button type="button" onClick={() => setHoja(x)}><span className={cumplio(x) ? 'ok' : ''}>{cumplio(x) ? '✓' : '×'}</span><b>{nombreDia(x.day)}</b><small>{[horas(x), x.minutos ? textoMinutos(x.minutos) : '', x.puntos ? `${x.puntos} puntos` : ''].filter(Boolean).join(' · ')}</small></button></li>)}</ul>
      </details>
    </>}

    <div className="d-card">
      <h2>Tu meta</h2>
      <label className="d-field row">Despertar<input className="d-input" type="time" value={st.reminders.wake} onChange={e => { const v = e.target.value; if (v) commit(d => ({ ...d, settings: { ...d.settings, reminders: { ...d.settings.reminders, wake: v } } })) }} /></label>
      <label className="d-field row">Horas de sueño<select className="d-input" value={st.sleepTarget} onChange={e => { const v = Number(e.target.value); commit(d => ({ ...d, settings: { ...d.settings, sleepTarget: v } })) }}>{[...new Set([st.sleepTarget, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12])].sort((a, b) => a - b).map(h => <option key={h} value={h}>{h} h</option>)}</select></label>
      <p className="d-sn-dato">Entonces te toca dormirte a las <b>{metas.cama}</b>.</p>
      {activo ? <button type="button" className="d-link" onClick={() => { commit(d => ponSueno(d, false, today)); onMessage('Ya no te pregunto en la mañana. Tu historial sigue guardado.') }}>No preguntarme en la mañana</button>
        : <button type="button" className="d-link" onClick={() => { commit(d => ponSueno(d, true, today)); onMessage('Listo. Mañana te pregunto al despertar.') }}>Preguntarme cada mañana</button>}
    </div>

    {hoja === 'preguntas' && <Sheet title="Tu sueño" tall onClose={() => setHoja(null)}><PreguntasSueno data={data} commit={commit} onListo={() => { setHoja(null); onMessage('Noche guardada.') }} /></Sheet>}
    {hoja && hoja !== 'preguntas' && <Corregir n={hoja} commit={commit} onClose={() => setHoja(null)} />}
  </section>
}
