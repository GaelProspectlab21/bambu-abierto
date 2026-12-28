import { useEffect, useMemo, useRef, useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import { comparteSueno, rachaSueno } from './lib/sueno'
import { ordenarSueno, publicarMiSemana, tablaSueno, type FilaSueno } from './lib/tablaAmigos'
import { compartirSueno } from './SuenoRacha'
import { SelloMedido } from '../../src/Sello'
import { Avatar } from './Tablas'

type Commit = (update: (d: AppData) => AppData) => void

export default function TablaSueno({ data, commit, uid, yo, vuelta, onOpen, onMessage }: { data: AppData; commit: Commit; uid: string; yo: { apodo: string; avatar: number }; vuelta: number; onOpen: (uid: string) => void; onMessage: (t: string) => void }) {
  const [otros, setOtros] = useState<FilaSueno[] | null>(null), [falla, setFalla] = useState(false)
  const comparte = comparteSueno(data), today = dateKey()
  const ahora = useRef({ data, yo })
  useEffect(() => { ahora.current = { data, yo } })
  useEffect(() => {
    let vivo = true
    const { data: d, yo: mio } = ahora.current
    publicarMiSemana(d, uid).catch(() => undefined).then(() => tablaSueno(d, uid, mio)).then(l => { if (vivo) { setFalla(false); setOtros(l.filter(f => !f.yo)) } }).catch(() => { if (vivo) setFalla(true) })
    return () => { vivo = false }
  }, [uid, comparte, vuelta])
  const filas = useMemo(() => otros ? ordenarSueno([...otros, ...(comparte ? [{ uid, ...yo, yo: true, s: rachaSueno(data, today) }] : [])]) : null, [otros, comparte, data, uid, yo, today])
  if (falla) return <p className="d-hint">No se pudo cargar. Revisa tu señal.</p>
  if (!filas) return <p className="d-hint">Cargando</p>
  return <>
    {!comparte && <div className="d-sn-entra"><b>¿Quién duerme mejor a su hora?</b><p>Tus amigos solo verían tu racha y cuántas noches lograste.</p><button type="button" className="d-btn green wide" onClick={() => { compartirSueno(data, commit, true, today).then(() => onMessage('Ya estás en la tabla de sueño.')).catch(() => onMessage('Quedó guardado. Se manda cuando vuelva la señal.')) }}>Entrar a la tabla</button></div>}
    {filas.length > 0 ? <ol className="d-tb-list">{filas.map(f => <li key={f.uid}>
      <button type="button" className={`d-tb-row ${f.yo ? 'me' : ''} p${Math.min(f.lugar, 4)}`} onClick={() => onOpen(f.uid)}>
        <span className="d-tb-place">{f.lugar}</span>
        <Avatar n={f.avatar} size={44} />
        <span className="d-tb-name"><b>{f.apodo}</b><small>{f.s.logradas} de {f.s.noches} {f.s.noches === 1 ? 'noche' : 'noches'}</small><SelloMedido pct={f.s.noches && f.s.medidas ? Math.round(f.s.medidas / f.s.noches * 100) : null} /></span>
        <span className="d-tb-val">{f.s.racha}<small> {f.s.racha === 1 ? 'noche' : 'noches'}</small></span>
      </button>
    </li>)}</ol> : <p className="d-hint left">Todavía nadie comparte su sueño.</p>}
    <p className="d-hint left">Cuenta la noche que te duermes y te despiertas a la hora que tú pusiste. "Medido" es lo que registró un reloj; lo demás lo contestó cada quien.</p>
  </>
}
