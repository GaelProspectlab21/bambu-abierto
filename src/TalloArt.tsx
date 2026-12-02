import { useEffect, useId, useState, type CSSProperties } from 'react'

export type PoseEntrenador = 'coach' | 'flex' | 'rest' | 'cheer' | 'ok'

/** Cada pose usa una imagen de Ricardo (29-nov, public/img/tallo/capas): el cuerpo completo más piezas
 *  sueltas (brote de la cabeza y brazos) que se animan aparte. */
type Imagen = 'silbato' | 'flex' | 'descansa' | 'festeja' | 'ok'
const IMAGEN: Record<PoseEntrenador, Imagen> = { coach: 'silbato', flex: 'flex', rest: 'descansa', cheer: 'festeja', ok: 'ok' }

type Pieza = { x: number; y: number; w: number; h: number; o: [number, number] }
/** Párpado pintado encima del ojo con el color de la piel (a, b) para que parpadee sin otra imagen. */
type Ojo = { cx: number; cy: number; rx: number; ry: number; a: string; b: string }
type Capa = { brote: Pieza; izq?: Pieza; der?: Pieza; ojos: Ojo[] }
const CAPAS: Record<Imagen, Capa> = {
  flex: { brote: { x: 231, y: 37, w: 127, h: 65, o: [295, 96] }, izq: { x: 85, y: 170, w: 144, h: 188, o: [214, 292] }, der: { x: 365, y: 170, w: 150, h: 188, o: [386, 292] }, ojos: [{ cx: 296, cy: 173, rx: 19, ry: 9, a: '#acd349', b: '#b3d74d' }, { cx: 344.5, cy: 173, rx: 13.5, ry: 9, a: '#c7df6f', b: '#73a52e' }] },
  ok: { brote: { x: 215, y: 36, w: 128, h: 66, o: [278, 96] }, izq: { x: 183, y: 187, w: 45, h: 58, o: [204, 242] }, ojos: [{ cx: 284, cy: 172.5, rx: 19, ry: 9.5, a: '#b4d752', b: '#b5d951' }, { cx: 333.5, cy: 173, rx: 13.5, ry: 9, a: '#c4db6d', b: '#79a927' }] },
  silbato: { brote: { x: 195, y: 42, w: 123, h: 62, o: [255, 98] }, der: { x: 343, y: 234, w: 116, h: 94, o: [342, 290] }, ojos: [{ cx: 257, cy: 182, rx: 19, ry: 9, a: '#afd850', b: '#b8d952' }, { cx: 304.5, cy: 182, rx: 14.5, ry: 9, a: '#c8e368', b: '#84b72a' }] },
  festeja: { brote: { x: 227, y: 29, w: 126, h: 59, o: [285, 82] }, izq: { x: 109, y: 57, w: 82, h: 96, o: [156, 150] }, der: { x: 406, y: 45, w: 85, h: 98, o: [446, 140] }, ojos: [] },
  descansa: { brote: { x: 259, y: 80, w: 125, h: 62, o: [322, 137] }, ojos: [{ cx: 299.5, cy: 218, rx: 19.5, ry: 11, a: '#b0d74f', b: '#9ec345' }, { cx: 350.5, cy: 230.5, rx: 14.5, ry: 8.5, a: '#c4e062', b: '#618f2a' }] },
}
const NOMBRE: Record<PoseEntrenador, string> = { coach: 'con su silbato', flex: 'sacando músculo', rest: 'descansando con su toalla', cheer: 'festejando', ok: 'con el pulgar arriba' }
const origen = (o: [number, number]): CSSProperties => ({ transformOrigin: `${o[0]}px ${o[1]}px` })

/**
 * Tallo, el entrenador: el bambú musculoso en 3D de Ricardo, animado por piezas (respira, se mece el
 * brote de la cabeza, mueve los brazos según la pose, parpadea y brinca al tocarlo). Es otro personaje
 * que Brote a propósito: Brote es la caña chica de laca; Tallo, el atleta. Solo vive en Entrenar y Retos.
 * Las animaciones están en laca.css (bloque "El entrenador").
 */
export function TalloArt({ pose = 'coach', size = 150, energia = .6 }: { pose?: PoseEntrenador; size?: number; energia?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [salta, setSalta] = useState(0)
  useEffect(() => { if (!salta) return; const t = window.setTimeout(() => setSalta(0), 700); return () => window.clearTimeout(t) }, [salta])
  const img = IMAGEN[pose], capa = CAPAS[img]
  const pieza = (k: 'brote' | 'izq' | 'der') => {
    const p = capa[k]
    return p && <g className={`t3-${k}`} style={origen(p.o)}><image href={`img/tallo/capas/${img}-${k}.webp`} x={p.x} y={p.y} width={p.w} height={p.h} /></g>
  }
  return <svg className={`tallo-art tallo-3d pose-${pose}${salta ? ' salta' : ''}`} style={{ width: size, height: size, '--energia': energia } as CSSProperties} viewBox="0 0 600 600" role="img" aria-label={`Tu entrenador, ${NOMBRE[pose]}`} onClick={() => setSalta(n => n + 1)}>
    <defs>
      {capa.ojos.length > 0 && <filter id={`f${id}`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4" /></filter>}
      {capa.ojos.map((o, i) => <linearGradient key={i} id={`p${i}${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={o.a} /><stop offset="1" stopColor={o.b} /></linearGradient>)}
    </defs>
    <ellipse className="t3-sombra" cx="300" cy="588" rx="150" ry="12" fill="#000" opacity=".26" />
    <g className="t3-todo"><g className="t3-respira">
      {pieza('izq')}{pieza('der')}{pieza('brote')}
      <image href={`img/tallo/capas/${img}.webp`} width="600" height="600" />
      {capa.ojos.map((o, i) => <g key={i} className="t3-parpado" style={origen([o.cx, o.cy - o.ry])}>
        <ellipse cx={o.cx} cy={o.cy + 1} rx={o.rx + 3} ry={o.ry + 3} fill={`url(#p${i}${id})`} filter={`url(#f${id})`} />
        <path d={`M${o.cx - o.rx * .9} ${o.cy}Q${o.cx} ${o.cy + o.ry * .5} ${o.cx + o.rx * .9} ${o.cy}`} stroke="#1c2a12" strokeWidth="4" strokeLinecap="round" fill="none" />
      </g>)}
    </g></g>
  </svg>
}
