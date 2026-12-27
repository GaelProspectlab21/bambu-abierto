import { useRef, useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import { contestada, contestar, lograda, morningHabits, morningQuestion } from './lib/manana'
import { haptic } from './lib/haptic'
import { rewardSound } from './ui'
import { BroteArt } from './Brote'
import { DuoIcon } from './DuoIcons'
import { Sheet } from './Sheet'

type Commit = (update: (d: AppData) => AppData) => void
const ESPERA = 450

export function MorningSheet({ data, commit, onClose }: { data: AppData; commit: Commit; onClose: () => void }) {
  const [today] = useState(() => dateKey())
  const list = morningHabits(data)
  const ultimo = useRef(0)
  const step = list.filter(x => contestada(data, today, x.id)).length
  const h = list.find(x => !contestada(data, today, x.id))
  const yes = list.filter(x => lograda(data, today, x.id)).length

  function answer(v: boolean) {
    const ahora = Date.now()
    if (!h || ahora - ultimo.current < ESPERA) return
    ultimo.current = ahora
    haptic(v ? [12, 30, 12] : 10)
    if (v || step + 1 >= list.length) rewardSound(step + 1 >= list.length)
    commit(d => contestar(d, today, h, v))
  }

  return <Sheet title={`Buenos días${data.profile.name ? `, ${data.profile.name}` : ''}`} tall onClose={onClose}>
    <div className="d-bar green"><span style={{ width: `${list.length ? step / list.length * 100 : 0}%` }} /></div>
    {h ? <div className="d-quiz" key={h.id}>
      <BroteArt mood="animo" size={110} />
      <p className="d-eyebrow">Pregunta {step + 1} de {list.length}</p>
      <h2 className="d-quiz-q">{morningQuestion(h)}</h2>
      <div className="d-quiz-answers">
        <button type="button" className="d-big-choice green" onClick={() => answer(true)}><DuoIcon name="check" size={40} /><b>Sí</b><small>Lo logré</small></button>
        <button type="button" className="d-big-choice red" onClick={() => answer(false)}><b className="d-no">×</b><b>No</b><small>Hoy no</small></button>
      </div>
      <p className="d-hint">Se contesta una sola vez.</p>
    </div> : <div className="d-quiz">
      <BroteArt mood={yes === list.length ? 'orgulloso' : 'feliz'} size={120} />
      <h2 className="d-quiz-q">{yes === list.length ? '¡Mañana perfecta!' : `Lograste ${yes} de ${list.length}`}</h2>
      <ul className="d-quiz-sum">{list.map(x => { const ok = lograda(data, today, x.id); return <li key={x.id} className={ok ? 'ok' : 'no'}><span>{ok ? '✓' : '×'}</span>{x.label}</li> })}</ul>
      <p className="d-hint">Ya quedó por hoy. Mañana te vuelvo a preguntar.</p>
      <button type="button" className="d-btn green wide" onClick={onClose}>Listo</button>
    </div>}
  </Sheet>
}
