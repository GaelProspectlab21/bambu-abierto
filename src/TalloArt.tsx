import type { CSSProperties, ReactNode } from 'react'
import { LACA, LacaDefs, Brillo, HojaLaca, hoja, hojaLuz, useLaca } from './Laca'

export type PoseEntrenador = 'coach' | 'flex' | 'rest' | 'cheer' | 'ok'

const INK = LACA.noche
/** Ángulos del muñeco de papel por pose: [hombro, codo] de cada brazo, en grados. 0 = colgando. */
const BRAZOS: Record<PoseEntrenador, { i: [number, number]; d: [number, number]; mano: 'puno' | 'pulgar' }> = {
  coach: { i: [34, -98], d: [-128, -12], mano: 'puno' },
  flex: { i: [92, 92], d: [-92, -92], mano: 'puno' },
  rest: { i: [10, -6], d: [-10, 6], mano: 'puno' },
  cheer: { i: [148, 14], d: [-148, -14], mano: 'puno' },
  ok: { i: [34, -98], d: [-82, -98], mano: 'pulgar' },
}

/** Dibuja dos veces: primero el contorno de todas las piezas juntas y luego el relleno, así no hay
 *  rayas por dentro donde se enciman (calcomanía). */
function Pieza({ children, u }: { children: (fill: string, stroke?: boolean) => ReactNode; u: (n: string) => string }) {
  return <>{children(INK, true)}{children(u('piel'))}</>
}

function Brazo({ x, y, hombro, codo, mano, u, lado }: { x: number; y: number; hombro: number; codo: number; mano: 'puno' | 'pulgar'; u: (n: string) => string; lado: 'i' | 'd' }) {
  const s = (st?: boolean) => st ? { stroke: INK, strokeWidth: 9, strokeLinejoin: 'round' as const } : {}
  const bicep = lado === 'i' ? 4 : -4
  // El <g> de afuera lo anima laca.css; el de adentro lleva la pose. Si fueran el mismo, el transform
  // de CSS borraría el de la pose.
  return <g className={`t-brazo t-brazo-${lado}`}><g transform={`translate(${x} ${y}) rotate(${hombro})`}>
    <Pieza u={u}>{(f, st) => <>
      <rect x="-11" y="-4" width="22" height="40" rx="11" fill={f} {...s(st)} />
      <ellipse cx={bicep} cy="15" rx="13" ry="14" fill={f} {...s(st)} />
      <g transform={`translate(0 34) rotate(${codo})`}>
        <rect x="-9.5" y="-3" width="19" height="33" rx="9.5" fill={f} {...s(st)} />
        <circle cy="32" r="10.5" fill={f} {...s(st)} />
        {mano === 'pulgar' && lado === 'd' && <rect x="-4" y="35" width="8" height="15" rx="4" fill={f} {...s(st)} />}
      </g>
    </>}</Pieza>
    <path d={`M${-6 + bicep / 2} 6q-2 10 0 18`} stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" />
  </g></g>
}

/**
 * El entrenador (v14): la caña adulta de la familia de Brote, con la banda de brasa como cinta de
 * sudor. Idea de Ricardo (un bambú musculoso aparte de Brote, por piezas, con poses) dibujada en código
 * y en laca, sin imágenes de IA. Rig de muñeco de papel: hombro y codo giran en su pivote.
 * Poses: coach (silbato), flex (bíceps), rest (toalla), cheer (festeja), ok (pulgar arriba).
 */
export function TalloArt({ pose = 'coach', size = 150, energia = .6 }: { pose?: PoseEntrenador; size?: number; energia?: number }) {
  const { g, u } = useLaca('t')
  const B = BRAZOS[pose]
  const calma = pose === 'rest'
  const style = { '--energia': energia } as CSSProperties
  const etiqueta = { coach: 'con su silbato', flex: 'sacando músculo', rest: 'descansando con su toalla', cheer: 'festejando', ok: 'con el pulgar arriba' }[pose]
  return <svg className={`tallo-art laca pose-${pose}`} style={style} viewBox="0 0 200 200" width={size} height={size} fill="none" role="img" aria-label={`Tu entrenador, ${etiqueta}`}>
    <LacaDefs g={g} />
    <ellipse cx="100" cy="190" rx="44" ry="6" fill="#000" opacity=".3" />
    <g className="t-todo">
      {/* Piernas de caña */}
      <g className="t-piernas">
        <rect x="80" y="150" width="18" height="34" rx="9" fill={u('labio')} stroke={INK} strokeWidth="4.5" />
        <rect x="102" y="150" width="18" height="34" rx="9" fill={u('labio')} stroke={INK} strokeWidth="4.5" />
        <rect x="74" y="178" width="26" height="11" rx="5.5" fill={u('labio')} stroke={INK} strokeWidth="4.5" /><rect x="100" y="178" width="26" height="11" rx="5.5" fill={u('labio')} stroke={INK} strokeWidth="4.5" />
      </g>
      <Brazo x={74} y={106} hombro={B.i[0]} codo={B.i[1]} mano="puno" u={u} lado="i" />
      <g className="t-cuerpo">
        {/* Caña adulta: dos tramos, corte a machete arriba */}
        <path d="M68 42L132 26V150q0 14-14 14H82q-14 0-14-14Z" fill={u('labio')} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
        <path d="M68 42L132 26V142q0 14-14 14H82q-14 0-14-14Z" fill={u('verde')} />
        <rect x="64" y="98" width="72" height="13" rx="6.5" fill={u('labio')} stroke={INK} strokeWidth="4.5" /><rect x="64" y="96.5" width="72" height="10.5" rx="5.25" fill={u('nudo')} />
        <path d="M68 42L132 26q-4 11-32 17T68 42Z" fill={u('hueco')} />
        <path d="M69 42.5L131 27" stroke="#b4f8c7" strokeOpacity=".75" strokeWidth="2.4" strokeLinecap="round" />
        <g className="brote-leaves"><path d="M108 38q1-10 5-17" stroke={LACA.labio} strokeWidth="3.6" strokeLinecap="round" /><HojaLaca d={hoja(113, 22, .9)} luz={hojaLuz(113, 22, .9)} u={u} borde /></g>
        {/* Cinta de sudor: la banda de compromiso de Brote, ya de grande */}
        <path d="M68 52q32-8 64-16v12q-32 8-64 16Z" fill={u('brasa')} />
        <path d="M68 61q32-8 64-16v3q-32 8-64 16Z" fill={LACA.brasaLabio} />
        <g className="t-cinta"><path d="M69 55c-14-1-22 4-28 13 10 1 18-3 24-8Z" fill={u('brasa')} stroke={INK} strokeWidth="4" strokeLinejoin="round" paintOrder="stroke" /><path d="M68 60c-10 6-14 13-14 22 7-4 11-11 14-18Z" fill={LACA.brasaLabio} stroke={INK} strokeWidth="4" strokeLinejoin="round" paintOrder="stroke" /></g>
        <Brillo x={76} y={68} alto={24} /><Brillo x={76} y={116} alto={26} />
        {/* Cara: cejas firmes, sin cachetes */}
        <g className="t-cara">
          <path d={calma ? 'M84 72q6-2 12 0M106 72q6-2 12 0' : pose === 'cheer' ? 'M84 68q6-4 12-1M106 67q6-3 12 1' : 'M84 68l12 4M118 68l-12 4'} stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          {calma || pose === 'cheer'
            ? <path d={pose === 'cheer' ? 'M86 82q5-6 10 0M106 82q5-6 10 0' : 'M86 80q5 5 10 0M106 80q5 5 10 0'} stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
            : <g className="b-ojos" fill={INK}><ellipse cx="91" cy="80" rx="4.4" ry="5.6" /><ellipse cx="111" cy="80" rx="4.4" ry="5.6" /></g>}
          {pose === 'cheer' ? <path d="M90 88q11 13 22 0Z" fill={INK} />
            : pose === 'coach' ? <><path d="M84 94q17 16 34 0" stroke={INK} strokeWidth="2.6" fill="none" /><rect x="96" y="87" width="13" height="9" rx="3" fill={u('metal')} stroke={INK} strokeWidth="2.6" /></>
              : <path d={calma ? 'M95 91h12' : 'M92 90q9 7 18 0'} stroke={INK} strokeWidth="3.6" strokeLinecap="round" />}
        </g>
        {pose === 'rest' && <g className="t-toalla"><path d="M108 100q20-10 34 4l-3 38q-7 5-14 0l2-28q-9-6-19-4Z" fill={u('tela')} stroke={INK} strokeWidth="4" strokeLinejoin="round" /><path d="M126 126l12 1" stroke={LACA.brasa} strokeWidth="4" strokeLinecap="round" /></g>}
      </g>
      <Brazo x={126} y={106} hombro={B.d[0]} codo={B.d[1]} mano={B.mano} u={u} lado="d" />
    </g>
    {pose === 'cheer' && <g className="brote-spark" stroke={LACA.sol} strokeWidth="4" strokeLinecap="round"><path d="M40 30l8 6M30 48l10 1M160 30l-8 6M170 48l-10 1" /></g>}
  </svg>
}
