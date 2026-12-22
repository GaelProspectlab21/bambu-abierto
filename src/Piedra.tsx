import { useMemo, useState, type CSSProperties } from 'react'
import type { AppData } from './lib/model'
import { dayScore, gardenStats } from './lib/jardin'
import { levelOf, totalXp, xpOn } from './lib/xp'
import { rankOf } from './lib/rangos'
import { haptic } from './lib/haptic'
import { Sheet } from './Sheet'
import { piedraDe } from './lib/piedra'

/**
 * Tu caña (22-dic): el elemento que roba la atención al abrir Hoy, como la piedra de Opal.
 * Una esfera de vidrio sobre una roca, en una cueva oscura, con TU caña adentro:
 *  - la caña crece un nudo por cada rango (Semilla 3 nudos, Bambú milenario 10);
 *  - las hojas son tu racha (una por cada 3 días, hasta 6);
 *  - la esfera se enciende con tu día: apagada en la mañana, dorada al 80%;
 *  - cada luz que gira alrededor es algo que hiciste hoy.
 * Todo es CSS y SVG con tokens (bambu.css, bloque "9. TU CAÑA"). Sin imágenes ni librerías.
 */
export function Piedra({ data, today, hechos, total }: { data: AppData; today: string; hechos: number; total: number }) {
  const [abierta, setAbierta] = useState(false)
  const [pulso, setPulso] = useState(0)
  const stats = useMemo(() => gardenStats(data, today), [data, today])
  const xp = useMemo(() => totalXp(data, today), [data, today])
  const lv = levelOf(xp)
  const { rank, next } = rankOf(lv.level)
  const pct = dayScore(data, today).pct
  const p = piedraDe({ tier: rank.tier, racha: stats.current, pct, hechos })
  const hoy = xpOn(data, today)
  const tocar = () => { haptic([10, 40, 18]); setPulso(n => n + 1); setAbierta(true) }

  return <section className={`pd pd-${p.estado}`} style={{ '--pd-luz': p.luz, '--rk': `var(--d-t${rank.tier})` } as CSSProperties} aria-label="Tu caña">
    <button type="button" className="pd-stage" onClick={tocar} aria-label={`Tu caña: ${rank.name}, ${p.frase}`}>
      <svg className="pd-rocas" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
        <path className="pd-roca far" d="M0 300V96c18-22 30-58 56-64 24-6 30 30 52 34 20 4 26-26 40-20 10 6 6 40 2 70-6 50-30 120-40 184z" />
        <path className="pd-roca far" d="M400 300V70c-16-10-34-50-58-44-22 6-22 38-44 46-16 6-30-12-40-2-10 12 4 46 8 84 6 58 24 104 30 146z" />
        <path className="pd-roca" d="M0 300V150c14-14 20-44 40-48 18-4 22 22 40 26 14 2 18 30 10 70-8 42-16 78-18 102z" />
        <path className="pd-roca" d="M400 300V140c-18-8-26-40-48-40-18 0-18 28-36 36-12 6-16 34-6 74 8 36 20 66 22 90z" />
      </svg>
      <span className="pd-bruma" aria-hidden="true" />
      <span className="pd-halo" aria-hidden="true" />
      <span key={pulso} className={`pd-orbe${pulso ? ' pulso' : ''}`} aria-hidden="true">
        <span className="pd-nebula"><i /><i /><i /></span>
        <span className="pd-polvo">{p.estrellas.map((s, i) => <i key={i} style={{ '--x': `${s.x}%`, '--y': `${s.y}%`, '--d': `${s.d}s`, '--s': s.s } as CSSProperties} />)}</span>
        <svg className="pd-cana" viewBox="0 0 120 200" aria-hidden="true">
          {p.nudos.map((n, i) => <g key={i}>
            <rect className="pd-tramo" x={n.x - 7} y={n.y} width="14" height={n.h} rx="6" />
            <rect className="pd-nudo" x={n.x - 8.5} y={n.y - 2} width="17" height="5" rx="2.5" />
          </g>)}
          {p.hojas.map((h, i) => <path key={i} className="pd-hoja" style={{ '--i': i } as CSSProperties} transform={`translate(${h.x} ${h.y}) rotate(${h.r})`} d="M0 0c10-6 26-6 38 0c-12 6-28 6-38 0z" />)}
          <ellipse className="pd-brote" cx={p.punta.x} cy={p.punta.y} rx="5" ry="8" />
        </svg>
        <span className="pd-vidrio" />
      </span>
      <span className="pd-luces" aria-hidden="true">{Array.from({ length: p.luces }, (_, i) => <i key={i} style={{ '--k': i, '--n': p.luces } as CSSProperties} />)}</span>
      <span className="pd-base" aria-hidden="true" />
    </button>
    <div className="pd-datos">
      <button type="button" onClick={tocar}><small>Tu día</small><b>{Math.round(pct * 100)}<em>%</em>{pct >= 0.8 && <span className="pd-up" aria-hidden="true">▲</span>}</b></button>
      <button type="button" onClick={tocar}><small>Hoy</small><b>{hoy}<em> XP</em></b></button>
      <button type="button" onClick={tocar}><small>Hechos</small><b>{hechos}<em> de {total}</em></b></button>
    </div>
    {abierta && <Sheet title="Tu caña" onClose={() => setAbierta(false)}>
      <p className="pd-frase">{p.frase}</p>
      <ul className="pd-reglas">
        <li><b>{p.nudos.length} nudos</b><span>Crece un nudo cada rango. Eres {rank.name}{next ? `, sigue ${next.name} en el nivel ${next.from}` : ''}.</span></li>
        <li><b>{p.hojas.length} {p.hojas.length === 1 ? 'hoja' : 'hojas'}</b><span>Sale una hoja cada 3 días de racha. Llevas {stats.current}.</span></li>
        <li><b>{Math.round(pct * 100)}% de luz</b><span>La esfera se enciende con tu día. Al 80% se pone dorada.</span></li>
        <li><b>{p.luces} {p.luces === 1 ? 'luz' : 'luces'}</b><span>Cada luz que gira es algo que hiciste hoy.</span></li>
      </ul>
      <p className="pd-falta">{lv.need - lv.into} XP para el nivel {lv.level + 1}.</p>
    </Sheet>}
  </section>
}
