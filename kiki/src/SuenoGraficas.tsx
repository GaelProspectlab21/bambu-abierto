import { useEffect, useRef, useState, type ReactNode } from 'react'
import { desfase, duracion, textoMinutos, type Fases, type Metas, type Noche } from './lib/sueno'
import { hhmm, minutesOf } from './lib/reminders'

export type Dia = { day: string; n: Noche | null }
const INICIAL = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
const SEMANA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fecha = (day: string) => new Date(`${day}T12:00:00`)
export const nombreDia = (day: string) => { const d = fecha(day); return `${SEMANA[d.getDay()]} ${d.getDate()} ${MES[d.getMonth()]}` }
export const cumplio = (n: Noche) => !!n.durmio && !!n.desperto

const L = 44, R = 6, T = 14

function useAncho() {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(320)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const o = new ResizeObserver(e => { const x = Math.round(e[0].contentRect.width); if (x > 0) setW(x) })
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return { ref, w }
}

function Marco({ dias, sel, onSel, alto, etiqueta, children, marcas = false }: { dias: Dia[]; sel: string | null; onSel: (day: string) => void; alto: number; etiqueta: string; marcas?: boolean; children: (g: { w: number; slot: number; x: (i: number) => number; base: number; grueso: number }) => ReactNode }) {
  const { ref, w } = useAncho()
  const pocos = dias.length <= 10
  const slot = (w - L - R) / dias.length, base = alto - (marcas && pocos ? 42 : 24)
  const x = (i: number) => L + slot * (i + 0.5)
  return <div ref={ref}><svg className="d-sn-svg" width={w} height={alto} viewBox={`0 0 ${w} ${alto}`} role="img" aria-label={etiqueta}>
    {children({ w, slot, x, base, grueso: Math.min(24, Math.max(5, slot - (pocos ? 14 : 3))) })}
    {dias.map((d, i) => (pocos || (dias.length - 1 - i) % 7 === 0) && <text key={d.day} x={x(i)} y={base + 18} textAnchor={!pocos && i === dias.length - 1 ? 'end' : 'middle'} className={`d-sn-eje ${d.day === sel ? 'on' : ''}`}>{pocos ? INICIAL[fecha(d.day).getDay()] : `${fecha(d.day).getDate()} ${MES[fecha(d.day).getMonth()]}`}</text>)}
    {marcas && pocos && dias.map((d, i) => d.n && <text key={d.day} x={x(i)} y={base + 37} textAnchor="middle" className={`d-sn-marca ${cumplio(d.n) ? 'ok' : 'mal'}`}>{cumplio(d.n) ? '✓' : '×'}</text>)}
    {dias.map((d, i) => <rect key={d.day} x={L + slot * i} y={0} width={slot} height={alto} fill="transparent" onPointerEnter={e => { if (d.n && e.pointerType === 'mouse') onSel(d.day) }} onClick={() => { if (d.n) onSel(d.day) }} />)}
  </svg></div>
}

export function GraficaHorario({ dias, metas, sel, onSel }: { dias: Dia[]; metas: Metas; sel: string | null; onSel: (day: string) => void }) {
  const largo = duracion(metas.cama, metas.despertar)
  const barras = dias.map(d => { if (!d.n?.inicio || !d.n.fin) return null; const a = desfase(d.n.inicio, metas.cama); return { a, b: a + duracion(d.n.inicio, d.n.fin) } })
  const cero = minutesOf(metas.cama)
  const lo = Math.floor((Math.min(0, ...barras.map(b => b?.a ?? 0)) - 20 + cero) / 60) * 60 - cero
  const hi = Math.ceil((Math.max(largo, ...barras.map(b => b?.b ?? 0)) + 20 + cero) / 60) * 60 - cero
  const ticks: number[] = []
  for (let t = Math.ceil((lo + cero) / 120) * 120 - cero; t <= hi; t += 120) ticks.push(t)
  return <Marco dias={dias} sel={sel} onSel={onSel} alto={256} marcas etiqueta={`Horario de ${dias.length} noches. Meta de ${metas.cama} a ${metas.despertar}`}>{({ w, x, base, grueso }) => {
    const y = (m: number) => T + (m - lo) / (hi - lo) * (base - T)
    return <>
      {ticks.map(t => <g key={t}><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} className="d-sn-reja" /><text x={L - 8} y={y(t) + 4} textAnchor="end" className="d-sn-eje">{hhmm(t + cero)}</text></g>)}
      {barras.map((b, i) => b && <rect key={dias[i].day} x={x(i) - grueso / 2} y={y(b.a)} width={grueso} height={Math.max(4, y(b.b) - y(b.a))} rx={Math.min(4, grueso / 2)} className={`d-sn-barra ${cumplio(dias[i].n!) ? 'ok' : 'mal'} ${sel && dias[i].day !== sel ? 'baja' : ''}`} />)}
      {[0, largo].map(m => <line key={m} x1={L} x2={w - R} y1={y(m)} y2={y(m)} className="d-sn-meta-linea" />)}
    </>
  }}</Marco>
}

export function GraficaHoras({ dias, metas, sel, onSel }: { dias: Dia[]; metas: Metas; sel: string | null; onSel: (day: string) => void }) {
  const hi = Math.max(metas.horas + 1, ...dias.map(d => Math.ceil((d.n?.minutos ?? 0) / 60)))
  const ticks = [0, 3, 6, 9, 12, 15, 18].filter(t => t <= hi)
  return <Marco dias={dias} sel={sel} onSel={onSel} alto={196} etiqueta={`Horas dormidas en ${dias.length} noches. Meta de ${metas.horas} horas`}>{({ w, x, base, grueso }) => {
    const y = (h: number) => base - h / hi * (base - T)
    return <>
      {ticks.map(t => <g key={t}><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} className="d-sn-reja" /><text x={L - 8} y={y(t) + 4} textAnchor="end" className="d-sn-eje">{t} h</text></g>)}
      {dias.map((d, i) => { if (!d.n?.minutos) return null; const top = y(d.n.minutos / 60), r = Math.min(4, grueso / 2), a = x(i) - grueso / 2, b = a + grueso; return <path key={d.day} d={`M${a} ${base}V${top + r}Q${a} ${top} ${a + r} ${top}H${b - r}Q${b} ${top} ${b} ${top + r}V${base}Z`} className={`d-sn-barra horas ${sel && d.day !== sel ? 'baja' : ''}`} /> })}
      <line x1={L} x2={w - R} y1={y(metas.horas)} y2={y(metas.horas)} className="d-sn-meta-linea" />
    </>
  }}</Marco>
}

export function GraficaPuntos({ dias, sel, onSel }: { dias: Dia[]; sel: string | null; onSel: (day: string) => void }) {
  return <Marco dias={dias} sel={sel} onSel={onSel} alto={176} etiqueta={`Puntuación de sueño en ${dias.length} noches, de 0 a 100`}>{({ w, x, base }) => {
    const y = (p: number) => base - p / 100 * (base - T)
    const tramos: string[][] = [[]]
    dias.forEach((d, i) => { if (d.n?.puntos) tramos[tramos.length - 1].push(`${x(i)},${y(d.n.puntos)}`); else if (tramos[tramos.length - 1].length) tramos.push([]) })
    const ultimo = dias.reduce((k, d, i) => d.n?.puntos ? i : k, -1)
    const marca = dias.findIndex(d => d.day === sel && !!d.n?.puntos)
    return <>
      {[0, 50, 100].map(t => <g key={t}><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} className="d-sn-reja" /><text x={L - 8} y={y(t) + 4} textAnchor="end" className="d-sn-eje">{t}</text></g>)}
      {tramos.filter(t => t.length > 1).map(t => <polyline key={t[0]} points={t.join(' ')} className="d-sn-linea" />)}
      {marca >= 0 && <line x1={x(marca)} x2={x(marca)} y1={T} y2={base} className="d-sn-cruz" />}
      {dias.map((d, i) => d.n?.puntos && (dias.length <= 10 || i === marca || i === ultimo) ? <circle key={d.day} cx={x(i)} cy={y(d.n.puntos)} r={i === marca ? 6 : 4.5} className="d-sn-punto" /> : null)}
    </>
  }}</Marco>
}

const FASES: { id: keyof Fases; nombre: string }[] = [{ id: 'profundo', nombre: 'Profundo' }, { id: 'ligero', nombre: 'Ligero' }, { id: 'rem', nombre: 'REM' }, { id: 'despierto', nombre: 'Despierto' }]
export function BarraFases({ fases }: { fases: Fases }) {
  const total = FASES.reduce((s, f) => s + fases[f.id], 0)
  if (!total) return null
  return <div className="d-sn-fases">
    <div className="d-sn-tira" role="img" aria-label={FASES.map(f => `${f.nombre} ${textoMinutos(fases[f.id])}`).join(', ')}>{FASES.map((f, i) => fases[f.id] > 0 && <span key={f.id} className={`f${i}`} style={{ flexGrow: fases[f.id] }}>{fases[f.id] / total >= 0.14 ? `${Math.round(fases[f.id] / total * 100)}%` : ''}</span>)}</div>
    <ul>{FASES.map((f, i) => <li key={f.id}><i className={`f${i}`} aria-hidden="true" /><span>{f.nombre}</span><b>{textoMinutos(fases[f.id])}</b></li>)}</ul>
  </div>
}
