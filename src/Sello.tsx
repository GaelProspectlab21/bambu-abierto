import type { TipoSello } from './lib/sello'
import './sello.css'

const TEXTO: Record<TipoSello, [string, string]> = { camara: ['Cámara', 'Contada con la cámara'], garmin: ['Garmin', 'Medida con tu reloj Garmin'] }

const Palomita = () => <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="currentColor" /><path d="M4.4 8.3 7 10.8l4.7-5.2" fill="none" stroke="var(--sello-fondo)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" /></svg>

export function Sello({ tipo, corto = false }: { tipo: TipoSello | null; corto?: boolean }) {
  if (!tipo) return null
  const [nombre, largo] = TEXTO[tipo]
  return <span className={`sello ${corto ? 'corto' : ''}`} role="img" aria-label={largo} title={largo}><Palomita />{!corto && nombre}</span>
}
export function SelloMedido({ pct }: { pct: number | null }) {
  if (pct === null) return null
  return <span className={`sello ${pct ? '' : 'cero'}`} title="Cuánto de su semana contó la cámara o el reloj"><Palomita />{pct}% medido</span>
}
