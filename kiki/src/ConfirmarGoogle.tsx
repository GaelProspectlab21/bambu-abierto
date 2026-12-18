import { useEffect, useRef, useState } from 'react'
import { ponerBoton } from './lib/confirmarGoogle'

export function ConfirmarGoogle({ onListo, opcional = false }: { onListo: () => void; opcional?: boolean }) {
  const caja = useRef<HTMLDivElement>(null)
  const listo = useRef(onListo)
  const [estado, setEstado] = useState<'cargando' | 'bien' | 'no'>('cargando')
  const [error, setError] = useState('')
  useEffect(() => { listo.current = onListo })
  useEffect(() => {
    let vivo = true
    if (!caja.current) return
    ponerBoton(caja.current, bien => { if (!vivo) return; if (bien) listo.current(); else setError('Esa no es la cuenta de Google con la que entras a Bambú.') })
      .then(() => { if (vivo) setEstado('bien') }).catch(() => { if (vivo) setEstado('no') })
    return () => { vivo = false }
  }, [])
  if (opcional && estado === 'no') return null
  return <div className="google-account">
    {opcional && <div className="d-auth-or"><span>o</span></div>}
    <div ref={caja} className="google-gis d-google-slot" aria-busy={estado === 'cargando'} />
    {estado === 'no' && <p className="d-hint left red">Google no cargó. Revisa tu señal o usa una contraseña.</p>}
    {error && <p className="d-hint left red" role="alert">{error}</p>}
  </div>
}
