import { useId } from 'react'

/**
 * LACA: el material de Bambú (v14, docs/SISTEMA.md sección 4).
 * Airbnb tiene su plastilina; Bambú tiene laca, como las jícaras de Olinalá y Uruapan: color profundo,
 * una luz desde arriba a la izquierda y un brillo filoso. Todo personaje, ícono y festejo se pinta con
 * esta misma receta, así que todo se ve de la misma familia aunque lo dibujen dos personas.
 *
 * Receta en números: luz a las 10 en punto. Cilindro de 7 paradas (sombra al 0 %, brillo al 24 %,
 * cuerpo del 36 al 70 %, borde oscuro al 100 %). Brillo de laca: trazo blanco al 55 % sobre el 15 % del
 * ancho. Hojas partidas por su vena: mitad de luz, mitad de sombra. Sombra de contacto sólida, sin
 * desenfoque. La interfaz se queda plana con su labio; la laca es solo para lo dibujado.
 */
export const LACA = {
  noche: '#0e1411', verde: '#37cb69', labio: '#1e9348', nudo: '#5fe786', hueco: '#0c2e16',
  hoja: '#7fd38f', hojaSombra: '#3f9a57', brasa: '#fa7c20', brasaLabio: '#c25a12', sol: '#f6c443', solLabio: '#c3951c',
} as const

/** Un id por dibujo: si dos dibujos comparten id y uno está oculto, Chrome deja al otro sin color. */
export function useLaca(prefijo = 'l') {
  const g = prefijo + useId().replace(/[^a-zA-Z0-9]/g, '')
  return { g, u: (nombre: string) => `url(#${g}-${nombre})` }
}

type Parada = [number, string]
const cil = (id: string, paradas: Parada[]) => <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
  {paradas.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
</linearGradient>

/** Todos los degradados del material. Van dentro de cada <svg> con su propio id. */
export function LacaDefs({ g }: { g: string }) {
  return <defs>
    {cil(`${g}-verde`, [[0, '#17803c'], [.1, '#29a853'], [.24, '#74f29a'], [.36, '#41d673'], [.7, '#33c063'], [.9, '#24a04f'], [1, '#197a3c']])}
    {cil(`${g}-labio`, [[0, '#0f5a29'], [.3, '#228f47'], [.7, '#1b7f3e'], [1, '#0f5427']])}
    {cil(`${g}-nudo`, [[0, '#33aa58'], [.24, '#b4f8c7'], [.4, '#71ea95'], [.8, '#4fd47a'], [1, '#2f9f52']])}
    {cil(`${g}-brasa`, [[0, '#b04c0b'], [.22, '#ffb476'], [.38, '#fb8a35'], [.8, '#ec7016'], [1, '#a9480a']])}
    {cil(`${g}-sol`, [[0, '#c98d14'], [.22, '#fff0b0'], [.4, '#f9cf55'], [.8, '#efb52c'], [1, '#bf8612']])}
    {cil(`${g}-piel`, [[0, '#1d8a44'], [.24, '#86f0a6'], [.4, '#4ed37b'], [.85, '#34b862'], [1, '#1d7f40']])}
    <linearGradient id={`${g}-hueco`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#051409" /><stop offset="1" stopColor="#164a25" /></linearGradient>
    <linearGradient id={`${g}-hoja`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#b6efbf" /><stop offset="1" stopColor="#82d892" /></linearGradient>
    <linearGradient id={`${g}-hojaSombra`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#4fae64" /><stop offset="1" stopColor="#2f8546" /></linearGradient>
    <radialGradient id={`${g}-esfera`} cx=".36" cy=".32" r=".75"><stop offset="0" stopColor="#fff3c2" /><stop offset=".38" stopColor="#fbd45f" /><stop offset=".82" stopColor="#f0b62d" /><stop offset="1" stopColor="#cf9418" /></radialGradient>
    <radialGradient id={`${g}-tela`} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffffff" /><stop offset=".6" stopColor="#e3ebe6" /><stop offset="1" stopColor="#b3c2b9" /></radialGradient>
    <radialGradient id={`${g}-metal`} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffffff" /><stop offset=".5" stopColor="#c9d4da" /><stop offset="1" stopColor="#7f8f99" /></radialGradient>
  </defs>
}

/** La hoja canónica: la misma en el brote, los brazos de Brote y el logo. Se dibuja desde (x, y). */
export const hoja = (x: number, y: number, s = 1) => `M${x} ${y}c${2 * s} ${-10 * s} ${9 * s} ${-15 * s} ${19 * s} ${-15 * s}${-2 * s} ${10 * s} ${-9 * s} ${15 * s} ${-19 * s} ${15 * s}Z`
/** La mitad iluminada de la hoja, cortada por su vena (de la base a la punta). */
export const hojaLuz = (x: number, y: number, s = 1) => `M${x} ${y}c${2 * s} ${-10 * s} ${9 * s} ${-15 * s} ${19 * s} ${-15 * s}Z`

/** Hoja partida: sombra completa y la mitad de luz encima. `d` es la hoja, `luz` su mitad de arriba. */
export function HojaLaca({ d, luz, u, borde }: { d: string; luz: string; u: (n: string) => string; borde?: boolean }) {
  return <>
    <path d={d} fill={u('hojaSombra')} {...(borde ? { stroke: LACA.noche, strokeWidth: 4, strokeLinejoin: 'round' as const, paintOrder: 'stroke' } : {})} />
    <path d={luz} fill={u('hoja')} />
  </>
}

/** El brillo de laca: un trazo largo y uno corto, del lado de la luz. */
export function Brillo({ x, y, alto }: { x: number; y: number; alto: number }) {
  return <g stroke="#fff" strokeLinecap="round" fill="none">
    <path d={`M${x} ${y}q-1.4 ${alto / 2} 0 ${alto}`} strokeOpacity=".55" strokeWidth="4" />
    <path d={`M${x + 6} ${y + 4}v${Math.max(4, alto * .22)}`} strokeOpacity=".32" strokeWidth="2.4" />
  </g>
}
