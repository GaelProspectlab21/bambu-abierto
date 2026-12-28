import { useRef, useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import { guardaNoche, metasSueno, respuesta, TOLERANCIA } from './lib/sueno'
import { haptic } from './lib/haptic'
import { BroteArt } from './Brote'
import { DuoIcon } from './DuoIcons'

type Commit = (update: (d: AppData) => AppData) => void
const ESPERA = 450

export function PreguntasSueno({ data, commit, onListo }: { data: AppData; commit: Commit; onListo?: () => void }) {
  const [today] = useState(() => dateKey()), metas = metasSueno(data)
  const [durmio, setDurmio] = useState<boolean | null>(null), ultimo = useRef(0)
  const paso = durmio === null ? 0 : 1, meta = paso ? metas.despertar : metas.cama

  function contesta(si: boolean) {
    const ahora = Date.now()
    if (ahora - ultimo.current < ESPERA) return
    ultimo.current = ahora
    haptic(si ? [12, 30, 12] : 10)
    if (durmio === null) { setDurmio(si); return }
    commit(d => guardaNoche(d, respuesta(today, metasSueno(d), durmio, si)))
    onListo?.()
  }

  return <div className="d-quiz" key={paso}>
    <BroteArt mood={paso ? 'animo' : 'sueno'} size={110} />
    <p className="d-eyebrow">Tu sueño, {paso + 1} de 2</p>
    <h2 className="d-quiz-q">{paso ? '¿Te despertaste a tu hora?' : '¿Te dormiste a tu hora?'}</h2>
    <p className="d-sn-meta"><DuoIcon name={paso ? 'sol' : 'luna'} size={30} /><b>{meta}</b></p>
    <div className="d-quiz-answers">
      <button type="button" className="d-big-choice green" onClick={() => contesta(true)}><DuoIcon name="check" size={40} /><b>Sí</b><small>Lo logré</small></button>
      <button type="button" className="d-big-choice red" onClick={() => contesta(false)}><b className="d-no">×</b><b>No</b><small>Fallé</small></button>
    </div>
    <p className="d-hint">Hasta {TOLERANCIA} minutos después cuenta como a tiempo. Se contesta una sola vez.</p>
  </div>
}
