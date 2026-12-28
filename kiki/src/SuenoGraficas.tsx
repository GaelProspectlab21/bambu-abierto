import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { calidad, cumplio, desfase, duracion, textoMinutos, type Fases, type Metas, type Noche } from './lib/sueno'
import { hhmm, minutesOf } from './lib/reminders'

export type Dia = { day: string; n: Noche | null }
const INICIAL = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
const SEMANA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fecha = (day: string) => new Date(`${day}T12:00:00`)
export const nombreDia = (day: string) => { const d = fecha(day); return `${SEMANA[d.getDay()]} ${d.getDate()} ${MES[d.getMonth()]}` }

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

export const horasCorto = (min: number) => `${Math.floor(Math.round(min) / 60)}:${String(Math.round(min) % 60).padStart(2, '0')}`
export const FASES: { id: keyof Fases; nombre: string; i: number }[] = [{ id: 'profundo', nombre: 'Profundo', i: 0 }, { id: 'ligero', nombre: 'Ligero', i: 1 }, { id: 'rem', nombre: 'REM', i: 2 }, { id: 'despierto', nombre: 'Despierto', i: 3 }]
export type Vista = 'puntos' | 'horas' | 'horario' | 'pulso' | 'hrv' | 'bateria'
type Geo = { w: number; x: (i: number) => number; base: number; top: number; grueso: number; pocos: boolean; izq: number }

function Marco({ dias, onSel, alto, etiqueta, lee, children }: { dias: Dia[]; onSel: (n: Noche) => void; alto: number; etiqueta: string; lee: (n: Noche) => string; children: (g: Geo) => ReactNode }) {
  const { ref, w } = useAncho()
  const [sobre, setSobre] = useState<number | null>(null)
  const pocos = dias.length <= 10, izq = pocos ? 2 : 42, der = pocos ? 2 : 4
  const slot = (w - izq - der) / dias.length, base = alto - 30, top = 26
  const x = (i: number) => izq + slot * (i + 0.5)
  const n = sobre !== null ? dias[sobre]?.n : null
  return <div ref={ref} className="d-sn-graf" onPointerLeave={() => setSobre(null)}>
    <svg className="d-sn-svg" width={w} height={alto} viewBox={`0 0 ${w} ${alto}`} role="group" aria-label={etiqueta}>
      {sobre !== null && n && <rect x={izq + slot * sobre} y={0} width={slot} height={alto} rx={Math.min(12, slot / 3)} className="d-sn-sobre" />}
      {children({ w, x, base, top, grueso: pocos ? Math.min(34, slot * 0.62) : Math.max(4, slot - 3), pocos, izq })}
      {dias.map((d, i) => (pocos || (dias.length - 1 - i) % 7 === 0) && <text key={d.day} x={pocos || i < dias.length - 1 ? x(i) : w - der} y={alto - 8} textAnchor={!pocos && i === dias.length - 1 ? 'end' : 'middle'} className={`d-sn-eje ${i === dias.length - 1 ? 'on' : ''}`}>{pocos ? INICIAL[fecha(d.day).getDay()] : `${fecha(d.day).getDate()} ${MES[fecha(d.day).getMonth()]}`}</text>)}
      {dias.map((d, i) => d.n && <rect key={d.day} x={izq + slot * i} y={0} width={slot} height={alto} fill="transparent" className="d-sn-toca" role="button" tabIndex={0} aria-label={`${nombreDia(d.day)}, ${lee(d.n)}. Ver todos los datos`} onPointerEnter={e => { if (e.pointerType === 'mouse') setSobre(i) }} onFocus={() => setSobre(i)} onBlur={() => setSobre(null)} onClick={() => onSel(d.n!)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSel(d.n!) } }} />)}
    </svg>
    {n && sobre !== null && <p className="d-sn-globo" style={{ left: Math.max(76, Math.min(w - 76, x(sobre))) }}><b>{nombreDia(n.day)}</b>{lee(n)}</p>}
  </div>
}

const Reja = ({ g, y, t }: { g: Geo; y: number; t: string }) => g.pocos ? null : <g><line x1={g.izq} x2={g.w - 4} y1={y} y2={y} className="d-sn-reja" /><text x={g.izq - 6} y={y + 4} textAnchor="end" className="d-sn-eje">{t}</text></g>
const Riel = ({ g, i }: { g: Geo; i: number }) => g.pocos ? <rect x={g.x(i) - g.grueso / 2} y={g.top} width={g.grueso} height={g.base - g.top} rx={g.grueso / 2.6} className="d-sn-riel" /> : null

export function GraficaPuntos({ dias, onSel }: { dias: Dia[]; onSel: (n: Noche) => void }) {
  return <Marco dias={dias} onSel={onSel} alto={230} etiqueta={`Puntuación de ${dias.length} noches`} lee={n => n.puntos ? `${n.puntos}, ${calidad(n.puntos).nombre.toLowerCase()}` : 'Sin puntuación'}>{g => {
    const y = (p: number) => g.base - p / 100 * (g.base - g.top), r = Math.min(g.grueso / 2.6, 12)
    return <>{[0, 50, 100].map(t => <Reja key={t} g={g} y={y(t)} t={String(t)} />)}
      {dias.map((d, i) => <g key={d.day}><Riel g={g} i={i} />{d.n?.puntos && <><rect x={g.x(i) - g.grueso / 2} y={y(d.n.puntos)} width={g.grueso} height={g.base - y(d.n.puntos)} rx={r} className={`d-sn-cal ${calidad(d.n.puntos).id}`} />{g.pocos && <text x={g.x(i)} y={g.top - 9} textAnchor="middle" className="d-sn-valor">{d.n.puntos}</text>}</>}</g>)}</>
  }}</Marco>
}

export function GraficaHoras({ dias, metas, onSel }: { dias: Dia[]; metas: Metas; onSel: (n: Noche) => void }) {
  const id = useId(), hi = Math.max(metas.horas + 0.5, ...dias.map(d => (d.n?.minutos ?? 0) / 60))
  return <Marco dias={dias} onSel={onSel} alto={250} etiqueta={`Horas dormidas en ${dias.length} noches. Meta de ${metas.horas} horas`} lee={n => n.minutos ? textoMinutos(n.minutos) : 'Sin dato'}>{g => {
    const y = (h: number) => g.base - h / hi * (g.base - g.top), r = Math.min(g.grueso / 2.6, 12)
    return <>{[0, 3, 6, 9, 12].filter(t => t <= hi).map(t => <Reja key={t} g={g} y={y(t)} t={`${t} h`} />)}
      {dias.map((d, i) => {
        const m = d.n?.minutos
        if (!m) return <Riel key={d.day} g={g} i={i} />
        const a = g.x(i) - g.grueso / 2, arriba = y(m / 60), f = d.n!.fases, suma = f ? f.profundo + f.ligero + f.rem : 0
        let va = 0
        return <g key={d.day}><Riel g={g} i={i} /><clipPath id={`${id}${i}`}><rect x={a} y={arriba} width={g.grueso} height={g.base - arriba} rx={r} /></clipPath>
          <g clipPath={`url(#${id}${i})`}>{f && suma ? FASES.slice(0, 3).map(x => { const h = (g.base - arriba) * f[x.id] / suma, yy = g.base - va - h; va += h; return <rect key={x.id} x={a} y={yy} width={g.grueso} height={Math.max(0, h - (x.i < 2 ? 2 : 0))} className={`d-sn-f f${x.i}`} transform={x.i < 2 ? 'translate(0 2)' : undefined} /> }) : <rect x={a} y={arriba} width={g.grueso} height={g.base - arriba} className="d-sn-f f0" />}</g>
          {g.pocos && <text x={g.x(i)} y={g.top - 9} textAnchor="middle" className="d-sn-valor">{horasCorto(m)}</text>}</g>
      })}
      <line x1={g.izq} x2={g.w - 2} y1={y(metas.horas)} y2={y(metas.horas)} className="d-sn-meta-linea" /></>
  }}</Marco>
}

export function GraficaHorario({ dias, metas, onSel }: { dias: Dia[]; metas: Metas; onSel: (n: Noche) => void }) {
  const largo = duracion(metas.cama, metas.despertar), cero = minutesOf(metas.cama)
  const barras = dias.map(d => { if (!d.n?.inicio || !d.n.fin) return null; const a = desfase(d.n.inicio, metas.cama); return { a, b: a + duracion(d.n.inicio, d.n.fin) } })
  const lo = Math.min(0, ...barras.map(b => b?.a ?? 0)) - 25, hi = Math.max(largo, ...barras.map(b => b?.b ?? 0)) + 25
  const ticks: number[] = []
  for (let t = Math.ceil((lo + cero) / 120) * 120 - cero; t <= hi; t += 120) ticks.push(t)
  return <Marco dias={dias} onSel={onSel} alto={300} etiqueta={`Horario de ${dias.length} noches. Meta de ${metas.cama} a ${metas.despertar}`} lee={n => n.inicio && n.fin ? `${n.inicio} a ${n.fin}` : 'Sin hora'}>{g => {
    const y = (m: number) => g.top + (m - lo) / (hi - lo) * (g.base - g.top)
    return <>
      <rect x={g.izq} y={y(0)} width={g.w - g.izq - 2} height={y(largo) - y(0)} rx={10} className="d-sn-zona" />
      {ticks.map(t => <Reja key={t} g={g} y={y(t)} t={hhmm(t + cero)} />)}
      {barras.map((b, i) => b && <g key={dias[i].day}><rect x={g.x(i) - g.grueso / 2} y={y(b.a)} width={g.grueso} height={Math.max(6, y(b.b) - y(b.a))} rx={g.pocos ? 12 : g.grueso / 2} className={`d-sn-barra ${cumplio(dias[i].n!) ? 'ok' : 'mal'}`} />
        {g.pocos && <><text x={g.x(i)} y={y(b.a) - 6} textAnchor="middle" className="d-sn-valor chico">{dias[i].n!.inicio}</text><text x={g.x(i)} y={y(b.b) + 16} textAnchor="middle" className="d-sn-valor chico">{dias[i].n!.fin}</text></>}</g>)}
    </>
  }}</Marco>
}

export function GraficaLinea({ dias, onSel, valor, banda, unidad, nombre, clase }: { dias: Dia[]; onSel: (n: Noche) => void; valor: (n: Noche) => number | undefined; banda?: [number, number]; unidad: string; nombre: string; clase: string }) {
  const id = useId(), v = dias.map(d => d.n ? valor(d.n) : undefined), hay = v.filter((x): x is number => x !== undefined)
  const paso = Math.max(...hay, banda?.[1] ?? 0) - Math.min(...hay, banda?.[0] ?? Infinity) > 25 ? 10 : 5
  const lo = Math.floor((Math.min(...hay, banda?.[0] ?? Infinity) - 3) / paso) * paso, tope = Math.ceil((Math.max(...hay, banda?.[1] ?? 0) + 3) / paso) * paso, hi = (tope - lo) / paso % 2 ? tope + paso : tope
  return <Marco dias={dias} onSel={onSel} alto={230} etiqueta={`${nombre} en ${dias.length} noches`} lee={n => { const x = valor(n); return x === undefined ? 'Sin dato' : `${x} ${unidad}` }}>{g => {
    const y = (p: number) => g.base - 6 - (p - lo) / (hi - lo) * (g.base - g.top - 6)
    const tramos: number[][] = [[]]
    v.forEach((x, i) => { if (x !== undefined) tramos[tramos.length - 1].push(i); else if (tramos[tramos.length - 1].length) tramos.push([]) })
    const linea = (t: number[]) => t.map((i, k) => `${k ? 'L' : 'M'}${g.x(i)} ${y(v[i]!)}`).join('')
    return <g className={clase}><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--c)" stopOpacity=".42" /><stop offset="1" stopColor="var(--c)" stopOpacity="0" /></linearGradient></defs>
      {banda && <rect x={g.izq} y={y(banda[1])} width={g.w - g.izq - 2} height={y(banda[0]) - y(banda[1])} rx={8} className="d-sn-zona" />}
      {[lo, (lo + hi) / 2, hi].map(t => <Reja key={t} g={g} y={y(t)} t={String(Math.round(t))} />)}
      {tramos.filter(t => t.length > 1).map(t => <g key={t[0]}><path d={`${linea(t)}L${g.x(t[t.length - 1])} ${g.base}L${g.x(t[0])} ${g.base}Z`} fill={`url(#${id})`} /><path d={linea(t)} className="d-sn-linea" /></g>)}
      {v.map((x, i) => x !== undefined && (g.pocos || i === v.length - 1) && <g key={dias[i].day}><circle cx={g.x(i)} cy={y(x)} r={5.5} className="d-sn-punto" />{g.pocos && <text x={g.x(i)} y={y(x) - 12} textAnchor="middle" className="d-sn-valor">{x}</text>}</g>)}
    </g>
  }}</Marco>
}

export function GraficaBateria({ dias, onSel }: { dias: Dia[]; onSel: (n: Noche) => void }) {
  return <Marco dias={dias} onSel={onSel} alto={250} etiqueta={`Body Battery en ${dias.length} noches`} lee={n => n.detalle?.bateria ? `de ${n.detalle.bateria[0]} a ${n.detalle.bateria[1]}` : 'Sin dato'}>{g => {
    const y = (p: number) => g.base - p / 100 * (g.base - g.top)
    return <>{[0, 50, 100].map(t => <Reja key={t} g={g} y={y(t)} t={String(t)} />)}
      {dias.map((d, i) => { const b = d.n?.detalle?.bateria; return <g key={d.day}><Riel g={g} i={i} />{b && <><rect x={g.x(i) - g.grueso / 2} y={y(b[1])} width={g.grueso} height={Math.max(6, y(b[0]) - y(b[1]))} rx={Math.min(g.grueso / 2.6, 12)} className="d-sn-bat" />{g.pocos && <text x={g.x(i)} y={g.top - 9} textAnchor="middle" className="d-sn-valor">{b[1] >= b[0] ? '+' : ''}{b[1] - b[0]}</text>}</>}</g> })}</>
  }}</Marco>
}

export function GraficaMeses({ meses, unidad, nombre, onSel }: { meses: { mes: string; nombre: string; v: number | null }[]; unidad: string; nombre: string; onSel: (mes: string) => void }) {
  const { ref, w } = useAncho(), alto = 240, base = alto - 30, top = 30, slot = w / 12, grueso = Math.min(38, slot * 0.7)
  const hi = Math.max(1, ...meses.map(m => m.v ?? 0)), dice = (v: number) => unidad === 'h' ? horasCorto(v * 60) : String(Math.round(v))
  return <div ref={ref} className="d-sn-graf"><svg className="d-sn-svg" width={w} height={alto} viewBox={`0 0 ${w} ${alto}`} role="group" aria-label={`${nombre}, promedio de cada mes`}>
    {meses.map((m, i) => { const x = slot * (i + 0.5), h = m.v === null ? 0 : Math.max(4, m.v / hi * (base - top)); return <g key={m.mes}>
      <rect x={x - grueso / 2} y={top} width={grueso} height={base - top} rx={Math.min(8, grueso / 3)} className="d-sn-riel" />
      {m.v !== null && <><rect x={x - grueso / 2} y={base - h} width={grueso} height={h} rx={Math.min(8, grueso / 3)} className="d-sn-bat" /><text x={x} y={top - 9} textAnchor="middle" className="d-sn-valor chico">{dice(m.v)}</text></>}
      <text x={x} y={alto - 8} textAnchor="middle" className={`d-sn-eje ${i === 11 ? 'on' : ''}`}>{w < 520 ? m.nombre[0] : m.nombre.slice(0, 3)}</text>
      {m.v !== null && <rect x={slot * i} y={0} width={slot} height={alto} fill="transparent" className="d-sn-toca" role="button" tabIndex={0} aria-label={`${m.nombre} ${m.mes.slice(0, 4)}, ${dice(m.v)} ${unidad}. Abrir el mes`} onClick={() => onSel(m.mes)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSel(m.mes) } }} />}
    </g> })}
  </svg></div>
}

export function Anillo({ puntos, size = 176 }: { puntos: number; size?: number }) {
  const r = 78, c = 2 * Math.PI * r, arco = c * 0.75, q = calidad(puntos)
  return <svg className={`d-sn-anillo ${q.id}`} width={size} height={size} viewBox="0 0 184 184" role="img" aria-label={`Puntuación ${puntos} de 100, ${q.nombre}`}>
    <g transform="rotate(135 92 92)"><circle cx="92" cy="92" r={r} className="riel" strokeDasharray={`${arco} ${c}`} /><circle cx="92" cy="92" r={r} className="va" strokeDasharray={`${arco * puntos / 100} ${c}`} /></g>
    <text x="92" y="104" textAnchor="middle" className="num">{puntos}</text><text x="92" y="136" textAnchor="middle" className="cal">{q.nombre}</text>
  </svg>
}

export function TiraFases({ fases }: { fases: Fases }) {
  return <div className="d-sn-tira" role="img" aria-label={FASES.map(f => `${f.nombre} ${textoMinutos(fases[f.id])}`).join(', ')}>{FASES.map(f => fases[f.id] > 0 && <span key={f.id} className={`f${f.i}`} style={{ flexGrow: fases[f.id] }} />)}</div>
}

export function Curva({ puntos, inicio, fin, unidad, nombre, clase, banda }: { puntos: number[]; inicio: string; fin: string; unidad: string; nombre: string; clase: string; banda?: [number, number] }) {
  const { ref, w } = useAncho(), id = useId(), [en, setEn] = useState<number | null>(null)
  const alto = 156, base = alto - 26, top = 14, izq = 34, largo = duracion(inicio, fin), cero = minutesOf(inicio)
  const lo = Math.floor((Math.min(...puntos) - 3) / 10) * 10, tope = Math.ceil((Math.max(...puntos) + 3) / 10) * 10, hi = (tope - lo) / 10 % 2 ? tope + 10 : tope
  const x = (i: number) => izq + i / (puntos.length - 1) * (w - izq - 8), y = (v: number) => base - (v - lo) / (hi - lo) * (base - top)
  const suave = puntos.map((v, i) => (puntos[Math.max(0, i - 1)] + v * 2 + puntos[Math.min(puntos.length - 1, i + 1)]) / 4), sale = (i: number) => suave[Math.max(0, Math.min(suave.length - 1, i))]
  const d = suave.map((v, i) => i === 0 ? `M${x(0)} ${y(v)}` : `C${x(i - 1) + (x(i) - x(i - 1)) / 3} ${y(sale(i - 1) + (v - sale(i - 2)) / 6)} ${x(i) - (x(i) - x(i - 1)) / 3} ${y(v - (sale(i + 1) - sale(i - 1)) / 6)} ${x(i)} ${y(v)}`).join('')
  const mueve = (clientX: number, el: Element) => { const b = el.getBoundingClientRect(); setEn(Math.max(0, Math.min(puntos.length - 1, Math.round((clientX - b.left - izq) / (w - izq - 8) * (puntos.length - 1))))) }
  const minimo = puntos.indexOf(Math.min(...puntos)), i = en ?? minimo
  return <div ref={ref} className={`d-sn-curva ${clase}`}><p><b>{puntos[i]} {unidad}</b><span>{en === null ? 'lo más bajo, a las ' : 'a las '}{hhmm(cero + Math.round(i / (puntos.length - 1) * largo))}</span></p>
    <svg width={w} height={alto} viewBox={`0 0 ${w} ${alto}`} role="img" aria-label={`${nombre} de ${inicio} a ${fin}, de ${Math.min(...puntos)} a ${Math.max(...puntos)}`} onPointerDown={e => mueve(e.clientX, e.currentTarget)} onPointerMove={e => mueve(e.clientX, e.currentTarget)} onPointerLeave={() => setEn(null)}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--c)" stopOpacity=".45" /><stop offset="1" stopColor="var(--c)" stopOpacity="0" /></linearGradient></defs>
      {banda && banda[1] > lo && banda[0] < hi && <rect x={izq} y={y(Math.min(hi, banda[1]))} width={w - izq - 8} height={y(Math.max(lo, banda[0])) - y(Math.min(hi, banda[1]))} className="d-sn-zona" />}
      {[lo, (lo + hi) / 2, hi].map(t => <g key={t}><line x1={izq} x2={w - 8} y1={y(t)} y2={y(t)} className="d-sn-reja" /><text x={izq - 6} y={y(t) + 4} textAnchor="end" className="d-sn-eje">{t}</text></g>)}
      <path d={`${d}L${x(puntos.length - 1)} ${base}L${x(0)} ${base}Z`} fill={`url(#${id})`} /><path d={d} className="d-sn-linea" />
      <line x1={x(i)} x2={x(i)} y1={top} y2={base} className="d-sn-cruz" /><circle cx={x(i)} cy={y(suave[i])} r={6} className="d-sn-punto" />
      <text x={izq} y={alto - 6} className="d-sn-eje">{inicio}</text><text x={w - 8} y={alto - 6} textAnchor="end" className="d-sn-eje">{fin}</text>
    </svg></div>
}
