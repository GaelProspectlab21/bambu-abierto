import { nowIndex } from './lib/pasoAhora'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Sheet } from './Sheet'
import { activeHabits, dateKey, makeId, modulesOf, type AppData } from './lib/model'
import type { PersonalTask, Repite } from './lib/personal'
import { dayScore, firstDay, GOOD, habitOn, shiftDay, tasksFor } from './lib/jardin'
import { clockOf, COACH_FUTURE, lockActive, routineFor, routineProgress } from './lib/rutina'
import { readOn } from './lib/lectura'
import { broteLine, xpOn, XP } from './lib/xp'
import { haptic } from './lib/haptic'
import { reward } from './juice'
import { playSound } from './lib/sounds'
import { Cabecera, celebrate, useNow } from './ui'
import { readingSeconds } from './lib/readingSession'
import { DuoIcon, type DuoIconName } from './DuoIcons'
import { ReadSheet } from './LeerSheet'
import { MorningSheet, morningAnswered, morningDone } from './Manana'
import { setupMorning } from './lib/manana'
import { alternarTarea, REPITE_TXT } from './lib/tareas'
import { plural } from './lib/text'
import { removeWalkFromRoutine, walkDone, walkLabel, walkProgress, WALK_KM, WALK_MIN } from './lib/cardio'
import { CardioSheet } from './Cardio'
import type { Section } from './TodayPage'
import { anillosDe, cerrados, detalleAnillos, type Anillos } from './lib/anillos'
const ANILLO_NOMBRE: [keyof Anillos, string][] = [['cuerpo', 'Cuerpo'], ['mente', 'Mente'], ['alma', 'Hábitos']]
/** Lo que llevas del día (promedio de anillos activos) aviva el vaivén de Brote, como la energía de Finch. */
const energiaDe = (a: Anillos) => { const v = [a.cuerpo, a.mente, a.alma].filter((x): x is number => x !== null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : .3 }
import { AnillosDia, AnillosLeyenda } from './Anillos'
import { ofrecerOro, oroDe, type Ring } from './lib/oro'
import { OroInvite, OroSheet } from './Oro'
import { BroteHabito } from './BroteHabito'
import { TuCana } from './TuCana'
import { BroteGlobo, BroteToca, useBroteHoy } from './BroteHoy'
import { NotaPlegable, TareaDetalle } from './TareaDetalle'
import { openStretch, planEstiramiento, stretchedOn, stretchSlot, totalSeconds, type StretchWhen } from './lib/stretch'

type Commit = (update: (d: AppData) => AppData) => void

/** Repetir pide fecha: una tarea que se repite sin fecha queda para `hoy`. */
export function newTask(text: string, dueDate?: string, repite?: Repite, hoy = dateKey()): PersonalTask {
  const day = dueDate ?? (repite ? hoy : undefined)
  return { id: `t-${makeId()}`, text: text.trim().slice(0, 200), status: 'pending', minutes: 25, level: null, updatedAt: Date.now(), notes: '', project: '', subtasks: [], ...(day ? { dueDate: day } : {}), ...(repite ? { repite } : {}) }
}
export function toggleTask(commit: Commit, id: string, day = dateKey()) {
  haptic()
  commit(d => alternarTarea(d, id, day))
}
export function removeTask(commit: Commit, id: string) {
  commit(d => ({ ...d, tasks: d.tasks.map(t => t.id === id ? { ...t, status: 'archived', updatedAt: Date.now() } : t) }))
}

export { Sheet }

/** Saludo con tu nombre según la hora: la app te habla a ti, no a un usuario. */
function saludo(nombre: string): string {
  const h = new Date().getHours(), primero = (nombre || '').trim().split(/\s+/)[0]
  const base = h < 5 ? 'Ya es tarde' : h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
  return primero && primero !== 'Tú' ? `${base}, ${primero}` : base
}
type Kind = 'manana' | 'stretch' | 'train' | 'walk' | 'list' | 'read' | 'bible' | 'night'
type State = 'done' | 'now' | 'todo' | 'locked' | 'missed'
type PathNode = { kind: Kind; label: string; sub?: string; icon: DuoIconName; state: State; partial?: number; xp: number; live?: boolean; when?: StretchWhen }

/** 6-dic: estirar es un paso más del camino de HOY (antes era una tarjeta de 120 px arriba que tapaba el camino).
 *  Sale en su horario o si ya lo hiciste; nunca como "fallado" en días pasados. */
function stretchNode(data: AppData, today: string, when: StretchWhen): PathNode | null {
  const hecho = stretchedOn(data, today).has(when)
  if (!hecho && stretchSlot() !== when) return null
  const plan = planEstiramiento(when, today, data)
  const mins = Math.max(1, Math.round(totalSeconds(plan.steps) / 60))
  return { kind: 'stretch', when, label: 'Estirar', sub: hecho ? 'Hecho hoy' : `${mins} min · ${plan.tema.toLowerCase()}`, icon: 'estirar', state: hecho ? 'done' : 'todo', xp: XP.habit }
}

const WAVE = [0, 1.3, 0, -1.3]
const DAY_NAME = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const MONTH = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
function dayTitle(day: string): string {
  const d = new Date(`${day}T12:00:00`)
  return `${DAY_NAME[d.getDay()]} ${d.getDate()} ${MONTH[d.getMonth()]}`
}

type Item = { id: string; label: string; done: boolean; auto: boolean; kind: 'habit' | 'task'; late?: boolean; cuando?: string }
function listItems(data: AppData, day: string, today: string): Item[] {
  const habits: Item[] = activeHabits(data.settings).filter(h => h.when !== 'manana').map(h => ({ id: h.id, label: h.label, done: habitOn(data, h, day), auto: habitOn(data, h, day) && !(data.habits[day] ?? []).includes(h.id), kind: 'habit' }))
  const tasks: Item[] = (day === today
    ? data.tasks.filter(t => t.status !== 'archived' && ((t.status !== 'done' && t.dueDate && t.dueDate <= today) || (t.status === 'done' && t.completedOn === today && (!t.dueDate || t.dueDate <= today))))
    : tasksFor(data, day)).map(t => ({ id: t.id, label: t.text, done: t.status === 'done' && t.completedOn === day, auto: false, kind: 'task', late: !!t.dueDate && t.dueDate < today && t.status !== 'done', cuando: t.repite ? REPITE_TXT[t.repite] : !!t.dueDate && t.dueDate < today && t.status !== 'done' ? 'Atrasada' : 'Solo hoy' }))
  return [...habits, ...tasks]
}

function dayNodes(data: AppData, day: string, today: string): PathNode[] {
  const mods = modulesOf(data.settings)
  const future = day > today
  const out: PathNode[] = []
  const morning = morningDone(data, day)
  if (morning.total) {
    const done = morning.done >= morning.total
    out.push({ kind: 'manana', label: 'Buenos días', sub: future ? `${morning.total} preguntas` : `${morning.done} de ${morning.total}`, icon: 'sol', state: future ? 'locked' : done ? 'done' : day < today ? 'missed' : 'todo', partial: morning.done / morning.total, xp: XP.habit * morning.total })
  }
  const estiraManana = day === today ? stretchNode(data, today, 'manana') : null
  if (estiraManana) out.push(estiraManana)
  const rt = mods.training ? routineFor(data, day) : null
  if (rt) {
    const p = routineProgress(data, day, rt)
    const done = p.total > 0 && p.done >= p.total
    const locked = day === today && lockActive(data, today, clockOf(Date.now()))
    out.push({ kind: 'train', label: rt.title, sub: future ? (rt.items[0]?.name === COACH_FUTURE ? 'Lo decide tu coach' : plural(rt.items.length, 'ejercicio', 'ejercicios')) : done ? 'Completa' : `${p.done} de ${plural(p.total, 'serie', 'series')}${locked ? ' · redes bloqueadas' : ''}`, icon: locked && !done ? 'candado' : 'pesa', state: future ? 'locked' : done ? 'done' : day < today ? 'missed' : 'todo', partial: p.total ? p.done / p.total : 0, xp: XP.routine })
  }
  if (data.settings.walkDaily) {
    const done = walkDone(data, day), got = walkLabel(data, day)
    out.push({ kind: 'walk', label: 'Caminar', sub: future ? `${WALK_MIN} min o ${WALK_KM} km` : done ? got : got ? `Llevas ${got}` : `${WALK_MIN} min o ${WALK_KM} km`, icon: 'caminar', state: future ? 'locked' : done ? 'done' : day < today ? 'missed' : 'todo', partial: walkProgress(data, day), xp: 10 })
  }
  const items = listItems(data, day, today)
  if (items.length) {
    const d = items.filter(i => i.done).length
    out.push({ kind: 'list', label: 'Tu lista', sub: future ? `${items.length} ${items.length === 1 ? 'cosa' : 'cosas'}` : `${d} de ${items.length}`, icon: 'lista', state: future ? 'locked' : d === items.length ? 'done' : day < today ? 'missed' : 'todo', partial: d / items.length, xp: XP.habit * items.length })
  }
  if (mods.reading) {
    const done = readOn(data, day)
    out.push({ kind: 'read', label: '¿Leíste?', sub: future ? 'Lectura' : done ? 'Sí leíste' : undefined, icon: 'libro', state: future ? 'locked' : done ? 'done' : day < today ? 'missed' : 'todo', xp: XP.read })
  }
  // La Biblia ya no es un paso aparte (v11.1): leer es leer lo que leas. Sus capítulos se marcan en Lectura.
  // Cierra el día: ¿diste lo que traías? (la vara de Gael). Solo para quien la usa o ya pasó de las 7 pm.
  const estiraNoche = day === today ? stretchNode(data, today, 'noche') : null
  if (estiraNoche) out.push(estiraNoche)
  const usaNoche = data.checkins.some(c => typeof c.given === 'number')
  if (usaNoche || (day === today && new Date().getHours() >= 19)) {
    const done = data.checkins.some(c => c.day === day && typeof c.given === 'number')
    out.push({ kind: 'night', label: 'Noche', sub: done ? 'Cerraste el día' : '¿Diste lo que traías?', icon: 'luna', state: future ? 'locked' : done ? 'done' : day < today ? 'missed' : 'todo', xp: XP.habit })
  }
  if (day === today) {
    const i = nowIndex(out, new Date().getHours())
    if (i >= 0) out[i] = { ...out[i], state: 'now' }
  }
  return out
}

function Node({ n, x, onTap, mascot }: { n: PathNode; x: number; onTap: (el: HTMLElement) => void; mascot?: ReactNode }) {
  // v12: tu día es una caña que crece. Cada pendiente es un segmento; el avance lo llena desde abajo.
  const p = n.partial !== undefined && n.state !== 'done' && n.state !== 'locked' ? Math.max(0, Math.min(1, n.partial)) : 0
  return <div className={`d-step2 ${n.state}`} style={{ '--x': `${x * 62}px`, '--p': p } as CSSProperties}>
    {n.state === 'now' && <span className="d-start">Te toca</span>}
    <button type="button" className={`d-node2 ${n.state} ${n.live ? 'live' : ''}`} onClick={e => onTap(e.currentTarget)} aria-label={`${n.label}${n.sub ? `, ${n.sub}` : ''}`}>
      {p > 0 && <i className="d-node-llena" aria-hidden="true" />}
      <DuoIcon name={n.state === 'done' ? 'check' : n.state === 'locked' ? 'candado' : n.icon} size={44} />
    </button>
    <span className="d-step2-label"><b>{n.label}</b>{n.sub && <small>{n.sub}</small>}</span>
    {mascot}
  </div>
}

export function HoyLista({ data, commit, go, onMessage }: { data: AppData; commit: Commit; go: (s: Section) => void; onMessage: (t: string) => void }) {
  const today = dateKey()
  const [sheet, setSheet] = useState<'list' | 'read' | 'bible' | 'manana' | 'walk' | null>(null)
  const [oro, setOro] = useState<Ring | null>(null)
  const [text, setText] = useState('')
  const [daily, setDaily] = useState(false)
  const [edit, setEdit] = useState(false)
  const [editando, setEditando] = useState<string | null>(null)
  const live = !!data.activeReading
  const now = useNow(live, 1000)
  const xpToday = xpOn(data, today)
  const started = firstDay(data, today)
  const past = [shiftDay(today, -2), shiftDay(today, -1)].filter(d => d >= started && d < today)
  const todayNodes = dayNodes(data, today, today).map(n => n.kind === 'read' && data.activeReading ? { ...n, live: true, sub: `Leyendo ${Math.floor(readingSeconds(data.activeReading, now) / 60)} min` } : n)
  const hechosHoy = todayNodes.filter(n => n.state === 'done').length
  const line = broteLine(data, Date.now(), { done: hechosHoy, total: todayNodes.length })
  const brote = useBroteHoy(data, line, hechosHoy, !!sheet || !!oro)
  // El cofre se abre con la misma regla que da los XP del día bueno: 80%. La racha va aparte (un círculo, issue #6).
  const score = dayScore(data, today)
  const allDone = score.total > 0 && score.pct >= GOOD
  const items = listItems(data, today, today)
  const anillos = anillosDe(data, today)

  useEffect(() => {
    if (!data.settings.morningSetup) commit(d => d.settings.morningSetup ? d : setupMorning(d))
    if (!data.settings.cardioSetup) commit(d => d.settings.cardioSetup ? d : removeWalkFromRoutine(d))
  }, [data.settings.morningSetup, data.settings.cardioSetup]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const flag = `bambu.manana.abierta.${today}`
    try {
      if (new Date().getHours() >= 13 || localStorage.getItem(flag)) return
      const m = morningDone(data, today)
      if (!m.total || m.done >= m.total || morningAnswered(today).length) return
      localStorage.setItem(flag, '1')
      setSheet('manana')
    } catch { return }
  }, [data.settings.morningSetup]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Dos intentos: el segundo cubre fuentes o datos que llegan tarde y empujan el día de hoy hacia abajo.
    const ir = () => document.querySelector('.d-unit2.today')?.scrollIntoView({ block: 'start', behavior: 'auto' })
    const a = window.setTimeout(ir, 60), b = window.setTimeout(() => { const t = document.querySelector('.d-unit2.today'); if (t && Math.abs(t.getBoundingClientRect().top - parseFloat(getComputedStyle(t).scrollMarginTop)) > 60) ir() }, 450)
    return () => { window.clearTimeout(a); window.clearTimeout(b) }
  }, [])

  function tap(n: PathNode, day: string) {
    haptic(10)
    if (n.state === 'locked') { onMessage(`Se abre el ${dayTitle(day).toLowerCase()}.`); return }
    if (day !== today) { onMessage(n.state === 'done' ? 'Ese día lo cumpliste.' : 'Ese día ya pasó. Hoy cuenta más.'); return }
    if (n.kind === 'train') go('Entrenar')
    else if (n.kind === 'stretch') openStretch(n.when ?? 'manana')
    else if (n.kind === 'bible') setSheet('bible')
    else if (n.kind === 'night') go('Noche')
    else setSheet(n.kind)
  }
  function toggleHabit(id: string, el: HTMLElement) {
    const on = (data.habits[today] ?? []).includes(id)
    if (!on) reward(el, `+${XP.habit} XP`)
    else playSound('undo')
    haptic(on ? 8 : [12, 30, 12])
    commit(d => { const cur = d.habits[today] ?? []; return { ...d, habits: { ...d.habits, [today]: cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id] } } })
  }
  function toggleItem(it: Item, el: HTMLElement) {
    if (it.auto) return
    if (it.kind === 'habit') { toggleHabit(it.id, el); return }
    if (!it.done) reward(el, `+${XP.task} XP`)
    else playSound('undo')
    toggleTask(commit, it.id, today)
  }
  function removeItem(it: Item) {
    if (it.kind === 'habit') commit(d => ({ ...d, settings: { ...d.settings, habits: d.settings.habits.map(x => x.id === it.id ? { ...x, archived: true } : x) } }))
    else removeTask(commit, it.id)
  }
  function add() {
    const label = text.trim()
    if (!label) return
    haptic(12)
    if (daily) commit(d => ({ ...d, settings: { ...d.settings, habits: [...d.settings.habits, { id: `h-${makeId().slice(0, 8)}`, label: label.slice(0, 60), mark: label.charAt(0).toUpperCase() }] } }))
    else commit(d => ({ ...d, tasks: [newTask(label, today), ...d.tasks] }))
    setText('')
  }

  const unit = (day: string, kind: 'past' | 'today' | 'future', nodes: PathNode[], offset: number) => {
    const done = nodes.filter(n => n.state === 'done').length
    const rt = routineFor(data, day)
    return <section className={`d-unit2 ${kind}`} key={day}>
      {/* v11.5: la cabecera de hoy era una tarjeta de 200 px con el detalle siempre abierto. Ahora es una
          línea; el detalle de cada anillo se abre al tocarla. */}
      {kind === 'today' ? (() => {
        // 5-dic (tarde): Hoy abre con la misma portada que todas las secciones. Las tres cifras son tus anillos;
        // tocar la portada abre qué cuenta en cada uno (antes era una línea y el detalle escondido).
        const oro = oroDe(data, today, anillos)
        const vivos = ANILLO_NOMBRE.filter(([k]) => anillos[k] !== null)
        // 22-dic (v2): la portada de Hoy es Tu caña. En compu ocupa la columna fija de la izquierda (donde
        // estaban los anillos con tres barras) y los anillos se ven al tocarla, en su hoja.
        return <Cabecera className="hoy-cab" eyebrow={dayTitle(day)} title={saludo('')} label="Tu día">
          <TuCana data={data} today={today} pasos={todayNodes.map(n => n.state === 'done' ? 1 : n.partial ?? 0)} ahora={todayNodes.findIndex(n => n.state === 'now')} faltan={todayNodes.filter(n => n.state !== 'done').map(n => ({ label: n.label, ir: () => tap(n, today) }))}
            anillos={vivos.length ? <div className="tc-anillos"><AnillosDia a={anillos} oro={oro} size={96} /><p>{cerrados(anillos)} de {vivos.length} cerrados.</p><AnillosLeyenda a={anillos} oro={oro} detalle={detalleAnillos(data, today)} /></div> : undefined} />
        </Cabecera>
      })() : <header className="d-unit2-head">
        <div><b>{kind === 'future' && day === shiftDay(today, 1) ? 'Mañana' : dayTitle(day)}</b>
          <span>{kind === 'future' ? (rt ? rt.title : 'Día de descanso') : `${done} de ${nodes.length} hechos`}</span></div>
        <DuoIcon name={kind === 'future' ? 'candado' : kind === 'past' && done === nodes.length && nodes.length ? 'check' : 'casa'} size={36} />
      </header>}
      {kind === 'today' && ofrecerOro(data, today, anillos) && <OroInvite ring={ofrecerOro(data, today, anillos)!} onOpen={() => setOro(ofrecerOro(data, today, anillos))} />}
      {/* 6-dic: lo que dice Brote ya no va apretado bajo el paso: es un globo a lo ancho que sale de él. */}
      {nodes.flatMap((n, i) => {
        const now = kind === 'today' && n.state === 'now'
        const paso = <Node key={`${n.kind}-${n.when ?? ''}`} n={n} x={WAVE[(offset + i) % WAVE.length]} onTap={() => tap(n, day)}
          mascot={now ? <BroteToca b={brote} energia={energiaDe(anillos)} /> : undefined} />
        return now ? [paso, <BroteGlobo key="dice" b={brote} extra={<BroteHabito data={data} commit={commit} onMessage={onMessage} globo />} />] : [paso]
      })}
      {kind === 'today' && <div className="d-step2 chest">
        <button type="button" className={`d-chest ${allDone ? 'open' : ''}`} onClick={() => allDone ? celebrate({ kind: 'day', title: '¡Día completo!', text: `Ganaste ${xpToday} XP hoy. Tu bambú está en flor.` }) : onMessage(`Vas en ${Math.round(score.pct * 100)}%. Al 80% se abre el cofre.`)} aria-label="Cofre del día">
          <DuoIcon name="cofre" size={64} off={!allDone} />
        </button>
        <span className="d-step2-label"><b>{allDone ? '¡Cofre abierto!' : 'Cofre del día'}</b><small>+{XP.goodDay} XP al 80%</small></span>
      </div>}
      {kind === 'today' && !nodes.length && <p className="d-empty">Agrega algo a tu lista para empezar tu camino.</p>}
      {/* Sin paso pendiente no hay globo: el consejo de hábito (cada dos semanas) queda abajo del camino. */}
      {kind === 'today' && !nodes.some(n => n.state === 'now') && <BroteHabito data={data} commit={commit} onMessage={onMessage} />}
    </section>
  }

  let offset = 0
  const blocks: ReactNode[] = []
  for (const d of past) { const nodes = dayNodes(data, d, today); blocks.push(unit(d, 'past', nodes, offset)); offset += nodes.length }
  blocks.push(unit(today, 'today', todayNodes, offset)); offset += todayNodes.length + 1
  // Mañana se ve como una sola tarjeta corta: qué toca y cuántos pasos. Tres días bloqueados repetidos eran ruido.
  const manana = shiftDay(today, 1)
  const mananaNodes = dayNodes(data, manana, today)
  const mananaRt = routineFor(data, manana)
  blocks.push(<section className="d-next" key={manana} aria-label="Mañana">
    <div><b>Mañana</b><span>{mananaRt ? mananaRt.title : 'Descanso'} · {mananaNodes.length} {mananaNodes.length === 1 ? 'paso' : 'pasos'}</span></div>
    <ul>{mananaNodes.map(n => <li key={n.kind}><DuoIcon name={n.icon} size={22} off />{n.kind === 'train' ? (mananaRt?.title ?? n.label) : n.label}</li>)}</ul>
  </section>)
  const doneItems = items.filter(i => i.done).length

  return <section className="d-page d-home">
    <div className="d-road">{blocks}</div>

    {sheet === 'list' && <Sheet title="Tu lista de hoy" tall onClose={() => { setSheet(null); setEdit(false) }}>
      <div className="d-goal-top"><b>{doneItems} de {items.length} hechas</b><button type="button" className="d-link" onClick={() => setEdit(!edit)}>{edit ? 'Listo' : 'Editar'}</button></div>
      <div className="d-bar green"><span style={{ width: `${items.length ? doneItems / items.length * 100 : 0}%` }} /></div>
      <ul className="d-tasks">
        {items.map(it => <li key={it.id} className={`${it.done ? 'done' : ''} ${it.late ? 'late' : ''}`}>
          <button type="button" className="d-task" disabled={it.auto} onClick={e => toggleItem(it, e.currentTarget)}>
            <span className={`d-box ${it.done ? 'on' : ''}`}>{it.done && <DuoIcon name="check" size={22} />}</span>
            <span className="d-task-text"><b>{it.label}</b><small>{it.kind === 'habit' ? 'Diario' : it.cuando}{it.auto ? ' · se marcó solo' : ''}</small></span>
          </button>
          {edit && <button type="button" className="d-x small" aria-label={`Quitar ${it.label}`} onClick={() => removeItem(it)}>×</button>}
          {/* 11-dic: la nota que te dejaron se ve el día que toca, aquí mismo. */}
          {it.kind === 'task' && (() => { const t = data.tasks.find(x => x.id === it.id); return t ? <NotaPlegable tarea={t} commit={commit} onEditar={() => setEditando(t.id)} /> : null })()}
        </li>)}
        {!items.length && <li className="d-empty">Tu lista está vacía. Agrega algo abajo.</li>}
      </ul>
      <form className="d-form" onSubmit={e => { e.preventDefault(); add() }}>
        <input className="d-input" value={text} onChange={e => setText(e.target.value)} maxLength={60} placeholder="Agregar algo por hacer" />
        <div className="d-seg">
          <button type="button" className={!daily ? 'on' : ''} onClick={() => setDaily(false)}>Solo hoy</button>
          <button type="button" className={daily ? 'on' : ''} onClick={() => setDaily(true)}>Todos los días</button>
        </div>
        <button type="submit" className="d-btn green wide" disabled={!text.trim()}>Agregar</button>
      </form>
    </Sheet>}
    {editando && <TareaDetalle id={editando} data={data} commit={commit} today={today} onClose={() => setEditando(null)} />}
    {sheet === 'walk' && <CardioSheet data={data} commit={commit} onClose={() => setSheet(null)} onMessage={onMessage} />}
    {sheet === 'manana' && <MorningSheet data={data} commit={commit} onClose={() => setSheet(null)} />}
    {(sheet === 'read' || sheet === 'bible') && <ReadSheet data={data} commit={commit} biblia={sheet === 'bible'} onClose={() => setSheet(null)} onMessage={onMessage} />}
    {oro && <OroSheet ring={oro} day={today} commit={commit} onClose={() => setOro(null)} />}
  </section>
}
