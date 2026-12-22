import { useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import { guardaNoche, habitoDespertar, habitoDormir, habitosSueno, metasSueno, respuesta, TOLERANCIA } from './lib/sueno'
import { hhmm, minutesOf } from './lib/reminders'
import { haptic } from './lib/haptic'
import { XP } from './lib/xp'
import { reward } from './juice'
import { BroteArt } from './Brote'
import { DuoIcon } from './DuoIcons'

type Commit = (update: (d: AppData) => AppData) => void

export function PreguntasSueno({ data, commit, onListo }: { data: AppData; commit: Commit; onListo: () => void }) {
  const today = dateKey(), metas = metasSueno(data)
  const [paso, setPaso] = useState<0 | 1>(0)
  const [hora, setHora] = useState<string | null>(null)
  const [cama, setCama] = useState<{ si: boolean; hora: string } | null>(null)
  const meta = paso ? metas.despertar : metas.cama
  const habito = habitosSueno(data).find(paso ? habitoDespertar : habitoDormir)
  const nuevo = !!habito && !(data.habits[today] ?? []).includes(habito.id)

  function sigue(si: boolean, h: string) {
    setHora(null)
    if (!paso) { setCama({ si, hora: h }); setPaso(1); return }
    if (!cama) return
    commit(d => guardaNoche(d, respuesta(today, metas, cama.hora, h, cama.si, si)))
    onListo()
  }
  function contesta(si: boolean, el: HTMLElement) {
    haptic(si ? [12, 30, 12] : 10)
    if (!si) { setHora(hhmm(minutesOf(meta) + 60)); return }
    if (nuevo) reward(el, `+${XP.habit} XP`)
    sigue(true, meta)
  }

  return <div className="d-quiz">
    <BroteArt mood={paso ? 'animo' : 'sueno'} size={110} />
    <p className="d-eyebrow">Tu sueño, {paso + 1} de 2</p>
    <h2 className="d-quiz-q">{hora !== null ? (paso ? '¿A qué hora te despertaste?' : '¿A qué hora te dormiste?') : paso ? '¿Te despertaste a tu hora?' : '¿Te dormiste a tu hora?'}</h2>
    {hora !== null ? <form className="d-sn-hora" onSubmit={e => { e.preventDefault(); if (hora) sigue(false, hora) }}>
      <input className="d-input" type="time" aria-label="Hora aproximada" value={hora} onChange={e => setHora(e.target.value)} />
      <p className="d-hint">Más o menos está bien.</p>
      <button type="submit" className="d-btn green wide" disabled={!hora}>Seguir</button>
      <button type="button" className="d-link" onClick={() => setHora(null)}>Atrás</button>
    </form> : <>
      <p className="d-sn-meta"><DuoIcon name={paso ? 'sol' : 'luna'} size={30} /><b>{meta}</b></p>
      <div className="d-quiz-answers">
        <button type="button" className="d-big-choice green" onClick={e => contesta(true, e.currentTarget)}><DuoIcon name="check" size={40} /><b>Sí</b><small>{nuevo ? `+${XP.habit} XP` : 'Bien'}</small></button>
        <button type="button" className="d-big-choice red" onClick={e => contesta(false, e.currentTarget)}><b className="d-no">×</b><b>No, fallé</b><small>Hoy se arregla</small></button>
      </div>
      <p className="d-hint">Hasta {TOLERANCIA} minutos después cuenta como a tiempo.</p>
      {paso === 1 && <button type="button" className="d-link" onClick={() => { setPaso(0); setHora(null) }}>Atrás</button>}
    </>}
  </div>
}
