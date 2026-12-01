import type { CSSProperties } from 'react'
import type { Mood } from './lib/brote'
import type { Look } from './lib/companion'
import { CanaCuerpo, MARCA } from './Cana'
import { LacaDefs, HojaLaca, useLaca } from './Laca'

const INK = MARCA.noche, RAYO = MARCA.sol

/**
 * Brote (v14, Caña viva): la caña cortada a machete con banda y cejas, pintada en LACA.
 * Mezcla de las dos versiones: la forma, la banda y el dibujo en código de Gael, con el acabado de
 * volumen que propuso Ricardo y sin cachetes. Armado como muñeco de papel (como Finch): cada pieza
 * gira en su pivote y nunca en 3D. Las capas que se mueven llevan clase (b-todo, b-cuerpo, b-brazo-i,
 * b-brazo-d, brote-leaves, brote-banda, b-ojos) y laca.css las anima por ánimo.
 * `energia` (0 a 1) es cuánto llevas del día: aviva el vaivén y la respiración.
 * La cara conserva sus coordenadas (ojos en 70 y 91, 82) para que los accesorios caigan en su lugar.
 */
export function BroteArt({ mood, size = 120, look = 'base', energia = .5, salta = false }: { mood: Mood; size?: number; look?: Look; energia?: number; salta?: boolean }) {
  const { g, u } = useLaca('b')
  const sleepy = mood === 'sueno', proud = mood === 'orgulloso', scared = mood === 'susto' || mood === 'sinSenal', calm = mood === 'calma'
  const up = proud || mood === 'animo'
  const cejas = scared ? 'M63 68q6-5 12-2M86 66q6-3 12 2' : sleepy ? 'M63 74q6 2 12 1M86 75q6 1 12-1' : proud ? 'M63 70q6-4 12-1M86 69q6-3 12 1' : calm ? 'M63 73q6-2 12 0M86 73q6-2 12 0' : 'M63 69l12 4M98 69l-12 4'
  const ojosAbiertos = <g className="brote-eyes b-ojos" fill={INK}><ellipse cx="70" cy="82" rx={scared ? 4.6 : 4} ry={scared ? 5.8 : 5.2} /><ellipse cx="91" cy="82" rx={scared ? 4.6 : 4} ry={scared ? 5.8 : 5.2} /></g>
  const ojosCerrados = <path d={proud ? 'M65 84q5-6 10 0M86 84q5-6 10 0' : 'M65 82q5 5 10 0M86 82q5 5 10 0'} stroke={INK} strokeWidth="3.4" strokeLinecap="round" fill="none" />
  const boca = scared ? <ellipse cx="81" cy="97" rx="4" ry="5" fill={INK} />
    : sleepy ? <path d="M77 97h8" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      : proud ? <path d="M71 92q10 12 20 0Z" fill={INK} />
        : mood === 'animo' ? <path d="M73 94q8 4 16-1" stroke={INK} strokeWidth="3.4" strokeLinecap="round" fill="none" />
          : <path d="M73 93q8 6 16-2" stroke={INK} strokeWidth="3.4" strokeLinecap="round" fill="none" />
  const etiqueta = sleepy ? 'con sueño' : proud ? 'orgulloso' : calm ? 'tranquilo' : mood === 'animo' ? 'animándote' : mood === 'susto' ? 'sorprendido' : mood === 'sinSenal' ? 'buscando señal' : 'listo'
  const brazoI = up ? 'M56 100c-14-4-22-15-22-29 10 4 18 13 22 24Z' : 'M56 101c-13 2-20 11-22 22 11-1 19-8 22-17Z'
  const brazoD = up ? 'M104 100c15-2 24-12 27-25-11 3-20 11-24 21Z' : 'M104 101c13 2 20 11 22 22-11-1-19-8-22-17Z'
  const luzI = up ? 'M56 100c-14-4-22-15-22-29Z' : 'M56 101c-13 2-20 11-22 22Z'
  const luzD = up ? 'M104 100c15-2 24-12 27-25Z' : 'M104 101c13 2 20 11 22 22Z'
  const style = { '--energia': Math.max(0, Math.min(1, energia)) } as CSSProperties
  return <svg className={`brote-art laca mood-${mood}${salta ? ' salta' : ''}`} style={style} viewBox="0 0 160 160" width={size} height={size} fill="none" role="img" aria-label={`Brote, ${etiqueta}`}>
    <LacaDefs g={g} />
    <ellipse className="b-sombra" cx="80" cy="146" rx="32" ry="5" fill="#000" opacity=".3" />
    <g className="b-todo">
      {/* Piecitos */}
      <g className="b-pies"><rect x="62" y="134" width="15" height="10" rx="5" fill={u('labio')} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" /><rect x="84" y="134" width="15" height="10" rx="5" fill={u('labio')} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" /></g>
      <g className="b-cuerpo">
        {/* Brazos de hoja partida por su vena */}
        <g className="brote-arms">
          <g className="b-brazo b-brazo-i"><HojaLaca d={brazoI} luz={luzI} u={u} borde /></g>
          <g className="b-brazo b-brazo-d"><HojaLaca d={brazoD} luz={luzD} u={u} borde /></g>
        </g>
        <g className="b-respira">
          {/* La caña del sistema de marca (Cana.tsx): la misma del logo. */}
          <CanaCuerpo u={u} dormido={sleepy} />
          <g className="b-cara">
            <path d={cejas} stroke={INK} strokeWidth="3.8" strokeLinecap="round" fill="none" />
            {sleepy || calm || proud ? ojosCerrados : ojosAbiertos}
            {boca}
          </g>
          {look === 'coach' && <g className="acc" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M68 104q12 10 25 0" fill="none" /><rect x="76" y="106" width="11" height="8" rx="3" fill={u('metal')} /></g>}
          {look === 'lector' && <g className="acc" stroke={INK} strokeWidth="2.8"><circle cx="70" cy="82" r="8.5" fill="#ffffff22" /><circle cx="91" cy="82" r="8.5" fill="#ffffff22" /><path d="M78.5 82h4" /><rect x="108" y="112" width="28" height="20" rx="3" fill={u('sol')} strokeLinejoin="round" /><path d="M122 112v20" /></g>}
          {look === 'tareas' && <g className="acc" stroke={INK} strokeWidth="2.8" strokeLinejoin="round"><path d="M114 120l18-26 6 4-18 26-8 3Z" fill={u('sol')} /><path d="M130 97l6 4" /></g>}
          {look === 'habitos' && <g className="acc" stroke={INK} strokeWidth="2.6"><circle cx="80" cy="122" r="9" fill={u('esfera')} /><path d="m75.5 122 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" /></g>}
          {look === 'noche' && <g className="acc" stroke={INK} strokeWidth="2.8" strokeLinejoin="round"><path d="M54 52C56 24 86 12 112 22c-4 10-10 18-14 24Z" fill="#35527a" /><circle cx="114" cy="22" r="6" fill={u('esfera')} /></g>}
          {look === 'historial' && <g className="acc" stroke={INK} strokeWidth="3.6" strokeLinecap="round"><circle cx="126" cy="114" r="11" fill="#ffffff33" /><path d="m134 122 10 10" /></g>}
          {look === 'ajustes' && <g className="acc" stroke={INK} strokeWidth="3" strokeLinejoin="round"><path d="M118 112a12 12 0 1 1 7 10l-15 15-7-7 15-15" fill={u('metal')} /></g>}
        </g>
      </g>
    </g>
    {sleepy && <g className="brote-z" fill="#9fd0c2" fontFamily="Fraunces, Georgia, serif" fontWeight="700"><text x="114" y="40" fontSize="14">z</text><text x="126" y="26" fontSize="19">z</text></g>}
    {proud && <g className="brote-spark" stroke={RAYO} strokeWidth="3.5" strokeLinecap="round"><path d="M126 46l-7 5M132 60l-9 1M34 46l7 5" /></g>}
    {mood === 'susto' && <g className="brote-bang" stroke={RAYO} strokeWidth="3.5" strokeLinecap="round"><path d="M126 46l-7 5M132 60l-9 1" /></g>}
    {mood === 'sinSenal' && <g className="brote-wifi" stroke="#9fd0c2" strokeWidth="4" strokeLinecap="round" fill="none"><path d="M122 30a12 12 0 0 1 17 0" /><path d="M116 23a21 21 0 0 1 29 0" opacity=".45" /><circle cx="130.5" cy="37" r="3" fill="#9fd0c2" stroke="none" /></g>}
  </svg>
}
