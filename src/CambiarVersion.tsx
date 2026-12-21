import { useState } from 'react'
import { cambiarA, quedarme, SOY, type Cual } from './lib/cual'
import './cambiarVersion.css'

const OPCIONES: { id: Cual; nombre: string; texto: string; icono: string }[] = [
  { id: 'kiki', nombre: 'Kiki', texto: 'Cámara, Garmin, finanzas y sesiones cortas', icono: '/kiki/icon.svg' },
  { id: 'gael', nombre: 'Gael', texto: 'Círculos, habilidades y barra a tu gusto', icono: '/icon.svg' },
]

export function SelectorVersion() {
  const [va, setVa] = useState<Cual | null>(null)
  const ir = (c: Cual) => { if (c === SOY || va) return; setVa(c); void cambiarA(c) }
  return <div className="cv-opciones" role="radiogroup" aria-label="Versión de Bambú">{OPCIONES.map(o => <button key={o.id} type="button" role="radio" aria-checked={o.id === SOY} className={o.id === SOY ? 'on' : ''} disabled={va !== null} onClick={() => ir(o.id)}>
    <img src={o.icono} width="40" height="40" alt="" />
    <span><b>{o.nombre}</b><small>{va === o.id ? 'Guardando y cambiando' : o.id === SOY ? 'Estás en esta' : o.texto}</small></span>
    <i aria-hidden="true" />
  </button>)}</div>
}

export function TarjetaVersion({ conCuenta }: { conCuenta: boolean }) {
  return <div className="d-card cv-tarjeta">
    <h2>¿Qué Bambú quieres usar?</h2>
    <SelectorVersion />
    <p className="d-hint left">Es una prueba hasta el 31 de enero. Ese día se queda una sola.</p>
    <p className="d-hint left">{conCuenta ? 'Es la misma cuenta y no se pierde nada. La otra se abre en la sección donde estabas.' : 'Sin cuenta, cada versión guarda sus propios datos en este teléfono. Con cuenta las dos ven lo mismo.'}</p>
  </div>
}

export function ElegirVersion({ onListo }: { onListo: (yaTengoCuenta: boolean) => void }) {
  const [va, setVa] = useState<Cual | null>(null)
  const elegir = (c: Cual) => {
    if (va) return
    if (c === SOY) { quedarme(); onListo(false); return }
    setVa(c); void cambiarA(c)
  }
  return <main className="cv-pantalla">
    <div className="cv-caja">
      <h1>¿Qué Bambú quieres usar?</h1>
      <p className="cv-copia">Hay dos versiones. Elige una para empezar, puedes cambiar cuando quieras en Ajustes.</p>
      <div className="cv-grandes" role="radiogroup" aria-label="Versión de Bambú">{OPCIONES.map(o => <button key={o.id} type="button" role="radio" aria-checked={va === o.id} className={va === o.id ? 'on' : ''} disabled={va !== null} onClick={() => elegir(o.id)}>
        <img src={o.icono} width="64" height="64" alt="" />
        <span><b>{o.nombre}</b><small>{va === o.id ? 'Abriendo' : o.texto}</small></span>
        <em aria-hidden="true">→</em>
      </button>)}</div>
      <p className="cv-nota">Es una prueba hasta el 31 de enero. Con tu cuenta, lo que hagas en una también se ve en la otra.</p>
      <button type="button" className="cv-entrar" disabled={va !== null} onClick={() => { quedarme(); onListo(true) }}>Ya tengo cuenta</button>
    </div>
  </main>
}
