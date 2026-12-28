import { useState } from 'react'
import type { AppData } from './lib/model'
import { anioSueno, calidad, cumplio, textoMinutos, type MesSueno, type Noche } from './lib/sueno'
import { haptic } from './lib/haptic'
import { Sheet } from './Sheet'
import { nombreDia } from './SuenoGraficas'

type Color = 'puntos' | 'hora'
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
export const nombreMes = (mes: string) => MESES[Number(mes.slice(5)) - 1]
const hueco = (m: MesSueno) => (new Date(`${m.dias[0].day}T12:00:00`).getDay() + 6) % 7
const tono = (n: Noche | null, c: Color) => !n ? '' : c === 'puntos' ? n.puntos ? calidad(n.puntos).id : '' : n.durmio === undefined ? '' : cumplio(n) ? 'ok' : 'mal'
const pct = (m: { bien: number; contadas: number }) => m.contadas ? Math.round(m.bien / m.contadas * 100) : null

function Clave({ color }: { color: Color }) {
  return <ul className="d-sn-clave">{color === 'puntos'
    ? [['excelente', '90 o más'], ['buena', '80 a 89'], ['regular', '60 a 79'], ['mala', 'menos de 60']].map(([id, t]) => <li key={id}><i className={id} />{t}</li>)
    : <><li><i className="ok" />A tu hora</li><li><i className="mal" />Fallaste</li></>}</ul>
}

export function MesSuenoHoja({ data, today, mes, color, abrir, cambiar, onClose }: { data: AppData; today: string; mes: string; color: Color; abrir: (n: Noche) => void; cambiar: (mes: string) => void; onClose: () => void }) {
  const { meses } = anioSueno(data, today), i = meses.findIndex(m => m.mes === mes), m = meses[i]
  if (!m) return null
  const ir = (x: MesSueno | undefined, t: string, s: string) => <button type="button" className="d-sn-ir" disabled={!x} aria-label={t} onClick={() => { if (x) { haptic(8); cambiar(x.mes) } }}>{s}</button>
  return <Sheet title="Tu mes" tall onClose={onClose}><div className="d-sn-detalle">
    <nav>{ir(meses[i - 1], 'Mes anterior', '‹')}<b>{nombreMes(m.mes)} {m.mes.slice(0, 4)}</b>{ir(meses[i + 1], 'Mes siguiente', '›')}</nav>
    <ul className="d-sn-cifras">
      {m.puntos !== null && <li><b>{Math.round(m.puntos)}</b><span>puntos</span></li>}
      {m.minutos !== null && <li><b>{textoMinutos(m.minutos)}</b><span>por noche</span></li>}
      {m.contadas > 0 && <li><b>{m.bien} de {m.contadas}</b><span>a tu hora</span></li>}
    </ul>
    {!m.con.length && <p className="d-hint">Ese mes no tiene noches guardadas.</p>}
    <div className="d-sn-mes">
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, k) => <small key={k} aria-hidden="true">{d}</small>)}
      {m.dias.map(({ day, n }, k) => {
        const lugar = k ? undefined : { gridColumnStart: hueco(m) + 1 }, num = Number(day.slice(8))
        return n ? <button key={day} type="button" style={lugar} className={`d-sn-dia ${tono(n, color)}`} onClick={() => abrir(n)} aria-label={`${nombreDia(day)}, ${n.puntos ? `${n.puntos} puntos, ` : ''}${cumplio(n) ? 'a tu hora' : 'fallaste'}. Ver todos los datos`}><small>{num}</small><b>{color === 'puntos' && n.puntos ? n.puntos : cumplio(n) ? '✓' : '×'}</b></button>
          : <span key={day} style={lugar} className="d-sn-dia nada"><small>{num}</small></span>
      })}
    </div>
    <Clave color={color} />
    <p className="d-sn-pista-toca">Toca una noche para ver todos sus datos</p>
  </div></Sheet>
}

export function AnioSuenoCard({ data, today, color, setColor, abrirMes }: { data: AppData; today: string; color: Color; setColor: (c: Color) => void; abrirMes: (mes: string) => void }) {
  const a = anioSueno(data, today), hayPuntos = a.puntos !== null, c = hayPuntos ? color : 'hora', p = pct(a)
  const [ver, setVer] = useState(false)
  if (!a.con.length) return null
  const dice = (m: MesSueno) => m.puntos !== null ? `${Math.round(m.puntos)} puntos` : `${pct(m)}% a tu hora`
  return <div className="d-card d-sn-anio">
    <div className="d-sn-cabeza"><h2>Tu año</h2><span className="d-hint">{a.con.length} {a.con.length === 1 ? 'noche' : 'noches'}</span></div>
    <ul className="d-sn-cifras">
      {a.puntos !== null && <li><b>{Math.round(a.puntos)}</b><span>puntos en promedio</span></li>}
      {a.minutos !== null && <li><b>{textoMinutos(a.minutos)}</b><span>por noche</span></li>}
      {p !== null && <li><b>{p}%</b><span>a tu hora</span></li>}
      {a.racha > 1 && <li><b>{a.racha}</b><span>noches, tu mejor racha</span></li>}
    </ul>
    {hayPuntos && <div className="d-chips" role="group" aria-label="Color del calendario">{([['puntos', 'Puntuación'], ['hora', 'A tu hora']] as const).map(([id, t]) => <button key={id} type="button" className={c === id ? 'on' : ''} aria-pressed={c === id} onClick={() => { haptic(8); setColor(id) }}>{t}</button>)}</div>}
    <div className="d-sn-meses">{a.meses.map(m => <button key={m.mes} type="button" className="d-sn-mini" onClick={() => { haptic(8); abrirMes(m.mes) }} aria-label={`${nombreMes(m.mes)} ${m.mes.slice(0, 4)}, ${m.con.length ? `${m.con.length} noches, ${dice(m)}` : 'sin noches'}. Abrir el mes`}>
      <b>{nombreMes(m.mes).slice(0, 3)}</b>
      <span aria-hidden="true">{m.dias.map(({ day, n }, k) => <i key={day} style={k ? undefined : { gridColumnStart: hueco(m) + 1 }} className={`${tono(n, c)} ${day === today ? 'hoy' : ''}`} />)}</span>
    </button>)}</div>
    <Clave color={c} />
    {a.mejor && a.peor && <div className="d-sn-extremos">
      <button type="button" onClick={() => abrirMes(a.mejor!.mes)}><small>Tu mejor mes</small><b>{nombreMes(a.mejor.mes)}</b><span>{dice(a.mejor)}</span></button>
      <button type="button" onClick={() => abrirMes(a.peor!.mes)}><small>El que más costó</small><b>{nombreMes(a.peor.mes)}</b><span>{dice(a.peor)}</span></button>
    </div>}
    <button type="button" className="d-link" aria-expanded={ver} onClick={() => setVer(!ver)}>{ver ? 'Ocultar la tabla' : 'Ver mes por mes'}</button>
    {ver && <table className="d-sn-tabla-anio"><thead><tr><th>Mes</th>{hayPuntos && <th>Puntos</th>}<th>Horas</th><th>A tu hora</th></tr></thead><tbody>{[...a.meses].reverse().filter(m => m.con.length).map(m => <tr key={m.mes}><th scope="row"><button type="button" onClick={() => abrirMes(m.mes)}>{nombreMes(m.mes)}</button></th>{hayPuntos && <td>{m.puntos !== null ? Math.round(m.puntos) : 'Sin dato'}</td>}<td>{m.minutos !== null ? textoMinutos(m.minutos) : 'Sin dato'}</td><td>{m.bien} de {m.contadas}</td></tr>)}</tbody></table>}
  </div>
}
