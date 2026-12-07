import { useState } from 'react'
import type { AppData } from './lib/model'
import { acceptIdea, habitAdvice, skipIdea } from './lib/habitCoach'
import { habitOn } from './lib/jardin'
import { Sheet } from './Sheet'
import { BroteArt } from './BroteArt'
import { haptic } from './lib/haptic'
import { reward } from './juice'

type Commit = (update: (d: AppData) => AppData) => void

/**
 * v13 (29-nov): Brote te propone un hábito cada dos semanas, con Hábitos atómicos de James Clear.
 * Antes vivía en TodayPage, que dejó de mostrarse cuando Hoy pasó a ser el camino (HoyLista): la
 * función existía y nadie la veía. En Hoy es una línea, como la invitación de Oro; el detalle se
 * abre en una hoja para no cargar la pantalla principal.
 */
export function BroteHabito({ data, commit, onMessage, globo = false }: { data: AppData; commit: Commit; onMessage: (text: string, undo?: () => void) => void; globo?: boolean }) {
  const [open, setOpen] = useState(false)
  const advice = habitAdvice(data, (h, day) => habitOn(data, h, day))
  if (!advice) return null
  const pct = Math.round(advice.adherence * 100)
  // 6-dic: en Hoy lo dice Brote dentro de su globo (una línea con su botón), no una tarjeta que tapa el camino.
  return <>
    {globo ? <button type="button" className="d-dice-extra" onClick={() => { haptic(10); setOpen(true) }}>
      <span>{advice.kind === 'add' ? 'Tengo un hábito para ti.' : 'Antes de sumar, afianza uno.'}</span><b>Ver</b>
    </button> : <button type="button" className="d-brote-invite" onClick={() => { haptic(10); setOpen(true) }}>
      <BroteArt mood={advice.kind === 'add' ? 'orgulloso' : 'animo'} size={44} />
      <span>{advice.kind === 'add' ? <><b>Tengo un hábito para ti.</b> Uno solo, de dos minutos.</> : <><b>Antes de sumar, afianza uno.</b> Te digo cuál.</>}</span>
      <i aria-hidden="true">Ver</i>
    </button>}
    {open && advice.kind === 'add' && <Sheet title="Un hábito nuevo" onClose={() => setOpen(false)}>
      <div className="brote-habito">
        <p className="d-hint left">Cada dos semanas reviso cómo vas. Cumpliste {pct}% de tus hábitos: ya puedes con uno más.</p>
        <h3>{advice.idea.label}</h3>
        <dl className="brote-leyes">
          <div><dt>Quién eres</dt><dd>Cada vez que lo haces es un voto por ser alguien que {advice.idea.soy}.</dd></div>
          <div><dt>Cuándo y dónde</dt><dd>{advice.idea.cue}</dd></div>
          <div><dt>Empieza así</dt><dd>{advice.idea.dos} Dos minutos. Primero aprendes a presentarte; lo demás crece solo.</dd></div>
          <div><dt>Por qué</dt><dd>{advice.idea.why}</dd></div>
        </dl>
        <p className="d-hint left">Si un día fallas, no pasa nada. Que no sean dos seguidos.</p>
        <button type="button" className="d-btn green wide" onClick={e => {
          const idea = advice.idea
          reward(e.currentTarget, '+1 hábito'); haptic([12, 30, 20])
          commit(d => acceptIdea(d, idea)); setOpen(false)
          onMessage(`Nuevo hábito: ${idea.label}. Ya está en tu lista de hoy.`, () => commit(d => ({ ...d, settings: { ...d.settings, habits: d.settings.habits.filter(h => h.id !== idea.id) } })))
        }}>Lo sumo a mi lista</button>
        <button type="button" className="d-btn white wide" onClick={() => { commit(d => skipIdea(d, advice.idea.id)); setOpen(false) }}>Ahora no</button>
      </div>
    </Sheet>}
    {open && advice.kind === 'tighten' && <Sheet title="Afianza antes de sumar" onClose={() => setOpen(false)}>
      <div className="brote-habito">
        <p className="d-hint left">Cumpliste {pct}% de tus hábitos en dos semanas. Uno nuevo ahora se comería a los que ya tienes.</p>
        <h3>{advice.weakest.label}</h3>
        <dl className="brote-leyes">
          <div><dt>Hazlo fácil</dt><dd>Esta semana haz solo la versión de dos minutos. Si es leer, una página. Si es entrenar, ponte los tenis. Lo que cuenta es presentarte.</dd></div>
          <div><dt>Pégalo a algo</dt><dd>Dilo completo: «Después de cenar, haré {advice.weakest.label.toLowerCase()}». Cambia cenar por algo que ya hagas diario.</dd></div>
          <div><dt>Nunca dos</dt><dd>Fallar un día es un accidente. Fallar dos seguidos es empezar otro hábito.</dd></div>
        </dl>
        <button type="button" className="d-btn green wide" onClick={() => { commit(d => skipIdea(d, null)); setOpen(false) }}>Va, esta semana solo ese</button>
      </div>
    </Sheet>}
  </>
}
