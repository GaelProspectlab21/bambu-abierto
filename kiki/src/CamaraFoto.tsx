import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cortar, ponTiempo, tiempoGuardado, TIEMPOS } from './lib/camaraFoto'
import { nombrePose } from './lib/fotos'
import { haptic } from './lib/haptic'
import { useWakeLock } from './ui'
import { Silueta } from './Silueta'
import type { Pose } from './lib/photos'

type Fase = 'abriendo' | 'vista' | 'lista' | 'error'

function porque(e: unknown): string {
  const n = e instanceof Error ? e.name : ''
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'Bambú no tiene permiso de usar la cámara. Actívalo en los ajustes de tu navegador o sube una foto.'
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'No encontré una cámara aquí. Puedes subir una foto.'
  return 'No pude abrir la cámara. Cierra otras apps que la usen o sube una foto.'
}

export function CamaraFoto({ pose, onFoto, onSubir, onCerrar }: { pose: Pose; onFoto: (foto: Blob) => void; onSubir: () => void; onCerrar: () => void }) {
  const [fase, setFase] = useState<Fase>('abriendo'), [frente, setFrente] = useState(true), [error, setError] = useState('')
  const [tiempo, setTiempo] = useState(tiempoGuardado), [cuenta, setCuenta] = useState<number | null>(null), [foto, setFoto] = useState<{ blob: Blob; url: string } | null>(null)
  const video = useRef<HTMLVideoElement>(null), pistas = useRef<MediaStream | null>(null), turno = useRef(0), caja = useRef<HTMLDivElement>(null)
  useWakeLock(fase === 'vista')

  const apaga = useCallback(() => {
    turno.current++
    pistas.current?.getTracks().forEach(t => t.stop())
    pistas.current = null
    if (video.current) video.current.srcObject = null
  }, [])
  const abre = useCallback(async (usarFrente: boolean) => {
    apaga()
    const mio = turno.current
    setFase('abriendo'); setCuenta(null); setError('')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: usarFrente ? 'user' : 'environment', width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false })
      if (mio !== turno.current || !video.current) { s.getTracks().forEach(t => t.stop()); return }
      pistas.current = s
      video.current.srcObject = s
      await video.current.play()
      if (mio === turno.current) setFase('vista')
    } catch (e) {
      if (mio !== turno.current) return
      apaga(); setError(porque(e)); setFase('error')
    }
  }, [apaga])

  useEffect(() => { void abre(frente); return apaga }, [abre, apaga, frente])
  useEffect(() => { caja.current?.focus() }, [])
  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto.url) }, [foto])
  useEffect(() => {
    const cambia = () => { if (document.hidden) { if (fase === 'vista' || fase === 'abriendo') { apaga(); setCuenta(null) } } else if (fase !== 'lista' && !pistas.current) void abre(frente) }
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar() }
    document.addEventListener('visibilitychange', cambia); window.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('visibilitychange', cambia); window.removeEventListener('keydown', tecla) }
  }, [abre, apaga, fase, frente, onCerrar])

  const dispara = useCallback(() => {
    const v = video.current
    if (!v?.videoWidth) return
    const { x, y, w, h } = cortar(v.videoWidth, v.videoHeight), lienzo = document.createElement('canvas')
    lienzo.width = w; lienzo.height = h
    lienzo.getContext('2d')?.drawImage(v, x, y, w, h, 0, 0, w, h)
    lienzo.toBlob(blob => {
      if (!blob) { setError('No salió la foto. Vuelve a intentar.'); return }
      haptic([12, 30, 12]); apaga(); setFoto({ blob, url: URL.createObjectURL(blob) }); setFase('lista')
    }, 'image/jpeg', .92)
  }, [apaga])
  useEffect(() => {
    if (cuenta === null) return
    if (cuenta === 0) { setCuenta(null); dispara(); return }
    haptic(8)
    const t = setTimeout(() => setCuenta(cuenta - 1), 1000)
    return () => clearTimeout(t)
  }, [cuenta, dispara])

  const boton = () => { if (cuenta !== null) setCuenta(null); else if (tiempo) setCuenta(tiempo); else dispara() }
  const repite = () => { setFoto(null); void abre(frente) }
  const contando = cuenta !== null

  return createPortal(<div className={`d-cf ${contando ? 'contando' : ''}`} role="dialog" aria-modal="true" aria-label={`Foto de ${nombrePose(pose).toLowerCase()}`} tabIndex={-1} ref={caja}>
    <header><button type="button" className="d-x" onClick={onCerrar} aria-label="Cerrar">×</button><h2>{nombrePose(pose)}</h2><span /></header>
    <div className="d-cf-marco">
      <video ref={video} className={frente ? 'espejo' : ''} playsInline muted autoPlay hidden={fase === 'lista' || fase === 'error'} />
      {fase === 'lista' && foto && <img src={foto.url} alt="La foto que acabas de tomar" />}
      {fase === 'vista' && !contando && <span className="d-cf-guia"><Silueta pose={pose} /></span>}
      {fase === 'abriendo' && <p>Abriendo la cámara</p>}
      {fase === 'error' && <p role="alert">{error}</p>}
      {contando && <strong role="timer" aria-live="assertive">{cuenta}</strong>}
    </div>
    {fase === 'lista' && foto ? <footer className="d-cf-fin">
      <button type="button" className="d-btn green wide" onClick={() => onFoto(foto.blob)}>Usar foto</button>
      <button type="button" className="d-btn white wide" onClick={repite}>Repetir</button>
      <small>Se guarda solo en Bambú, no en tu galería.</small>
    </footer> : fase === 'error' ? <footer className="d-cf-fin">
      <button type="button" className="d-btn green wide" onClick={onSubir}>Subir foto</button>
      <button type="button" className="d-btn white wide" onClick={() => void abre(frente)}>Intentar otra vez</button>
    </footer> : <footer>
      <div className="d-cf-tiempo" role="group" aria-label="Temporizador">{TIEMPOS.map(([s, t]) => <button key={s} type="button" className={s === tiempo ? 'on' : ''} aria-pressed={s === tiempo} disabled={contando} onClick={() => { haptic(8); setTiempo(s); ponTiempo(s) }}>{t}</button>)}</div>
      <div className="d-cf-mando">
        <button type="button" disabled={contando} onClick={onSubir}>Subir foto</button>
        <button type="button" className="d-cf-disparo" disabled={fase !== 'vista'} onClick={boton} aria-label={contando ? 'Cancelar' : 'Tomar foto'}><i /></button>
        <button type="button" disabled={contando} onClick={() => { haptic(8); setFrente(!frente) }}>Voltear</button>
      </div>
    </footer>}
  </div>, document.body)
}
