import { useState, type ReactNode } from 'react'
import type { AppData } from './lib/model'
import { calidad, CONSEJO_GARMIN, cumplio, desfase, duracion, ESTADO_HRV, fraseNoche, IDEAL, media, metasSueno, NIVEL_PARTE, PARTES, porcentaje, RESPIRA, resumenSueno, textoMinutos, TOLERANCIA, type Metas, type Noche } from './lib/sueno'
import { hhmm } from './lib/reminders'
import { haptic } from './lib/haptic'
import { Sheet } from './Sheet'
import { Anillo, Curva, FASES, nombreDia } from './SuenoGraficas'

export function Cumplio({ n, metas }: { n: Noche; metas: Metas }) {
  const tarde = (h: string | undefined, meta: string) => { const d = h ? desfase(h, meta) : 0; return d > TOLERANCIA ? `${textoMinutos(d)} tarde` : 'tarde' }
  const fila = (ok: boolean | undefined, si: string, no: string) => ok === undefined ? null : <li className={ok ? 'ok' : ''}><span>{ok ? '✓' : '×'}</span>{ok ? si : no}</li>
  return <ul className="d-quiz-sum">
    {fila(n.durmio, 'Te dormiste a tu hora', `Te dormiste ${tarde(n.inicio, metas.cama)}`)}
    {fila(n.desperto, 'Te despertaste a tu hora', `Te despertaste ${tarde(n.fin, metas.despertar)}`)}
  </ul>
}

const NIVELES = ['', 'mala', 'regular', 'buena', 'excelente']
const Bloque = ({ titulo, dato, children }: { titulo: string; dato?: string; children: ReactNode }) => <section className="d-sn-bloque"><header><h3>{titulo}</h3>{dato && <b>{dato}</b>}</header>{children}</section>

function Horario({ n, metas }: { n: Noche; metas: Metas }) {
  const a = desfase(n.inicio!, metas.cama), b = a + duracion(n.inicio!, n.fin!), largo = duracion(metas.cama, metas.despertar)
  const lo = Math.min(0, a) - 20, hi = Math.max(largo, b) + 20, x = (m: number) => `${(m - lo) / (hi - lo) * 100}%`, ancho = (m: number) => `${m / (hi - lo) * 100}%`
  return <div className="d-sn-pista"><div><i className="meta" style={{ left: x(0), width: ancho(largo) }} /><i className={`fue ${cumplio(n) ? 'ok' : 'mal'}`} style={{ left: x(a), width: ancho(b - a) }}><span>{n.inicio}</span><span>{n.fin}</span></i></div><p>Tu meta: {metas.cama} a {metas.despertar}</p></div>
}

function Dato({ nombre, valor, nota, antes, unidad = '' }: { nombre: string; valor: string; nota: string; antes?: number | null; unidad?: string }) {
  return <li><span>{nombre}</span><b>{valor}</b>{antes !== undefined && antes !== null && <em>Tu promedio: {Math.round(antes)}{unidad}</em>}<small>{nota}</small></li>
}

export function DetalleNoche({ data, today, noche, lista, ver, editar, corregir, onClose }: { data: AppData; today: string; noche: Noche; lista: Noche[]; ver: (n: Noche) => void; editar: string; corregir: () => void; onClose: () => void }) {
  const metas = metasSueno(data, noche.day), [fases, setFases] = useState(false)
  const n = noche, d = n.detalle ?? {}, i = lista.findIndex(x => x.day === n.day), antes = lista[i - 1], luego = lista[i + 1]
  const mes = resumenSueno(data, today, 30).con.filter(x => x.day !== n.day)
  const prom = (f: (x: Noche) => number | undefined) => { const v = mes.flatMap(x => { const y = f(x); return y === undefined ? [] : [y] }); return v.length >= 3 ? media(v) : null }
  const necesita = n.necesita ?? metas.horas * 60, falta = necesita - (n.minutos ?? 0), pp = prom(x => x.puntos)
  const ir = (x: Noche | undefined, t: string, s: string) => <button type="button" className="d-sn-ir" disabled={!x} aria-label={t} onClick={() => { if (x) { haptic(8); ver(x) } }}>{s}</button>
  return <Sheet title="Tu noche" tall onClose={onClose}><div className="d-sn-detalle">
    <nav>{ir(antes, 'Noche anterior', '‹')}<b>{nombreDia(n.day)}</b>{ir(luego, 'Noche siguiente', '›')}</nav>
    <div className="d-sn-cima">{n.puntos ? <Anillo puntos={n.puntos} /> : <strong>{n.minutos ? textoMinutos(n.minutos) : `${+!!n.durmio + +!!n.desperto} de 2`}</strong>}
      <p>{d.consejo && CONSEJO_GARMIN[d.consejo] || fraseNoche(n, metas)}</p>{n.puntos && pp !== null && <small>Tu promedio del mes es {Math.round(pp)}, {calidad(pp).nombre.toLowerCase()}</small>}</div>

    {n.inicio && n.fin && <Bloque titulo="Horario" dato={`${n.inicio} a ${n.fin}`}><Horario n={n} metas={metas} /><Cumplio n={n} metas={metas} /></Bloque>}
    {(!n.inicio || !n.fin) && <Cumplio n={n} metas={metas} />}

    {n.minutos && <Bloque titulo="Duración" dato={textoMinutos(n.minutos)}>
      <div className="d-sn-barrita"><i style={{ width: `${Math.min(100, n.minutos / necesita * 100)}%` }} /></div>
      <p className="d-sn-nota">{falta > 10 ? `Te faltaron ${textoMinutos(falta)} de las ${textoMinutos(necesita)} que ${n.necesita ? 'tu cuerpo pedía' : 'pusiste de meta'}.` : `Completaste las ${textoMinutos(necesita)} que ${n.necesita ? 'tu cuerpo pedía' : 'pusiste de meta'}.`}</p></Bloque>}

    {n.fases && <Bloque titulo="Fases"><ul className="d-sn-filas">{FASES.map(f => { const p = porcentaje(n.fases!, f.id), id = f.id === 'despierto' ? null : IDEAL[f.id]
      return <li key={f.id}><i className={`f${f.i}`} /><span>{f.nombre}</span><b>{textoMinutos(n.fases![f.id])}</b><em>{p}%</em>
        <div className="d-sn-rango">{id && <u style={{ left: `${id[0]}%`, width: `${id[1] - id[0]}%` }} />}<s className={`f${f.i}`} style={{ width: `${p}%` }} /></div>
        {id && <small>{p < id[0] ? 'Abajo de lo ideal' : p > id[1] ? 'Arriba de lo ideal' : 'En lo ideal'}, {id[0]} a {id[1]}%</small>}</li> })}</ul>
      <button type="button" className="d-link" aria-expanded={fases} onClick={() => setFases(!fases)}>¿Qué es cada fase?</button>
      {fases && <dl className="d-sn-que"><dt>Profundo</dt><dd>Se repara el cuerpo: músculo y energía.</dd><dt>Ligero</dt><dd>La mayor parte de la noche. Descansas y pasas de una fase a otra.</dd><dt>REM</dt><dd>Sueñas. Ayuda a la memoria y al ánimo.</dd><dt>Despierto</dt><dd>Ratos cortos que casi nunca recuerdas.</dd></dl>}</Bloque>}

    {d.pulso && <Bloque titulo="Pulso" dato={`${d.pulso[0]} promedio`}>{d.curvaPulso && n.inicio && n.fin && <Curva puntos={d.curvaPulso} inicio={n.inicio} fin={n.fin} unidad="lpm" nombre="Pulso" clase="c-pulso" />}
      <p className="d-sn-nota">Lo mejor es que baje durante la noche.{prom(x => x.detalle?.pulso?.[0]) !== null ? ` Tu promedio del mes es ${Math.round(prom(x => x.detalle?.pulso?.[0])!)}.` : ''}</p></Bloque>}

    {d.hrv && <Bloque titulo="Variabilidad del pulso" dato={`${d.hrv[0]} ms`}>{d.curvaHrv && n.inicio && n.fin && <Curva puntos={d.curvaHrv} inicio={n.inicio} fin={n.fin} unidad="ms" nombre="Variabilidad del pulso" clase="c-hrv" banda={d.hrv[3] ? [d.hrv[3], d.hrv[4]] : undefined} />}
      <p className="d-sn-nota"><b>{d.hrv[2] ? ESTADO_HRV[d.hrv[2]] ?? ESTADO_HRV[0] : 'Tu Garmin todavía calcula tu rango normal'}.</b> {d.hrv[3] ? `Tu rango normal va de ${d.hrv[3]} a ${d.hrv[4]}. ` : ''}Alta quiere decir que te recuperaste; baja, que tu cuerpo sigue cansado.</p></Bloque>}

    {d.bateria && <Bloque titulo="Body Battery" dato={`${d.bateria[1] >= d.bateria[0] ? '+' : ''}${d.bateria[1] - d.bateria[0]}`}><div className="d-sn-carga"><i style={{ left: `${Math.min(...d.bateria)}%`, width: `${Math.abs(d.bateria[1] - d.bateria[0])}%` }} /></div><p className="d-sn-nota">Te acostaste con {d.bateria[0]} de energía y despertaste con {d.bateria[1]}.</p></Bloque>}

    {(d.aire || d.oxigeno || d.estres !== undefined || d.veces !== undefined) && <ul className="d-sn-datos">
      {d.aire && <Dato nombre="Respiración" valor={`${d.aire[0]} por min`} antes={prom(x => x.detalle?.aire?.[0])} nota={`De ${d.aire[1]} a ${d.aire[2]} en la noche`} />}
      {d.oxigeno && <Dato nombre="Oxígeno" valor={`${d.oxigeno[0]}%`} antes={prom(x => x.detalle?.oxigeno?.[0])} unidad="%" nota={`Lo más bajo fue ${d.oxigeno[1]}%`} />}
      {d.estres !== undefined && <Dato nombre="Estrés" valor={String(d.estres)} antes={prom(x => x.detalle?.estres)} nota={d.estres <= 25 ? 'Cuerpo en reposo' : 'Cuerpo activo, descansó menos'} />}
      {d.veces !== undefined && <Dato nombre="Despertares" valor={String(d.veces)} antes={prom(x => x.detalle?.veces)} nota={n.fases ? `${textoMinutos(n.fases.despierto)} despierto` : 'Durante la noche'} />}
    </ul>}

    {d.partes && <Bloque titulo="Cómo la calificó tu Garmin"><ul className="d-sn-partes">{d.partes.map((p, k) => p > 0 && <li key={PARTES[k]}><span>{PARTES[k]}</span><i aria-hidden="true">{[1, 2, 3, 4].map(z => <u key={z} className={z <= p ? NIVELES[p] : ''} />)}</i><b>{NIVEL_PARTE[p]}</b></li>)}</ul></Bloque>}

    {(d.siesta !== undefined || d.respira !== undefined) && <ul className="d-sn-datos">
      {d.siesta !== undefined && <Dato nombre="Siesta" valor={textoMinutos(d.siesta)} nota="Ese día, aparte de la noche" />}
      {d.respira !== undefined && <Dato nombre="Respiración cortada" valor={['No', 'Poca', 'Media', 'Mucha'][d.respira]} nota={RESPIRA[d.respira]} />}
    </ul>}

    {d.acuesta !== undefined && <p className="d-sn-siguiente">Tu Garmin {n.day === today ? 'recomienda' : 'recomendaba'} acostarte a las <b>{hhmm(d.acuesta)}</b>.</p>}
    {d.manana && <p className="d-sn-siguiente">{n.day === today ? 'Para hoy en la noche tu Garmin te pide' : 'Para la noche siguiente tu Garmin te pedía'} <b>{textoMinutos(d.manana)}</b>.</p>}
    <p className="d-sn-pie">{n.garmin ? n.corregida ? 'La corregiste tú, así que no cuenta como medida.' : 'Medido por tu Garmin. Es una guía, no un diagnóstico.' : 'La hora la pusiste tú.'}</p>
    <button type="button" className="d-btn blue wide" onClick={corregir}>{editar}</button>
  </div></Sheet>
}
