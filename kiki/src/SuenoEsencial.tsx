import { useState, type ReactNode } from 'react'
import type { AppData } from './lib/model'
import { esencialesSueno, FUENTES, type Parte } from './lib/consejosSueno'
import { haptic } from './lib/haptic'
import { Sheet } from './Sheet'
import { nombreDia } from './SuenoGraficas'

const DIBUJO: Record<Parte, ReactNode> = {
  duracion: <><circle className="i" cx="16" cy="16" r="12" /><path className="t" d="M16 9.5V16l4.4 2.8" /></>,
  estres: <><path className="i" d="M16 28C8 22.4 3.5 18 3.5 12.3A6.8 6.8 0 0 1 16 8.6a6.8 6.8 0 0 1 12.5 3.7C28.5 18 24 22.4 16 28Z" /><path className="t" d="M7.5 15.5h4.3l2.2-4 3.6 7.5 2-3.5h4.9" /></>,
  profundo: <><path className="i" d="M18 5.5a11.5 11.5 0 1 0 9.8 16.3A10 10 0 0 1 18 5.5Z" /><path className="l" d="M22.5 5.5h6l-6 6.5h6" /></>,
  rem: <><path className="i" d="M9.5 25.5a6.5 6.5 0 0 1-.8-12.9 8 8 0 0 1 15.3 1.5 5.8 5.8 0 0 1-.8 11.4H9.5Z" /><path className="g" d="m16 12.5 1.5 3.1 3.4.5-2.5 2.4.6 3.4-3-1.6-3 1.6.6-3.4-2.5-2.4 3.4-.5 1.5-3.1Z" /></>,
  ligero: <><path className="i" d="M27.5 4.5C16 4.5 8 11 7.5 21.5l-.3 2.3 2.3-.3C20 23 27.5 16 27.5 4.5Z" /><path className="t" d="M20 12 9.5 22.5" /><path className="l" d="m8 24-3.5 3.5" /></>,
  inquietud: <><path className="i" d="M16 7c6.5 0 11 4.6 13 9-2 4.4-6.5 9-13 9S5 20.4 3 16c2-4.4 6.5-9 13-9Z" /><circle className="g" cx="16" cy="16" r="5.2" /><circle className="i" cx="16" cy="16" r="2.2" /></>,
}
const COMO = ['', 'Mal', 'Regular', 'Bien', 'Muy bien']
const CON: Record<Parte, string> = { duracion: 'la duración', estres: 'el estrés', profundo: 'el sueño profundo', rem: 'el REM', ligero: 'el sueño ligero', inquietud: 'los despertares' }
const punto = (g: number) => { const a = (g - 90) * Math.PI / 180; return `${(50 + 44 * Math.cos(a)).toFixed(2)} ${(50 + 44 * Math.sin(a)).toFixed(2)}` }

function Aro({ id, nivel, size }: { id: Parte; nivel: number; size: number }) {
  return <svg className={`d-sn-aro ${id}`} viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
    <g className={`n${nivel}`}>{[0, 1, 2, 3].map(z => <path key={z} className={`r ${z < nivel ? 'on' : ''}`} d={`M${punto(z * 90 + 9)}A44 44 0 0 1 ${punto(z * 90 + 81)}`} />)}</g>
    <svg x="26" y="26" width="48" height="48" viewBox="0 0 32 32">{DIBUJO[id]}</svg>
  </svg>
}

export function EsencialesCard({ data, today }: { data: AppData; today: string }) {
  const e = esencialesSueno(data, today), [ver, setVer] = useState<Parte | null>(null)
  if (!e) return null
  const x = e.lista.find(y => y.id === ver)
  return <div className="d-card d-sn-esen">
    <h2>Lo esencial para una buena puntuación</h2>
    <p className="d-sn-dato">Así saliste {e.noche.day === today ? 'anoche' : `el ${nombreDia(e.noche.day)}`}. Toca una para saber más.</p>
    <div className="d-sn-losas">{e.lista.map(y => <button key={y.id} type="button" onClick={() => { haptic(8); setVer(y.id) }}>
      <Aro id={y.id} nivel={y.nivel} size={92} /><span>{y.nombre}</span>{y.dato && <b>{y.dato}</b>}{y.nivel > 0 && <small className={`d-sn-q${y.nivel}`}>{COMO[y.nivel]}</small>}
    </button>)}</div>
    {e.floja && <p className="d-sn-sube"><b>Empieza por {CON[e.floja.id]}</b><span>{e.floja.mejora}</span></p>}
    <p className="d-sn-pie">Fuente: Garmin. {FUENTES.map((f, i) => <span key={f.url}>{i > 0 && ' y '}<a href={f.url} target="_blank" rel="noreferrer">{f.nombre}</a></span>)}, en inglés.</p>
    {x && <Sheet title={x.nombre} onClose={() => setVer(null)}><div className="d-sn-una">
      <Aro id={x.id} nivel={x.nivel} size={148} />
      {x.dato && <strong>{x.dato}</strong>}
      {x.nivel > 0 && <b className={`d-sn-q${x.nivel}`}>{COMO[x.nivel]}</b>}
      {x.extra && <small>{x.extra}</small>}
      <p>{x.que}</p>
      <p className="d-sn-sube"><b>Para mejorar</b><span>{x.mejora}</span></p>
    </div></Sheet>}
  </div>
}
