import { LACA, LacaDefs, Brillo, HojaLaca, hoja, hojaLuz, useLaca } from './Laca'
import { NOMBRE_CAJA, NOMBRE_HOJA, NOMBRE_HOJA_LUZ, NOMBRE_LABIO, NOMBRE_LETRAS } from './nombreTrazos'

/**
 * El sistema de marca de Bambú en una pieza (v14, Caña viva). Ver docs/SISTEMA.md.
 * Todo sale de LA CAÑA: un segmento con corte a machete (15°), hueco, nudo, labio abajo, la banda de
 * brasa (tu compromiso) y el brote con la hoja canónica. Brote es esta caña con cara, brazos y pies. El
 * entrenador es la caña adulta. El logo es esta caña sin cara frente al sol. Todo pintado en LACA.
 * Coordenadas en un lienzo de 160 x 160.
 */
export const MARCA = LACA
export { hoja }

const bordeDe = (contorno: boolean) => contorno ? { stroke: LACA.noche, strokeWidth: 4.5, strokeLinejoin: 'round' as const } : {}

export function CanaCuerpo({ u, dormido = false, contorno = true }: { u: (n: string) => string; dormido?: boolean; contorno?: boolean }) {
  const C = LACA, b = bordeDe(contorno)
  return <>
    <path d="M54 50L106 36V126q0 12-12 12H66q-12 0-12-12Z" fill={u('labio')} {...b} />
    <path d="M54 50L106 36V118q0 12-12 12H66q-12 0-12-12Z" fill={u('verde')} />
    <rect x="50" y="108" width="60" height="12" rx="6" fill={u('labio')} {...b} /><rect x="50" y="106.5" width="60" height="9.5" rx="4.75" fill={u('nudo')} />
    <path d="M54 50L106 36q-3 9-26 14T54 50Z" fill={u('hueco')} />
    <path d="M55 50.5L105 37" stroke="#b4f8c7" strokeOpacity=".75" strokeWidth="2.2" strokeLinecap="round" />
    <g className="brote-leaves">{dormido
      ? <><path d="M88 44q2-8 0-14" stroke={C.labio} strokeWidth="3.4" strokeLinecap="round" /><HojaLaca d="M88 31c8 1 13 6 13 13-7-1-12-6-13-13Z" luz="M88 31c8 1 13 6 13 13Z" u={u} /></>
      : <>{contorno && <path d="M86 45q1-12 6-20" stroke={C.noche} strokeWidth="8" strokeLinecap="round" />}<path d="M86 45q1-12 6-20" stroke={C.labio} strokeWidth="3.4" strokeLinecap="round" />
        <HojaLaca d={hoja(92, 25)} luz={hojaLuz(92, 25)} u={u} borde={contorno} />
        <HojaLaca d="M89 33c-6-6-14-7-20-3 5 6 13 7 20 3Z" luz="M89 33c-6-6-14-7-20-3Z" u={u} borde={contorno} /></>}</g>
    <path d="M54 59q26-8 52-15v11q-26 7-52 14Z" fill={u('brasa')} />
    <path d="M54 66q26-7 52-14v3q-26 7-52 14Z" fill={C.brasaLabio} />
    <g className="brote-banda">
      <path d="M55 61c-12 0-19 6-23 15 9 0 15-5 20-10Z" fill={u('brasa')} {...b} paintOrder="stroke" /><path d="M54 66c-8 7-11 15-10 23 6-5 9-12 11-19Z" fill={C.brasaLabio} {...b} paintOrder="stroke" />
    </g>
    <circle cx="54" cy="64" r="4.5" fill={C.brasaLabio} />
    <Brillo x={61} y={74} alto={28} />
  </>
}

/**
 * El logo: la caña de Brote, sin cara, frente al sol (lo que ganas). Fondo noche como la app.
 * Propuesta de Ricardo (caña más alta dentro del cuadro) con el material de Gael (código, sin IA).
 * `cuadrado` quita las esquinas para los PNG (iOS y Android las recortan solos).
 */
export function LogoArt({ size = 512, cuadrado = false }: { size?: number; cuadrado?: boolean }) {
  const { g, u } = useLaca('logo')
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width={size} height={size} role="img" aria-label="Bambú">
    <LacaDefs g={g} />
    <rect width="512" height="512" rx={cuadrado ? 0 : 112} fill={LACA.noche} />
    <circle cx="342" cy="172" r="100" fill={u('esfera')} />
    <g transform="translate(232 300) scale(2.02) rotate(-6) translate(-80 -116)">
      {/* El segmento de abajo: la misma caña, sin corte. Juntos se leen bambú. */}
      <path d="M54 118H106V196q0 12-12 12H66q-12 0-12-12Z" fill={u('labio')} stroke={LACA.noche} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M54 118H106V188q0 12-12 12H66q-12 0-12-12Z" fill={u('verde')} />
      <Brillo x={61} y={136} alto={40} />
      <CanaCuerpo u={u} contorno />
    </g>
  </svg>
}

/**
 * El nombre (1-dic): las letras de Ricardo rehechas en vector. "bambú" verde y redondo (Nunito en su
 * peso máximo), la hoja canónica por tilde y el labio sólido de los botones abajo. Los trazos salen de
 * scripts/letras_nombre.py; los colores, de bambu.css. Mide 1.15em de alto: lo crece el font-size del padre.
 */
export function Nombre({ className = '' }: { className?: string }) {
  const [, , w, h] = NOMBRE_CAJA.split(' ')
  return <svg className={`d-nombre ${className}`} viewBox={NOMBRE_CAJA} style={{ aspectRatio: `${w} / ${h}` }} role="img" aria-label="bambú">
    <g className="d-nombre-labio" transform={`translate(0 ${NOMBRE_LABIO})`}><path d={NOMBRE_LETRAS} /><path d={NOMBRE_HOJA} /></g>
    <path className="d-nombre-letras" d={NOMBRE_LETRAS} />
    <path className="d-nombre-letras" d={NOMBRE_HOJA} />
    <path className="d-nombre-luz" d={NOMBRE_HOJA_LUZ} />
  </svg>
}
