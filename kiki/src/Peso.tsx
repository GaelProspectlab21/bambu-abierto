import { useState } from 'react'
import { dateKey, type AppData, type BodyLog } from './lib/model'
import { massPlan, weightTrend } from './lib/coach'
import { conBascula, ponBascula } from './lib/bascula'
import { haptic } from './lib/haptic'
import { WeightChart } from './WeightChart'

type Commit = (update: (d: AppData) => AppData) => void
const ultimo = (data: AppData, k: 'weightKg' | 'heightCm') => [...data.body].filter(b => b[k]).sort((a, b) => b.day.localeCompare(a.day))[0]?.[k]

function Medida({ valor, unidad, nombre, paso, min, max, onChange }: { valor: number; unidad: string; nombre: string; paso: number; min: number; max: number; onChange: (n: number) => void }) {
  const pon = (n: number) => onChange(Math.max(min, Math.min(max, Math.round(n * 10) / 10)))
  return <div className="d-kg">
    <button type="button" className="d-btn white" aria-label={`Bajar ${nombre}`} onClick={() => { haptic(6); pon(valor - paso) }}>−</button>
    <div className="d-kg-val"><span><input type="number" inputMode="decimal" step={paso} min={min} max={max} value={valor || ''} aria-label={nombre} onChange={e => onChange(Number(e.target.value))} onBlur={() => pon(valor || min)} />{unidad}</span></div>
    <button type="button" className="d-btn white" aria-label={`Subir ${nombre}`} onClick={() => { haptic(6); pon(valor + paso) }}>+</button>
  </div>
}

export function Peso({ data, commit, onMessage, onCambio }: { data: AppData; commit: Commit; onMessage: (t: string) => void; onCambio?: (si: boolean) => void }) {
  const today = dateKey(), hoy = data.body.find(b => b.day === today)
  const [prendido, setPrendido] = useState(conBascula)
  const [peso, setPeso] = useState(hoy?.weightKg ?? ultimo(data, 'weightKg') ?? 50), [alto, setAlto] = useState(ultimo(data, 'heightCm') ?? 160), [verAlto, setVerAlto] = useState(false)
  const m = massPlan(data)
  const guarda = (p: Partial<BodyLog>, t: string) => {
    haptic(12)
    commit(d => { const ya = d.body.find(b => b.day === today); return { ...d, body: [...d.body.filter(b => b.day !== today), { ...(ya ?? { id: today, day: today }), ...p }] } })
    onMessage(t)
  }
  return <div className="d-card d-peso">
    <button type="button" role="switch" aria-checked={prendido} className={`d-toggle ${prendido ? 'on' : ''}`} onClick={() => { haptic(10); ponBascula(!prendido); setPrendido(!prendido); onCambio?.(!prendido) }}><span><b>Tengo báscula</b><small>Opcional. Préndelo solo si quieres anotar tu peso.</small></span><i aria-hidden="true" /></button>
    {prendido && <>
      <Medida valor={peso} unidad="kg" nombre="peso" paso={0.1} min={20} max={200} onChange={setPeso} />
      <button type="button" className="d-btn green wide" onClick={() => guarda({ weightKg: Math.max(20, Math.min(200, peso)) }, 'Peso guardado.')}>{hoy?.weightKg ? 'Cambiar el peso de hoy' : 'Guardar el peso de hoy'}</button>
      <p className="d-hint left">El peso cambia todos los días por el agua y la comida. Fíjate en el promedio de la semana.</p>
      {m.weekAvg !== null && <ul className="d-sn-cifras"><li><b>{m.weekAvg.toFixed(1)} kg</b><span>promedio de 7 días</span></li>{m.prevAvg !== null && <li><b>{m.prevAvg.toFixed(1)} kg</b><span>la semana anterior</span></li>}</ul>}
      {weightTrend(data, today).filter(w => w.avg !== null).length > 1 && <WeightChart simple weeks={weightTrend(data, today)} />}
      <button type="button" className="d-link" aria-expanded={verAlto} onClick={() => setVerAlto(!verAlto)}>{verAlto ? 'Ocultar estatura' : 'Anotar estatura'}</button>
      {verAlto && <><Medida valor={alto} unidad="cm" nombre="estatura" paso={0.5} min={100} max={220} onChange={setAlto} /><button type="button" className="d-btn white wide" onClick={() => guarda({ heightCm: Math.max(100, Math.min(220, alto)) }, 'Estatura guardada.')}>Guardar estatura</button></>}
    </>}
  </div>
}
