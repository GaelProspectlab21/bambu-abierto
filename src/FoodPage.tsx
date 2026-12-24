import { useEffect, useRef, useState } from 'react'
import { dateKey, type AppData, type BodyLog, type Meal, type MealSlot, type NutritionGoal, type NutritionProfile } from './lib/model'
import { currentWeight, dayTotals, mealTotals, PHASE_LABEL, planFor, shiftDay, SLOT_LABEL, slotFor, type AdultPlan, type GrowthPlan } from './lib/nutrition'
import { FoodLogger } from './FoodLogger'
import { FoodCheckin } from './FoodCheckin'
import { NutrientesCard } from './NutrientesCard'
import { Plegable } from './Plegable'
import { DuoIcon } from './DuoIcons'
import { BroteArt } from './BroteArt'
import { Cabecera, fmtDay, Puntos } from './ui'
import { borrarFotoComida, fotoComida, guardarFotoComida, prepararFoto } from './lib/fotosComida'
import { mil, plural } from './lib/text'
import { GRUPO_NOMBRE, gruposComida, serieComida, statsComida } from './lib/comidaStats'
import { frasesDe } from './lib/companion'

type Commit = (update: (d: AppData) => AppData) => void
type Props = { data: AppData; commit: Commit; onMessage: (t: string, undo?: () => void) => void }

export const OPEN_MEAL_KEY = 'bambu.openMeal'
const SLOTS = Object.keys(SLOT_LABEL) as MealSlot[]
type VistaComida = 'hoy' | 'semana' | 'metas'
const VISTAS_COMIDA: [VistaComida, string][] = [['hoy', 'Hoy'], ['semana', 'Semana'], ['metas', 'Metas']]

function Barra({ label, value, meta, unidad = '' }: { label: string; value: number; meta?: number; unidad?: string }) {
  const pct = meta ? Math.min(100, Math.round(value / meta * 100)) : 0
  return <div className={`d-comida-barra ${meta && value >= meta ? 'llena' : ''}`}>
    <div><span>{label}</span><b>{mil(value)}{unidad}{meta ? <small> de {mil(meta)}{unidad}</small> : null}</b></div>
    <i role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={meta || 0} aria-valuenow={value}><u style={{ width: `${pct}%` }} /></i>
  </div>
}

function nombreComida(m: Meal): string {
  // Alimentos completos mientras quepan en ~40 letras; el resto se cuenta ("y 2 más"), sin cortar palabras.
  const names = m.items.map(i => i.name.toLowerCase())
  let n = 1
  while (n < names.length && names.slice(0, n + 1).join(', ').length <= 40) n++
  const t = names.slice(0, n).join(', ') + (names.length > n ? ` y ${names.length - n} más` : '')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

function useFotos(meals: Meal[]): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const ids = meals.map(m => m.id).join(',')
  useEffect(() => {
    let vivo = true
    const hechas: string[] = []
    Promise.all(meals.map(async m => { const b = await fotoComida(m.id).catch(() => null); return [m.id, b] as const })).then(lista => {
      if (!vivo) return
      const out: Record<string, string> = {}
      for (const [id, b] of lista) if (b) { const u = URL.createObjectURL(b); hechas.push(u); out[id] = u }
      setUrls(out)
    })
    return () => { vivo = false; hechas.forEach(u => URL.revokeObjectURL(u)) }
  }, [ids]) // eslint-disable-line react-hooks/exhaustive-deps
  return urls
}

/** v14 · Comida más ordenada (mezcla de Ricardo y Gael): cada tiempo de comida con lo que llevas y su botón. */
function PorTiempo({ data, today, growth, fotos, onAgregar, onBorrar }: { data: AppData; today: string; growth: boolean; fotos: Record<string, string>; onAgregar: (s: MealSlot) => void; onBorrar: (id: string) => void }) {
  // 5-dic: con el look de Tareas. Cada tiempo es una fila (cuadro, nombre, lo que llevas); tocarla agrega y los tres
  // puntos abren lo que comiste para borrarlo, igual que las opciones de una tarea.
  const [abierto, setAbierto] = useState<MealSlot | null>(null)
  return <ul className="d-tasks comida-tiempos">
    {SLOTS.map(s => {
      const meals = data.meals.filter(m => m.day === today && m.slot === s).sort((a, b) => a.at - b.at)
      const x = meals.reduce((acc, m) => { const t = mealTotals(m); return { kcal: acc.kcal + t.kcal, protein: acc.protein + t.protein } }, { kcal: 0, protein: 0 })
      const open = abierto === s && meals.length > 0
      return <li key={s} className={meals.length ? 'comida-lleno' : ''}>
        <button type="button" className="d-task" aria-label={`Agregar a ${SLOT_LABEL[s].toLowerCase()}`} onClick={() => onAgregar(s)}>
          <span className={`d-box ${meals.length ? 'on' : ''}`}>{meals.length ? <DuoIcon name="check" size={20} /> : <DuoIcon name="mas" size={18} off />}</span>
          <span className="d-task-text"><b>{SLOT_LABEL[s]}</b><small>{meals.length ? `${meals.map(nombreComida).join(', ')} · ${growth ? `${Math.round(x.protein)} g de proteína` : `${mil(x.kcal)} kcal`}` : 'Sin registrar'}</small></span>
        </button>
        {meals.length > 0 && <button type="button" className={`d-x small tarea-mas ${open ? 'on' : ''}`} aria-label={`Lo que comiste en ${SLOT_LABEL[s].toLowerCase()}`} aria-expanded={open} onClick={() => setAbierto(open ? null : s)}><Puntos /></button>}
        {open && <ul className="d-comida-lista tarea-panel">{meals.map(m => { const t = mealTotals(m); return <li key={m.id}>
          {fotos[m.id] ? <img src={fotos[m.id]} alt="" /> : <span className="d-comida-ico"><DuoIcon name="plato" size={22} /></span>}
          <span className="d-comida-txt"><small>{nombreComida(m)}</small></span>
          <em>{growth ? `${Math.round(t.protein)} g` : `${mil(t.kcal)} kcal`}</em>
          <button type="button" className="d-x" aria-label={`Borrar ${nombreComida(m)}`} onClick={() => onBorrar(m.id)}>×</button>
        </li> })}</ul>}
      </li>
    })}
  </ul>
}

/** v14 · Estadísticas de Ricardo (7 o 30 días, promedios, días con proteína y grupos que más comes). */
function Estadisticas({ data, today, metas, growth }: { data: AppData; today: string; metas: { kcal: number; protein: number } | null; growth: boolean }) {
  const [n, setN] = useState<7 | 30>(7)
  const serie = serieComida(data, today, n)
  const st = statsComida(data, today, metas, n)
  const grupos = gruposComida(data, today, n).slice(0, 5)
  const max = Math.max(1, metas?.kcal ?? 0, ...serie.map(d => d.kcal))
  if (!st.dias) return null
  return <div className="d-card comida-stats">
    <div className="d-card-head"><h2>Cómo vas</h2><div className="d-seg">{([7, 30] as const).map(k => <button key={k} type="button" className={n === k ? 'on' : ''} onClick={() => setN(k)}>{k} días</button>)}</div></div>
    <div className={`comida-barras n${n}`} role="img" aria-label={`Energía por día, últimos ${n} días`}>
      {metas && <span className="comida-piso" style={{ bottom: `${metas.kcal / max * 100}%` }}><small>{growth ? 'tu piso' : 'tu meta'}</small></span>}
      {serie.map(d => <i key={d.day} className={metas && d.kcal >= metas.kcal ? 'llego' : d.meals ? '' : 'vacio'} style={{ height: `${Math.max(2, d.kcal / max * 100)}%` }} title={`${fmtDay(d.day)}: ${mil(d.kcal)} kcal`} />)}
    </div>
    <div className="fin-tres chico">
      <div><small>Promedio</small><b>{mil(st.promKcal)} kcal</b></div>
      <div><small>Proteína</small><b>{st.promProteina} g</b></div>
      <div><small>Días con proteína</small><b>{st.diasProteina} de {st.dias}</b></div>
    </div>
    {grupos.length > 0 && <ul className="fin-barras">{grupos.map(g => <li key={g.grupo}><span>{GRUPO_NOMBRE[g.grupo]}</span><i style={{ width: `${Math.max(4, g.pct)}%` }} /><b>{Math.round(g.pct)} %</b></li>)}</ul>}
  </div>
}

/** La semana de Ricardo, arriba: un vistazo antes de todo. */
function Semana({ data, plan, arriba = false }: { data: AppData; plan: GrowthPlan | AdultPlan; arriba?: boolean }) {
  const today = dateKey()
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6))
  return <div className={arriba ? 'comida-semana-arriba' : 'd-card'}>
    {!arriba && <div className="d-card-head"><h2>Tu semana</h2></div>}
    <div className="d-comida-semana">{days.map(d => {
      const t = dayTotals(data, d)
      const hit = plan.mode === 'crecimiento' ? t.proteinMeals >= 4 : !!plan.protein && t.protein >= plan.protein * 0.9
      return <div key={d} className={`${hit ? 'hit' : t.meals ? 'some' : ''} ${d === today ? 'today' : ''}`}>
        <small>{new Intl.DateTimeFormat('es-MX', { weekday: 'narrow' }).format(new Date(`${d}T12:00:00`))}</small>
        <i aria-label={`${plural(t.meals, 'comida', 'comidas')}${hit ? ', meta de proteína' : ''}`}>{hit ? <DuoIcon name="check" size={18} /> : t.meals || ''}</i>
      </div>
    })}</div>
    {!arriba && <p className="d-hint left">{plan.mode === 'crecimiento' ? 'Palomita: 4 comidas con proteína ese día. El número: comidas registradas.' : 'Palomita: llegaste a tu proteína. El número: comidas registradas.'}</p>}
  </div>
}

function Method() {
  return <details className="d-more"><summary>Cómo decide bambú</summary>
    <ol className="d-metodo">
      <li><b>Mide.</b> Lo que comes en segundos y tu peso de la mañana. El promedio de la semana manda, no el día.</li>
      <li><b>Decide.</b> La fase sale de tu cintura entre tu estatura, tus años entrenando y tu meta.</li>
      <li><b>Calibra.</b> Arranca con la fórmula de Mifflin-St Jeor. Con tres semanas de registros, tu gasto real sale de lo que comiste y lo que cambió tu peso.</li>
      <li><b>Ajusta.</b> Cada semana contra un ritmo con evidencia: definir 0.5 a 1% del peso por semana, ganar 0.25 a 0.5%, proteína de 1.6 a 2.2 g por kilo.</li>
    </ol>
    <p className="d-hint left">Fuentes: Helms 2014, Iraki 2019, Morton 2018, Frankenfield 2005, Barakat 2020, Ashwell 2012.</p>
  </details>
}

function Metas({ data, commit, growth, plan }: { data: AppData; commit: Commit; growth: boolean; plan: GrowthPlan | AdultPlan }) {
  const today = dateKey()
  const n = data.settings.nutrition ?? {}
  const last = (k: 'heightCm' | 'waistCm') => [...data.body].filter(b => b[k]).sort((a, b) => b.day.localeCompare(a.day))[0]?.[k]
  const weight = currentWeight(data, today)
  const [draft, setDraft] = useState({ weight: '', height: '', waist: '', age: '' })
  const setN = (patch: NutritionProfile) => commit(d => ({ ...d, settings: { ...d.settings, nutrition: { ...d.settings.nutrition, ...patch } } }))
  const save = () => {
    const w = Number(draft.weight), h = Number(draft.height), c = Number(draft.waist), a = Number(draft.age)
    if (Number.isInteger(a) && a >= 8 && a <= 99) commit(d => ({ ...d, settings: { ...d.settings, age: a, sinEdad: undefined } }))
    if (!draft.weight && !draft.height && !draft.waist) { setDraft({ weight: '', height: '', waist: '', age: '' }); return }
    commit(d => {
      const row: BodyLog = { ...(d.body.find(b => b.day === today) ?? { id: today, day: today }) }
      if (w >= 20 && w <= 250) row.weightKg = w
      if (h >= 100 && h <= 230) row.heightCm = h
      if (c >= 40 && c <= 200) row.waistCm = c
      return { ...d, body: [...d.body.filter(b => b.day !== today), row] }
    })
    setDraft({ weight: '', height: '', waist: '', age: '' })
  }
  const sinEdad = data.settings.sinEdad === true
  const chips = <T extends string | number>(label: string, value: T | undefined, ops: [T, string][], on: (v: T) => void) => <div className="d-field">{label}
    <div className="d-chips">{ops.map(([v, l]) => <button key={String(v)} type="button" className={value === v ? 'on' : ''} aria-pressed={value === v} onClick={() => on(v)}>{l}</button>)}</div></div>
  const rate = (v: number) => `${v > 0 ? '+' : ''}${(v * 100).toFixed(2).replace(/0$/, '')}%`
  return <div className="d-card d-comida-metas" id="tus-metas">
    <div className="d-card-head"><h2>Tus metas</h2></div>
    {plan.mode === 'crecimiento' ? (plan.floor ? <ul className="d-comida-datos">
      <li><span>Tu gasto</span><b>{mil(plan.floor.eer)} kcal</b></li>
      <li><span>Tu piso</span><b>{mil(plan.floor.kcal)} kcal</b></li>
      <li><span>Proteína</span><b>{plan.floor.protein} g o más</b></li>
    </ul> : <p className="d-hint left">Pon tu peso y estatura y te calculo tu piso de energía para crecer.</p>)
      : plan.tdee ? <ul className="d-comida-datos">
        <li><span>{plan.phase ? PHASE_LABEL[plan.phase] : 'Tu plan'}</span><b>{mil(plan.kcal ?? 0)} kcal</b></li>
        <li><span>Gasto diario</span><b>{mil(plan.tdee.value)} kcal</b></li>
        <li><span>Ritmo</span><b>{plan.rate.target === 0 ? 'Peso estable' : `${rate(plan.rate.target)} / semana`}</b></li>
      </ul> : <p className="d-hint left">Pon tu peso, estatura y cintura, y tu meta. Con eso te calculo calorías y proteína.</p>}
    {sinEdad && <p className="d-hint left">No pusiste tu edad. Mientras no la pongas, te cuido como a alguien que está creciendo: nunca te pongo tope de calorías.</p>}
    <div className="d-comida-medidas">
      <label>Edad<input className="d-input" inputMode="numeric" placeholder={sinEdad ? 'Opcional' : String(data.settings.age)} value={draft.age} onChange={e => setDraft(x => ({ ...x, age: e.target.value.replace(/\D/g, '').slice(0, 2) }))} /></label>
      <label>Peso (kg)<input className="d-input" inputMode="decimal" placeholder={weight ? weight.toFixed(1) : '70'} value={draft.weight} onChange={e => setDraft(x => ({ ...x, weight: e.target.value.replace(',', '.').replace(/[^\d.]/g, '') }))} /></label>
      <label>Estatura (cm)<input className="d-input" inputMode="numeric" placeholder={last('heightCm') ? String(last('heightCm')) : '170'} value={draft.height} onChange={e => setDraft(x => ({ ...x, height: e.target.value.replace(/\D/g, '') }))} /></label>
      {!growth && <label>Cintura (cm)<input className="d-input" inputMode="numeric" placeholder={last('waistCm') ? String(last('waistCm')) : '80'} value={draft.waist} onChange={e => setDraft(x => ({ ...x, waist: e.target.value.replace(/\D/g, '') }))} /></label>}
    </div>
    <button type="button" className="d-btn green wide" disabled={!draft.weight && !draft.height && !draft.waist && !draft.age} onClick={save}>Guardar</button>
    {chips('Sexo (cambia la fórmula)', n.sex, [['h', 'Hombre'], ['m', 'Mujer']], v => setN({ sex: v }))}
    {growth ? chips('Tu meta', n.goal === 'musculo' || n.goal === 'ambos' ? 'musculo' : 'salud', [['musculo', 'Subir de peso y músculo'], ['salud', 'Crecer sano']], v => setN({ goal: v as NutritionGoal }))
      : <>{chips('Tu meta', n.goal, [['definir', 'Verme más marcado'], ['musculo', 'Más músculo'], ['ambos', 'Las dos'], ['salud', 'Salud y energía']], v => setN({ goal: v as NutritionGoal }))}
        {chips('Años entrenando fuerza', n.trainingYears, [[0, 'Menos de 1'], [1, '1 a 3'], [3, 'Más de 3']], v => setN({ trainingYears: v }))}</>}
    {growth && <details className="d-more"><summary>Cómo decide bambú</summary>
      <p className="d-hint left">Tu cuerpo necesita alimento para crecer, aprender y jugar. Las calorías son tu piso, nunca tu techo. bambú nunca te va a pedir comer menos; si quieres un plan más fino, que lo arme un nutriólogo.</p>
    </details>}
    {!growth && <Method />}
  </div>
}

export function FoodPage({ data, commit, onMessage }: Props) {
  const plan = planFor(data)
  const growth = plan.mode === 'crecimiento'
  const today = dateKey()
  const ahora = slotFor(new Date().getHours())
  const [slot, setSlot] = useState<MealSlot>(ahora)
  const [open, setOpen] = useState<MealSlot | null>(() => { try { if (sessionStorage.getItem(OPEN_MEAL_KEY)) { sessionStorage.removeItem(OPEN_MEAL_KEY); return ahora } } catch { /* sin sesión, abre cerrado */ } return null })
  const [foto, setFoto] = useState<Blob | null>(null)
  const [vista, setVista] = useState<VistaComida>('hoy')
  const archivo = useRef<HTMLInputElement>(null)
  const meals = data.meals.filter(m => m.day === today).sort((a, b) => a.at - b.at)
  const fotos = useFotos(meals)
  const t = dayTotals(data, today)
  const metas = growth ? ((plan as GrowthPlan).floor ? { kcal: (plan as GrowthPlan).floor!.kcal, protein: (plan as GrowthPlan).floor!.protein } : null)
    : ((plan as AdultPlan).kcal && (plan as AdultPlan).protein ? { kcal: (plan as AdultPlan).kcal!, protein: (plan as AdultPlan).protein! } : null)
  const dice = !metas ? (t.meals ? 'Vas bien. Anota cada tiempo y aquí ves tu día.' : 'Anota tu primera comida del día.')
    : growth ? (t.kcal >= metas.kcal ? 'Ya llegaste a tu piso. Lo extra también suma para crecer.' : `Te faltan ${mil(metas.kcal - t.kcal)} kcal para tu piso de hoy.`)
      : metas.kcal - t.kcal >= 0 ? `Te quedan ${mil(metas.kcal - t.kcal)} kcal y ${Math.max(0, metas.protein - Math.round(t.protein))} g de proteína.` : `Te pasaste ${mil(t.kcal - metas.kcal)} kcal. Un día no cambia nada; la semana sí.`
  const remove = async (id: string) => {
    const meal = data.meals.find(m => m.id === id)
    // La foto se aparta antes de borrarla: Deshacer regresa la comida CON su foto.
    const suFoto = await fotoComida(id).catch(() => null)
    commit(d => ({ ...d, meals: d.meals.filter(m => m.id !== id) }))
    void borrarFotoComida(id).catch(() => undefined)
    if (meal) onMessage('Comida borrada.', async () => {
      if (suFoto) await guardarFotoComida(id, suFoto).catch(() => undefined)
      commit(d => d.meals.some(m => m.id === id) ? d : ({ ...d, meals: [...d.meals, meal] }))
    })
  }
  const conFoto = async (f: File | undefined) => {
    if (!f) return
    try { setFoto(await prepararFoto(f)); setOpen(slot) } catch { onMessage('No se pudo leer la foto.') }
  }
  // 5-dic: Comida con el look de Tareas. Cabecera de Bambú, UNA acción verde, pestañas y filas. Lo que antes iba
  // apilado (barras, semana, estadísticas, metas) vive en Semana y Metas.
  const prot = Math.round(t.protein)
  const slotsHoy = new Set(meals.map(m => m.slot)).size
  return <section className="d-page d-comida">
    <Cabecera eyebrow="Comida de hoy" title={`${mil(t.kcal)} kcal`} text={dice}
      datos={[
        { label: 'Proteína', valor: prot, unidad: metas ? `de ${metas.protein} g` : 'gramos', ...(metas ? { pct: prot / metas.protein * 100, bien: prot >= metas.protein } : {}) },
        { label: 'Comidas', valor: slotsHoy, unidad: 'de 4 tiempos', pct: slotsHoy / 4 * 100, bien: slotsHoy >= 4 },
        { label: 'Fruta y verdura', valor: t.produce, unidad: 'de 5 porciones', pct: t.produce / 5 * 100, bien: t.produce >= 5 },
      ]}
      aside={<BroteArt mood={t.meals ? 'feliz' : 'animo'} size={104} />} frases={frasesDe('Comida', data)} />

    <div className="d-comida-acciones focus-cta">
      <button type="button" className="d-btn white d-comida-foto" aria-label="Con foto" onClick={() => archivo.current?.click()}><DuoIcon name="camara" size={26} /></button>
      <button type="button" className="d-btn green wide" onClick={() => { setFoto(null); setOpen(slot) }}>Anotar {SLOT_LABEL[slot].toLowerCase()}</button>
    </div>
    <input ref={archivo} className="visually-hidden" type="file" accept="image/*" capture="environment" aria-label="Tomar foto de tu comida" onChange={e => { void conFoto(e.target.files?.[0]); e.target.value = '' }} />

    <div className="d-seg" role="tablist" aria-label="Vista de comida">{VISTAS_COMIDA.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={vista === k} className={vista === k ? 'on' : ''} onClick={() => setVista(k)}>{l}</button>)}</div>

    {vista === 'hoy' && <>
      {!metas && <p className="d-hint left comida-dice">Con tu peso y estatura te digo cuánto te falta. <button type="button" className="d-link" onClick={() => setVista('metas')}>Calcular mis metas</button></p>}
      <h2 className="comida-sub">Hoy, por tiempo</h2>
      <PorTiempo data={data} today={today} growth={growth} fotos={fotos} onAgregar={s => { setSlot(s); setFoto(null); setOpen(s) }} onBorrar={remove} />
      {growth && <FoodCheckin />}
    </>}

    {vista === 'semana' && <>
      <div className="d-card comida-hoy">
        <Barra label={growth ? 'Energía para crecer' : 'Calorías'} value={t.kcal} meta={metas?.kcal} />
        <Barra label="Proteína" value={prot} meta={metas?.protein} unidad=" g" />
        <p className="d-comida-dice">{dice}</p>
      </div>
      <Semana data={data} plan={plan} />
      <Estadisticas data={data} today={today} metas={metas} growth={growth} />
      <Plegable className="sin-titulo-dentro" titulo="Lo que traía tu comida" resumen="Fibra, azúcar, sodio y más, de lo que registraste hoy"><NutrientesCard data={data} day={today} kcal={t.kcal} /></Plegable>
    </>}

    {vista === 'metas' && <Metas data={data} commit={commit} growth={growth} plan={plan} />}
    {open && <FoodLogger data={data} commit={commit} slot={open} foto={foto} growth={growth && !(plan as GrowthPlan).floor} onClose={() => { setOpen(null); setFoto(null) }} onMessage={onMessage} />}
  </section>
}
