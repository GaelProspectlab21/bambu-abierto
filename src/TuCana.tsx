import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import type { AppData } from './lib/model'
import { dayScore, gardenStats } from './lib/jardin'
import { levelOf, totalXp, xpOn } from './lib/xp'
import { haptic } from './lib/haptic'
import { Sheet } from './Sheet'
import { canaDe, LIENZO } from './lib/cana'

const llave = (dia: string) => `bambu.cana.vistos.${dia}`
const leerVistos = (dia: string): number[] => { try { return (localStorage.getItem(llave(dia)) ?? '').split(',').filter(Boolean).map(Number) } catch { return [] } }

/**
 * Tu caña (v2, 22-dic): el objeto de Hoy, de pie sobre la página como la piedra de Opal, sin cueva ni esfera.
 * Cada tramo es un paso de hoy; los que encendiste desde la última vez que la viste crecen al abrir.
 * Tocarla abre qué falta, tus anillos y cómo crece. Dibujo y lógica en lib/cana.ts; CSS en bambu.css, "9. TU CAÑA".
 */
export function TuCana({ data, today, pasos, ahora, faltan, anillos }: { data: AppData; today: string; pasos: number[]; ahora: number; faltan: { label: string; ir: () => void }[]; anillos?: ReactNode }) {
  const [abierta, setAbierta] = useState(false)
  const stats = useMemo(() => gardenStats(data, today), [data, today])
  const pct = dayScore(data, today).pct
  const c = canaDe({ pasos, ahora, racha: stats.current, pct })
  const { hechos, total } = c
  const hoy = xpOn(data, today)
  const lv = levelOf(totalXp(data, today))
  // Reacción al progreso: lo encendido desde la última vista crece; después se guarda como visto.
  const encendidos = c.tramos.flatMap((t, i) => t.estado === 'ok' ? [i] : [])
  const firma = encendidos.join(',')
  const [vistos, setVistos] = useState(() => leerVistos(today))
  useEffect(() => {
    const t = window.setTimeout(() => { try { localStorage.setItem(llave(today), firma) } catch { /* sin espacio */ } setVistos(encendidos) }, 1800)
    return () => window.clearTimeout(t)
  }, [firma, today]) // eslint-disable-line react-hooks/exhaustive-deps
  const nuevos = encendidos.filter(i => !vistos.includes(i))
  const abrir = () => { haptic([10, 40, 18]); setAbierta(true) }
  const por = Math.round(pct * 100)

  return <div className={`tc tc-${c.estado}`} style={{ '--tc-luz': c.luz } as CSSProperties}>
    <button type="button" className="tc-escena" onClick={abrir} aria-label={`Tu caña: ${por}% de tu día, ${hechos} de ${total} hechos. Toca para ver qué falta.`}>
      <span className="tc-luz" aria-hidden="true" />
      <svg className="tc-cana" viewBox={`0 0 ${LIENZO.w} ${LIENZO.h}`} aria-hidden="true">
        <defs>
          <linearGradient id="tc-laca" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" className="tc-laca-a" /><stop offset=".55" className="tc-laca-b" /><stop offset="1" className="tc-laca-c" />
          </linearGradient>
        </defs>
        <g className="tc-tallo">
          {c.tramos.map((t, i) => <g key={i} className={`tc-t ${t.estado}${nuevos.includes(i) ? ' nuevo' : ''}`} style={{ '--i': nuevos.indexOf(i) } as CSSProperties}>
            <rect className="tc-tramo" x={t.x - 17} y={t.y} width="34" height={t.h} rx="11" />
            {t.lleno > 0 && t.lleno < 1 && <rect className="tc-parcial" x={t.x - 17} y={t.y + t.h * (1 - t.lleno)} width="34" height={t.h * t.lleno} rx={Math.min(11, t.h * t.lleno / 2)} />}
            {<rect className="tc-brillo" x={t.x - 11} y={t.y + 6} width="5" height={Math.max(4, t.h - 12)} rx="2.5" />}
            {i > 0 && <rect className="tc-nudo" x={t.x - 20} y={t.y + t.h + 1} width="40" height="4" rx="2" />}
          </g>)}
          {c.hojas.map((h, i) => <path key={i} className="tc-hoja" style={{ '--i': i } as CSSProperties} transform={`translate(${h.x} ${h.y}) rotate(${h.r})`} d="M0 0c12-8 32-8 48 0c-16 8-36 8-48 0z" />)}
          <path className="tc-brote" d={`M${c.punta.x} ${c.punta.y}c-6-8-6-18 0-26c6 8 6 18 0 26z`} />
        </g>
      </svg>
      <span className="tc-suelo" aria-hidden="true" />
    </button>
    <button type="button" className="tc-cifra" onClick={abrir} aria-hidden="true" tabIndex={-1}>
      <small>Tu día</small>
      <b>{por}<em>%</em></b>
      <span><strong>{hechos} de {total}</strong> hechos · <strong>{hoy}</strong> XP · racha <strong>{stats.current}</strong></span>
    </button>
    {abierta && <Sheet title="Tu caña" onClose={() => setAbierta(false)}>
      <p className="tc-frase">{c.frase}</p>
      {faltan.length > 0 && <section className="tc-bloque">
        <h3>Te falta hoy</h3>
        <ul className="tc-faltan">{faltan.map(f => <li key={f.label}><button type="button" onClick={() => { setAbierta(false); f.ir() }}><span>{f.label}</span><i aria-hidden="true">›</i></button></li>)}</ul>
      </section>}
      {anillos && <section className="tc-bloque"><h3>Tus anillos</h3>{anillos}</section>}
      <section className="tc-bloque">
        <h3>Cómo crece</h3>
        <ul className="tc-reglas">
          <li><b>{c.tramos.length} tramos</b><span>Cada uno es un paso de hoy. Se enciende al hacerlo.</span></li>
          <li><b>{c.hojas.length} {c.hojas.length === 1 ? 'hoja' : 'hojas'}</b><span>Sale una hoja cada 3 días de racha. Llevas {stats.current}.</span></li>
          <li><b>Dorada al 80%</b><span>La luz de atrás sube con tu día. Al 80% la caña se pone de oro.</span></li>
        </ul>
        <p className="tc-falta">{lv.need - lv.into} XP para el nivel {lv.level + 1}.</p>
      </section>
    </Sheet>}
  </div>
}
