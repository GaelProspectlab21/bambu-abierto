import { useEffect, useMemo, useRef, useState } from 'react'
import { CamaraFoto } from './CamaraFoto'
import { DuoIcon } from './DuoIcons'
import { haptic } from './lib/haptic'
import { dateKey, makeId } from './lib/model'
import { compress, deletePhoto, listPhotos, savePhoto, type Photo } from './lib/photos'

export function FotoInicio({ foto, onFoto, onNo }: { foto: Photo | null; onFoto: (f: Photo | null) => void; onNo: () => void }) {
  const [camara, setCamara] = useState(false), [guardando, setGuardando] = useState(false), [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const url = useMemo(() => foto ? URL.createObjectURL(foto.blob) : '', [foto])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  const ya = useRef(!!foto), avisa = useRef(onFoto)
  avisa.current = onFoto
  useEffect(() => {
    if (ya.current) return
    let fuera = false
    listPhotos().then(l => { const f = l.find(x => x.day === dateKey() && x.pose === 'frente'); if (f && !fuera) avisa.current(f) }).catch(() => undefined)
    return () => { fuera = true }
  }, [])

  async function guarda(archivo: Blob | undefined) {
    if (!archivo) return
    setCamara(false); setGuardando(true); setError('')
    try {
      const nueva: Photo = { id: foto?.id ?? makeId(), day: dateKey(), pose: 'frente', at: Date.now(), ...await compress(archivo) }
      await savePhoto(nueva)
      haptic([12, 30, 12]); onFoto(nueva)
    } catch { setError('No se pudo guardar la foto. Intenta otra vez o sigue sin ella.') } finally { setGuardando(false); if (input.current) input.current.value = '' }
  }
  async function quita() {
    if (!foto) return
    try { await deletePhoto(foto.id); haptic(8); onFoto(null) } catch { setError('No se pudo quitar la foto. Intenta otra vez.') }
  }
  const abre = () => { haptic(8); setError(''); setCamara(true) }

  return <>
    <input ref={input} className="visually-hidden" type="file" accept="image/*" aria-label="Subir foto" tabIndex={-1} onChange={e => void guarda(e.target.files?.[0])} />
    <h1 className="ob-q">{foto ? 'Tu primera foto está lista' : '¿Quieres tomarte tu primera foto?'}</h1>
    <p className="ob-copy">{foto ? 'En un mes tomas otra y comparas.' : 'Es opcional, pero te la recomiendo: en un mes tomas otra y ves tu cambio.'}</p>
    {foto ? <div className="ob-foto">
      <img src={url} alt="Tu primera foto" />
      <div><button type="button" className="d-btn white" disabled={guardando} onClick={abre}>Repetir</button><button type="button" className="d-btn white" disabled={guardando} onClick={() => void quita()}>Quitar</button></div>
    </div> : <div className="ob-options ob-dos ob-grande">
      <button type="button" className="ob-option" disabled={guardando} onClick={abre}><strong>{guardando ? 'Guardando' : 'Sí, tomarla'}</strong></button>
      <button type="button" className="ob-option" disabled={guardando} onClick={onNo}><strong>Ahora no</strong></button>
    </div>}
    {error && <p className="ob-aviso" role="alert">{error}</p>}
    <p className="ob-amigos-luego"><DuoIcon name="candado" size={34} /><span>Se queda en tu cuenta de Bambú, solo en este aparato. No va a tu galería, a internet ni a tus amigos.</span></p>
    {!foto && <p className="ob-note">La puedes tomar después en Entrenar, Progreso.</p>}
    {camara && <CamaraFoto pose="frente" onFoto={f => void guarda(f)} onSubir={() => input.current?.click()} onCerrar={() => setCamara(false)} />}
  </>
}
