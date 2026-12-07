import { Fragment, useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import type { PersonalTask, Repite } from './lib/personal'
import { XP } from './lib/xp'
import { reward } from './juice'
import { playSound } from './lib/sounds'
import { haptic } from './lib/haptic'
import { Cabecera, fmtDay, Puntos } from './ui'
import { newTask, removeTask, toggleTask } from './HoyLista'
import { DuoIcon } from './DuoIcons'
import { BroteArt } from './BroteArt'
import { cuandoToca, enGrupos, esDeHoy, marcarSapo, moverTarea, repetirTarea } from './lib/tareas'
import { DiaPicker, RepetirPicker } from './DiaPicker'
import { SapoArt, SapoCard } from './Sapo'
import { TareasSemana } from './TareasSemana'
import { frasesDe } from './lib/companion'

type Commit = (update: (d: AppData) => AppData) => void
type Vista = 'hoy' | 'todas' | 'semana'
const VISTAS: [Vista, string][] = [['hoy', 'Hoy'], ['todas', 'Todas'], ['semana', 'Semana']]

/** Tres puntos: abre las opciones de una tarea (día, repetir, enfoque, borrar). */

/**
 * v13: Tareas abre en HOY (el sapo, lo atrasado y lo que vence hoy) para no abrumar. "Todas" junta lo
 * demás con separadores por día. Cada fila tiene un solo botón de opciones: a 320 px el texto se leía
 * partido letra por letra con tres botones al lado.
 */
export function TareasSimple({ data, commit, onFocus }: { data: AppData; commit: Commit; onFocus: (task?: { id: string; text: string }) => void }) {
  const today = dateKey()
  const [text, setText] = useState('')
  const [due, setDue] = useState<string | undefined>(today)
  const [repite, setRepite] = useState<Repite | undefined>()
  const [abierta, setAbierta] = useState<string | null>(null)
  const [showDone, setShowDone] = useState(false)
  const [vista, setVista] = useState<Vista>('hoy')
  const [eligiendo, setEligiendo] = useState(false)
  const [nota, setNota] = useState('')
  // 5-dic-2026: el texto de una tarea ya se puede corregir (antes había que borrarla y escribirla otra vez).
  const [borrador, setBorrador] = useState('')
  const live = data.tasks.filter(t => t.status !== 'archived')
  const pending = live.filter(t => t.status !== 'done').sort((a, b) => Number(b.sapo === today) - Number(a.sapo === today) || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || b.updatedAt - a.updatedAt)
  const deHoy = pending.filter(t => esDeHoy(t, today))
  const sapoHoy = deHoy.some(t => t.sapo === today)
  const otras = pending.length - deHoy.length
  // En Hoy el sapo ya está en su tarjeta: no se repite abajo. Al elegir sapo se ve todo.
  const agrupar = vista === 'todas' || eligiendo
  const enLista = agrupar ? pending : deHoy.filter(t => t.sapo !== today)
  const hechas = live.filter(t => t.status === 'done' && (vista !== 'hoy' || t.completedOn === today))
  const done = hechas.sort((a, b) => (b.completedOn ?? '').localeCompare(a.completedOn ?? '') || b.updatedAt - a.updatedAt).slice(0, 30)
  const doneToday = live.filter(t => t.status === 'done' && t.completedOn === today).length
  const lunes = (() => { const d = new Date(`${today}T12:00:00`); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dateKey(d) })()
  const atrasadas = pending.filter(t => !!t.dueDate && t.dueDate < today).length
  const hechasSemana = live.filter(t => t.status === 'done' && !!t.completedOn && t.completedOn >= lunes && t.completedOn <= today).length

  function add() {
    if (!text.trim()) return
    haptic(12)
    const t = newTask(text, due, repite, today)
    commit(d => ({ ...d, tasks: [t, ...d.tasks] }))
    if (vista === 'hoy' && !esDeHoy(t, today)) setNota(t.dueDate ? `Quedó para ${fmtDay(t.dueDate)}. La ves en Todas.` : 'Quedó sin fecha. La ves en Todas.')
    setText(''); setRepite(undefined)
  }
  function hecho(el: HTMLElement, id: string) {
    const t = data.tasks.find(x => x.id === id)
    const sapo = t?.sapo === today && t.status !== 'done'
    reward(el, sapo ? `+${XP.task + XP.sapo} XP` : `+${XP.task} XP`)
    if (sapo) playSound('achieve')
    toggleTask(commit, id, today)
    if (abierta === id) setAbierta(null)
  }
  function tocar(el: HTMLElement, id: string) {
    if (eligiendo) { haptic([10, 20, 10]); playSound('ribbit'); commit(d => marcarSapo(d, id, today)); setEligiendo(false); return }
    hecho(el, id)
  }
  function pickRepite(cada: Repite | undefined) {
    setRepite(cada)
    if (cada && !due) setDue(today)
  }

  const fila = (t: PersonalTask) => {
    const meta = cuandoToca(t, today, d => fmtDay(d))
    const open = abierta === t.id
    return <li key={t.id} className={`${t.dueDate && t.dueDate < today ? 'late' : ''} ${t.sapo === today ? 'sapo' : ''}`}>
      <button type="button" className="d-task" onClick={e => tocar(e.currentTarget, t.id)}>
        {eligiendo ? <span className="d-box sapo-pick"><SapoArt size={22} /></span> : t.sapo === today ? <span className="d-box sapo-box"><SapoArt size={24} /></span> : <span className="d-box" />}
        <span className="d-task-text"><b>{t.text}</b>{meta && <small>{meta}</small>}</span>
      </button>
      {!eligiendo && <button type="button" className={`d-x small tarea-mas ${open ? 'on' : ''}`} aria-label={`Opciones de ${t.text}`} aria-expanded={open} onClick={() => { setAbierta(open ? null : t.id); setBorrador(t.text) }}><Puntos /></button>}
      {open && !eligiendo && <div className="dia-mover-panel tarea-panel">
        <form className="tarea-renombrar" onSubmit={e => { e.preventDefault(); const nuevo = borrador.trim(); if (nuevo && nuevo !== t.text) { commit(d => ({ ...d, tasks: d.tasks.map(x => x.id === t.id ? { ...x, text: nuevo.slice(0, 200), updatedAt: Date.now() } : x) })); haptic(8) } setAbierta(null) }}>
          <input className="d-input" value={borrador} maxLength={200} onChange={e => setBorrador(e.target.value)} aria-label="Texto de la tarea" enterKeyHint="done" />
          <button type="submit" className="d-btn white small" disabled={!borrador.trim() || borrador.trim() === t.text}>Guardar</button>
        </form>
        <DiaPicker today={today} value={t.dueDate} sinFecha={!t.repite} onPick={day => commit(d => moverTarea(d, t.id, day))}>
          <RepetirPicker value={t.repite} onPick={cada => commit(d => repetirTarea(d, t.id, cada, today))} />
        </DiaPicker>
        <div className="tarea-acciones">
          <button type="button" className="d-btn white small" onClick={() => { setAbierta(null); onFocus({ id: t.id, text: t.text }) }}>Enfocarme en esta</button>
          <button type="button" className="d-btn white small tarea-borrar" onClick={() => { setAbierta(null); removeTask(commit, t.id) }}>Borrar</button>
        </div>
      </div>}
    </li>
  }

  return <section className="d-page">
    <Cabecera eyebrow="Tareas" title={deHoy.length ? `${deHoy.length} para hoy` : pending.length ? 'Hoy está libre' : '¡Todo listo!'}
      text={atrasadas ? (atrasadas === 1 ? 'Tienes 1 atrasada. Muévela de día o hazla primero.' : `Tienes ${atrasadas} atrasadas. Muévelas de día o hazlas primero.`) : doneToday ? `Ya ganaste +${doneToday * XP.task} XP hoy. Cada una vale +${XP.task}.` : deHoy.length ? `Cada una vale +${XP.task} XP. La difícil primero.` : `Cada una vale +${XP.task} XP`}
      datos={[
        { label: 'Para hoy', valor: deHoy.length, unidad: deHoy.length === 1 ? 'pendiente' : 'pendientes' },
        { label: 'Hechas hoy', valor: doneToday, unidad: `de ${doneToday + deHoy.length}`, pct: doneToday + deHoy.length ? doneToday / (doneToday + deHoy.length) * 100 : 0, bien: doneToday > 0 && !deHoy.length },
        { label: 'Esta semana', valor: hechasSemana, unidad: hechasSemana === 1 ? 'hecha' : 'hechas' },
      ]}
      aside={<BroteArt mood={!pending.length ? 'orgulloso' : doneToday ? 'animo' : 'feliz'} look="tareas" size={104} />} frases={frasesDe('Tareas', data)} />

    <button type="button" className="d-btn green wide focus-cta" onClick={() => { haptic(12); onFocus() }}>Bloque de enfoque</button>

    <div className="d-seg" role="tablist" aria-label="Vista de tareas">{VISTAS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={vista === k} className={vista === k ? 'on' : ''} onClick={() => { setVista(k); setEligiendo(false); setAbierta(null); setNota('') }}>{l}</button>)}</div>

    {vista === 'semana' ? <TareasSemana data={data} commit={commit} today={today} /> : <>
    {vista === 'hoy' && <SapoCard data={data} commit={commit} today={today} eligiendo={eligiendo} onElegir={() => { setEligiendo(!eligiendo); setAbierta(null) }} onComer={onFocus} onHecho={hecho} />}

    <form className="d-card d-form" onSubmit={e => { e.preventDefault(); add() }}>
      <input className="d-input" aria-label="Nueva tarea" value={text} onChange={e => { setText(e.target.value); setNota('') }} maxLength={200} placeholder="Escribe una tarea" />
      <DiaPicker today={today} value={due} onPick={setDue} sinFecha={!repite}>
        <RepetirPicker value={repite} onPick={pickRepite} />
      </DiaPicker>
      <button type="submit" className="d-btn green wide" disabled={!text.trim()}>{due === today ? 'Agregar para hoy' : due ? `Agregar para ${fmtDay(due)}` : 'Agregar sin fecha'}</button>
      {nota && <p className="tareas-nota" role="status">{nota}</p>}
    </form>

    <ul className={`d-tasks ${eligiendo ? 'eligiendo' : ''}`}>
      {agrupar
        ? enGrupos(enLista, today).map(g => <Fragment key={g.titulo}><li className="tareas-sep">{g.titulo}</li>{g.tareas.map(fila)}</Fragment>)
        : enLista.map(fila)}
      {!enLista.length && <li className="d-empty">{vista === 'hoy' ? sapoHoy ? 'Para hoy solo queda tu sapo.' : 'Nada para hoy. Escribe una arriba.' : 'Nada pendiente. Escribe una arriba.'}</li>}
    </ul>
    {vista === 'hoy' && !eligiendo && otras > 0 && <button type="button" className="d-link tareas-otras" onClick={() => setVista('todas')}>{otras === 1 ? 'Ver 1 más en otros días' : `Ver ${otras} más en otros días`}</button>}

    {done.length > 0 && <>
      <button type="button" className="d-btn white wide" onClick={() => setShowDone(!showDone)}>{showDone ? 'Ocultar hechas' : `${vista === 'hoy' ? 'Hechas hoy' : 'Ver hechas'} (${done.length})`}</button>
      {showDone && <ul className="d-tasks">{done.map(t => <li key={t.id} className="done">
        <button type="button" className="d-task" onClick={() => { playSound('undo'); toggleTask(commit, t.id, today) }}>
          <span className="d-box on"><DuoIcon name="check" size={22} /></span>
          <span className="d-task-text"><b>{t.text}</b>{t.completedOn && <small>{fmtDay(t.completedOn)}</small>}</span>
        </button>
      </li>)}</ul>}
    </>}
    </>}
  </section>
}
