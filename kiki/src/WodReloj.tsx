import { useEffect, useRef, useState } from 'react'
import { enMarca, mmss, totalWod, wodTexto, type Wod } from './lib/wod'
import { chime, useNow, useWakeLock } from './ui'
import { haptic } from './lib/haptic'
import { decir } from './lib/decir'

const PREP = 5

export function WodReloj({ wod, onGuardar, onCerrar }: { wod: Wod; onGuardar: (total: number) => void; onCerrar: () => void }) {
  useWakeLock(true)
  const [fase, setFase] = useState<'intro' | 'prep' | 'corre' | 'fin'>('intro')
  const [desde, setDesde] = useState(0)
  const [marcas, setMarcas] = useState(0)
  const [extra, setExtra] = useState(0)
  const [festeja, setFesteja] = useState(0)
  const now = useNow(fase === 'prep' || fase === 'corre', 250)
  const pasados = desde ? Math.max(0, (now - desde) / 1000) : 0
  const prep = Math.max(0, Math.ceil(PREP - pasados))
  const quedan = Math.max(0, Math.ceil(wod.seg - pasados))
  const sono = useRef(0)
  const { rondas, i } = enMarca(wod, marcas)
  const parte = wod.partes[i]
  const total = totalWod(wod, rondas, i, extra)
  const partes = wod.partes.map(p => `${p.reps} ${p.ej.toLowerCase()}`).join(', ')

  useEffect(() => {
    if (fase !== 'prep') return
    if (prep <= 0) { chime(); decir(`${wod.partes[0].reps} ${wod.partes[0].ej}`); setDesde(Date.now()); setFase('corre'); return }
    if (prep <= 3 && sono.current !== prep) { sono.current = prep; haptic(40) }
  }, [fase, prep, wod])
  useEffect(() => {
    if (fase === 'corre' && quedan <= 0) { chime(); haptic([60, 80, 60]); setFase('fin') }
  }, [fase, quedan])
  useEffect(() => {
    if (!festeja) return
    const t = setTimeout(() => setFesteja(0), 1600)
    return () => clearTimeout(t)
  }, [festeja])

  const marcar = () => {
    const sig = enMarca(wod, marcas + 1)
    const ej = wod.partes[sig.i]
    if (sig.i === 0) { haptic([30, 60, 30, 60, 30]); setFesteja(sig.rondas); decir(`Ronda ${sig.rondas}. ${ej.reps} ${ej.ej}`) }
    else { haptic([20, 40, 20]); decir(`${ej.reps} ${ej.ej}`) }
    setMarcas(marcas + 1)
  }
  const quitar = () => { haptic(8); setFesteja(0); setMarcas(n => Math.max(0, n - 1)) }

  return <div className="d-runner" role="dialog" aria-label={`${wod.nombre} con reloj`}>
    <header className="d-run-top">
      <button type="button" className="d-x" onClick={onCerrar} aria-label="Cerrar">×</button>
      <span className="d-libre-tag">{wod.nombre} · {Math.round(wod.seg / 60)} min</span>
      <span className="d-run-count">{fase === 'corre' || fase === 'fin' ? `${rondas} ${rondas === 1 ? 'ronda' : 'rondas'}` : ''}</span>
    </header>
    {fase === 'intro' && <div className="d-run-body">
      <h2 className="d-run-title">{wod.nombre} con reloj</h2>
      <p className="d-run-target">1 ronda = {partes}.</p>
      <p className="d-hint">Corren {Math.round(wod.seg / 60)} minutos. Toca el círculo cada vez que termines un ejercicio y te digo cuál sigue. Al completar los {wod.partes.length} te marco la ronda.</p>
      <p className="d-hint">Con reloj no cuenta para récords ni retos: esos son con la cámara.</p>
    </div>}
    {fase === 'prep' && <div className="d-run-body">
      <p className="d-eyebrow">Prepárate</p>
      <div className="d-dial gold-solid"><strong>{prep}</strong><small>empieza con {wod.partes[0].ej.toLowerCase()}</small></div>
    </div>}
    {fase === 'corre' && <div className="d-run-body">
      <p className="d-wod-reloj" aria-live="off">{mmss(quedan)}</p>
      {festeja
        ? <button type="button" className="d-dial gold-solid tap d-wod-ronda" onClick={marcar} aria-label={`Ronda ${festeja} completa. Toca al terminar ${parte.reps} ${parte.ej.toLowerCase()}`}>
            <small>¡Ronda</small><strong>{festeja}!</strong><small>sigue {parte.reps} {parte.ej.toLowerCase()}</small>
          </button>
        : <button type="button" className="d-dial green tap" onClick={marcar} aria-label={`Haz ${parte.reps} ${parte.ej.toLowerCase()} y toca al terminar`}>
            <strong>{parte.reps}</strong><small>{parte.ej.toLowerCase()}</small>
          </button>}
      <ol className="d-wod-pasos" aria-label={`Ronda ${rondas + 1}`}>
        {wod.partes.map((p, k) => <li key={p.ej} className={k < i ? 'hecho' : k === i ? 'ahora' : ''}>{k < i ? '✓ ' : ''}{p.reps} {p.ej.toLowerCase()}</li>)}
      </ol>
      <p className="d-hint">Toca el círculo al terminar.</p>
      {marcas > 0 && <button type="button" className="d-link" onClick={quitar}>Quitar el último</button>}
    </div>}
    {fase === 'fin' && <div className="d-run-body">
      <p className="d-eyebrow">¡Tiempo!</p>
      <h2 className="d-run-title">{wodTexto(wod, total)}</h2>
      <p className="d-hint">¿Alcanzaste a hacer algunas {parte.ej.toLowerCase()} de las {parte.reps}?</p>
      <div className="d-adjust">
        <button type="button" className="d-btn white" onClick={() => setExtra(n => Math.max(0, n - 1))} aria-label="Menos una">−</button>
        <div className="d-dial green small"><strong>{extra}</strong><small>{parte.ej.toLowerCase()}</small></div>
        <button type="button" className="d-btn white" onClick={() => setExtra(n => Math.min(parte.reps - 1, n + 1))} aria-label="Más una">+</button>
      </div>
      <button type="button" className="d-link" onClick={() => { setExtra(0); setMarcas(n => n + 1) }}>Me faltó marcar un ejercicio</button>
    </div>}
    <footer className="d-run-foot">
      {fase === 'intro' && <button type="button" className="d-btn green wide" onClick={() => { haptic(10); sono.current = 0; setDesde(Date.now()); setFase('prep') }}>Empezar</button>}
      {fase === 'prep' && <button type="button" className="d-btn white wide" onClick={() => { setDesde(0); setFase('intro') }}>Cancelar</button>}
      {fase === 'corre' && <button type="button" className="d-btn white wide" onClick={() => setFase('fin')}>Terminar ya</button>}
      {fase === 'fin' && <button type="button" className="d-btn green wide" disabled={total <= 0} onClick={() => onGuardar(total)}>Guardar {wodTexto(wod, total)}</button>}
    </footer>
  </div>
}
