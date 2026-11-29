import type { ReactNode } from 'react'
import { proximosDias, REPITE_TXT } from './lib/tareas'
import { REPITE, type Repite } from './lib/personal'
import { playSound } from './lib/sounds'
import { fmtDay } from './ui'

/**
 * v12: elegir el día de una tarea. Una tira de 14 días (lo que más se usa, en un toque) y, para algo
 * más lejano, el calendario del teléfono. "Sin fecha" queda al final. `children` va en esa misma fila
 * (ahí vive el selector de repetir).
 */
export function DiaPicker({ today, value, onPick, sinFecha = true, children }: { today: string; value?: string; onPick: (day: string | undefined) => void; sinFecha?: boolean; children?: ReactNode }) {
  const dias = proximosDias(today, 14)
  const lejos = value && !dias.some(d => d.day === value)
  return <div className="dia-picker">
    <div className="dia-tira" role="radiogroup" aria-label="Día de la tarea">{dias.map(d => <button key={d.day} type="button" role="radio" aria-checked={value === d.day} className={value === d.day ? 'on' : ''} onClick={() => { playSound('pick'); onPick(d.day) }}>
      <small>{d.nombre}</small><b>{d.num}</b>
    </button>)}</div>
    <div className="dia-extra">
      <label className={`d-btn white small dia-cal ${lejos ? 'on' : ''}`}>{lejos ? fmtDay(value, new Date(`${today}T12:00:00`)) : 'Otra fecha'}
        <input type="date" min={today} value={lejos ? value : ''} onChange={e => { if (e.target.value) { playSound('pick'); onPick(e.target.value) } }} aria-label="Elegir otra fecha" />
      </label>
      {sinFecha && <button type="button" className={`d-btn white small ${value === undefined ? 'on' : ''}`} onClick={() => onPick(undefined)}>Sin fecha</button>}
      {children}
    </div>
  </div>
}

/**
 * v13: cada cuánto vuelve una tarea. Es un select nativo vestido de botón: en el iPhone abre la rueda
 * del sistema, que se usa con el pulgar y no ocupa pantalla.
 */
export function RepetirPicker({ value, onPick }: { value?: Repite; onPick: (cada: Repite | undefined) => void }) {
  return <label className={`d-btn white small dia-repite ${value ? 'on' : ''}`}>{value ? REPITE_TXT[value] : 'No se repite'}
    <select value={value ?? ''} aria-label="Cada cuánto se repite" onChange={e => { playSound('pick'); onPick((REPITE as readonly string[]).includes(e.target.value) ? e.target.value as Repite : undefined) }}>
      <option value="">No se repite</option>
      {REPITE.map(r => <option key={r} value={r}>{REPITE_TXT[r]}</option>)}
    </select>
  </label>
}
