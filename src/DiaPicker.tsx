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
const SEMANA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const LARGA = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
/** "Mañana, martes 2 de diciembre". Lo relativo primero porque así se piensa una tarea. */
export function fechaLarga(day: string, today: string): string {
  const larga = LARGA.format(new Date(`${day}T12:00:00`)).replace(',', '')
  const dif = Math.round((Date.parse(`${day}T12:00:00`) - Date.parse(`${today}T12:00:00`)) / 86400000)
  const rel = dif === 0 ? 'Hoy' : dif === 1 ? 'Mañana' : dif === 2 ? 'Pasado mañana' : ''
  return rel ? `${rel}, ${larga}` : larga.charAt(0).toUpperCase() + larga.slice(1)
}

export function DiaPicker({ today, value, onPick, sinFecha = true, children }: { today: string; value?: string; onPick: (day: string | undefined) => void; sinFecha?: boolean; children?: ReactNode }) {
  const dias = proximosDias(today, 14)
  const lejos = value && !dias.some(d => d.day === value)
  return <div className="dia-picker">
    {/* v14: fechas con mejor letra (voto de Gael). Día de la semana en versalitas, número grande en Fraunces,
        el mes solo donde empieza, y abajo la fecha elegida escrita completa para que no haya duda. */}
    <div className="dia-tira" role="radiogroup" aria-label="Día de la tarea">{dias.map((d, i) => {
      const fecha = new Date(`${d.day}T12:00:00`)
      const semana = SEMANA[fecha.getDay()]
      const mes = i === 0 || d.num === 1 ? MESES[fecha.getMonth()] : ''
      return <button key={d.day} type="button" role="radio" aria-checked={value === d.day} aria-label={fechaLarga(d.day, today)} className={`${value === d.day ? 'on' : ''} ${i === 0 ? 'hoy' : ''}`} onClick={() => { playSound('pick'); onPick(d.day) }}>
        <small>{i === 0 ? 'hoy' : semana}</small><b>{d.num}</b><i>{mes}</i>
      </button>
    })}</div>
    <p className={`dia-elegido ${value ? '' : 'vacio'}`} aria-live="polite">{value ? fechaLarga(value, today) : 'Sin fecha'}</p>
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
