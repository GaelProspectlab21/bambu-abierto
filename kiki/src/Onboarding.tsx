import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { makeId, type HabitDef, type Modules, type Routine, type Settings } from './lib/model'
import { BroteArt } from './Brote'
import { haptic } from './lib/haptic'
import { celebrate } from './ui'
import { burst } from './juice'
import type { Mood } from './lib/brote'
import { crearClave, MIN_CLAVE, type ClaveFin } from './lib/clave'
import { LogoGoogle } from './LogoGoogle'
import { hayGoogle } from './lib/confirmarGoogle'
import { DEPORTES, deportePorId } from './lib/deportes'
import { DEPORTES_INICIO, DIAS, METAS, MIS_EJERCICIOS, diasTexto, habitosDe, modulosDe, pasosDe, semanaMia, type Arma, type Meta, type Paso } from './lib/bienvenida'
import { armadoDe, armarSemana, EQUIPO_CASA, EQUIPO_GYM, equipoTotal, LUGARES, NIVELES, type Lugar, type Minutos, type Nivel } from './lib/armar'
import type { Equipment } from './lib/exercises'
import { WEEK_DAYS } from './lib/rutina'
import { XP } from './lib/xp'
import { Ayuda, AYUDA, NOMBRE_RAIZ, VisualInicio, textoLibres } from './InicioVisual'
import { DuoIcon, type DuoIconName } from './DuoIcons'
import { BotonGoogle } from './BotonGoogle'
import { FotoInicio } from './FotoInicio'
import type { Photo } from './lib/photos'
import { enNoches, horasCreibles, nochesPara, type Horas } from './lib/adaptar'
import { hhmm, minutesOf } from './lib/reminders'

type Linea = [DuoIconName, string]

export type FinanzasInicio = { proteger: 'clave' | 'google' | 'nada'; clave?: ClaveFin }
export type OnboardingResult = {
  name: string; modules: Modules; habits: HabitDef[]; firstVotes: string[]; competir: boolean; age?: number; finanzas?: FinanzasInicio
  sueno?: { meta: string; horas: number; ahora?: Horas }; sinSueno?: boolean; deporteFijo?: { id: string; dias: number[] }; garmin?: boolean; garminModo?: 'solas' | 'no'; actividadPrivada?: boolean
  entreno?: { deadline: string; lock: boolean }; minLibres?: number; sinAmigos?: boolean; foto?: { id: string; day: string }; rutina?: { quien: Arma; week: (Routine | null)[]; equipo?: string[]; armado?: Settings['armado'] }
}
type Props = { initialName: string; onComplete: (result: OnboardingResult) => void; nota?: string; onYaTengoCuenta?: () => void; conCuenta?: boolean; onCuenta?: (result: OnboardingResult, google: boolean) => void }

const LIBRES_INICIO = [15, 30, 60, 90, 120]
const CATALOG: { id: string; label: string; mark: string }[] = [
  { id: 'cama', label: 'Tender la cama', mark: 'T' }, { id: 'oracion', label: 'Oración o meditación', mark: 'O' }, { id: 'comida', label: 'Comer comida real', mark: 'C' },
  { id: 'dormir', label: 'Dormir a mi hora', mark: 'D' }, { id: 'estirar', label: 'Estirar', mark: 'E' },
  { id: 'agua', label: 'Tomar agua', mark: 'A' }, { id: 'pantallas', label: 'Sin pantallas antes de dormir', mark: 'P' },
  { id: 'gratitud', label: 'Escribir tres gratitudes', mark: 'G' }, { id: 'ayudar', label: 'Ayudar a alguien', mark: 'Y' },
  { id: 'aprender', label: 'Aprender algo nuevo', mark: 'N' },
]
const ESTRELLAS = [[12, 18, 0], [26, 9, 1.1], [41, 22, 2.3], [58, 12, .6], [73, 25, 1.7], [86, 10, 2.9], [92, 30, .3], [18, 34, 2.1], [64, 36, 1.4], [35, 40, 3.2]]
const ICONO_LUGAR: Record<Lugar, DuoIconName[]> = { casa: ['casa'], gym: ['pesa'], mixto: ['casa', 'pesa'] }
/** El cielo de la bienvenida: estrellas de noche y, con dia, el amanecer que sale cuando despiertas a Brote. */
export function Cielo({ dia = false }: { dia?: boolean }) {
  return <div className={`ob-sky ${dia ? 'dawn' : ''}`} aria-hidden="true">{ESTRELLAS.map(([x, y, d], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}<b className="ob-sun" /></div>
}

export function festejarInicio(r: OnboardingResult) {
  const quien = r.name.trim() ? `, ${r.name.trim()}` : ''
  window.setTimeout(() => {
    if (r.competir) celebrate({ kind: 'rank', title: `¡A competir${quien}!`, text: 'Agrega a tus amigos en Amigos y reta a quien quieras.', image: 'img/rango-02-brote.webp' })
    else celebrate({ kind: 'rank', title: `Ya echaste raíz${quien}.`, text: 'Tu bambú ya está plantado. Lo que repites echa raíces.', image: 'img/rango-02-brote.webp' })
  }, 600)
}

export function Onboarding({ initialName, onComplete, nota = 'Gratis. Tus respuestas se quedan en este teléfono.', onYaTengoCuenta, conCuenta = false, onCuenta }: Props) {
  const [step, setStep] = useState<Paso>('wake')
  const [mood, setMood] = useState<Mood>('sueno')
  const [name, setName] = useState(initialName)
  const [metas, setMetas] = useState<Meta[]>([])
  const [cambios, setCambios] = useState<Record<string, boolean>>({})
  const [custom, setCustom] = useState('')
  const [anim, setAnim] = useState<'' | 'despierta'>('')
  const [competir, setCompetir] = useState(false)
  const [customId] = useState(() => `h-${makeId().slice(0, 8)}`)
  const [edad, setEdad] = useState('')
  const [deporte, setDeporte] = useState<'si' | 'no' | null>(null)
  const [depId, setDepId] = useState('')
  const [verTodos, setVerTodos] = useState(false)
  const [dias, setDias] = useState<number[]>([])
  const [garmin, setGarmin] = useState<'si' | 'no' | null>(null)
  const [quien, setQuien] = useState<'yo' | 'amigos' | null>(null)
  const [modoG, setModoG] = useState<'preguntar' | 'solas' | null>(null)
  const [redes, setRedes] = useState<'si' | 'no' | null>(null)
  const [libres, setLibres] = useState(60)
  const [trasEntreno, setTrasEntreno] = useState<'si' | 'no' | null>(null)
  const [amigos, setAmigos] = useState<'si' | 'despues' | null>(null)
  const [sinCuentaAun, setSinCuentaAun] = useState(false)
  const [quiereFin, setQuiereFin] = useState<'si' | 'no' | null>(null)
  const [arma, setArma] = useState<Arma | null>(null)
  const [cuando, setCuando] = useState<'ahora' | 'luego' | null>(null)
  const [misDias, setMisDias] = useState<number[]>([])
  const [misEj, setMisEj] = useState<string[]>([])
  const [equipo, setEquipo] = useState<Equipment[]>(['nada'])
  const [lugar, setLugar] = useState<Lugar>('casa')
  const [equipoGym, setEquipoGym] = useState<Equipment[]>(() => EQUIPO_GYM.map(e => e.id))
  const [diasB, setDiasB] = useState(3)
  const [minutos, setMinutos] = useState<Minutos>(30)
  const [nivel, setNivel] = useState<Nivel>('empiezo')
  const [cama, setCama] = useState('23:30')
  const [despiertas, setDespiertas] = useState('07:30')
  const [metaW, setMetaW] = useState('')
  const [horasS, setHorasS] = useState(8)
  const [poco, setPoco] = useState<'si' | 'no' | null>(null)
  const [limite, setLimite] = useState('19:00')
  const [proteger, setProteger] = useState<FinanzasInicio['proteger']>('clave')
  const [claveA, setClaveA] = useState('')
  const [claveB, setClaveB] = useState('')
  const [claveFin, setClaveFin] = useState<ClaveFin | undefined>()
  const [aviso, setAviso] = useState('')
  const [foto, setFoto] = useState<Photo | null>(null)
  const [firme, setFirme] = useState(0)
  const firmeT = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const firmeN = useRef(0)
  const hecho = useRef(false)
  const elegidos = modulosDe(metas)
  const sinDinero = { ...elegidos, money: false }
  const base = quiereFin !== 'no' ? elegidos : Object.values(sinDinero).some(Boolean) || metas.includes('dormir') ? sinDinero : modulosDe([])
  const modules: Modules = competir ? { ...base, training: true } : base
  const flow = pasosDe(metas, competir, arma)
  const index = flow.indexOf(step)
  const go = (next: Paso) => { haptic(10); setStep(next) }
  const forward = () => go(flow[index + 1] ?? 'final')
  const yYa = (f: () => void) => { haptic(8); f(); window.setTimeout(forward, 260) }
  const back = () => go(index > 0 ? flow[index - 1] : 'wake')
  const bajar = () => window.setTimeout(() => { const xs = document.querySelectorAll('.ob-body [data-revela]'); xs[xs.length - 1]?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }) }, 90)
  const sinAmigos = !competir && amigos === 'despues'
  const age = Number(edad)
  const edadOk = /^\d{1,2}$/.test(edad) && age >= 8 && age <= 99
  const dep = deportePorId(depId)
  const fijo = !competir && modules.training && arma === 'bambu' && deporte === 'si' && dep && dias.length ? { id: dep.id, dias: [...dias].sort() } : undefined
  const enCasa: Equipment[] = equipo.includes('nada') ? equipo : ['nada', ...equipo]
  const respB = { equipo: lugar === 'gym' ? equipoGym : enCasa, gym: equipoGym, lugar, dias: diasB, minutos, nivel }
  const semanaB = armarSemana(respB)
  const equipoB = equipoTotal(respB)
  const conPesas = (lugar === 'casa' ? enCasa : lugar === 'gym' ? equipoGym : [...enCasa, ...equipoGym]).some(e => ['mancuernas', 'discos', 'maquinas', 'poleas'].includes(e))
  const conRutina = !competir && metas.includes('fuerte')
  const rutina = conRutina && arma ? { quien: arma, week: arma === 'bambu' ? semanaB : cuando === 'ahora' ? semanaMia(misDias, misEj) : [], ...(arma === 'bambu' ? { equipo: equipoB, armado: armadoDe(respB) } : {}) } : undefined
  const conSueno = !competir && metas.includes('dormir')
  const ahora: Horas = { cama, despertar: despiertas }
  const suenoOk = !!cama && !!despiertas && horasCreibles(ahora)
  const meta = metaW || despiertas
  const faltanN = suenoOk ? nochesPara(ahora, meta, horasS) : 0
  const metaCama = hhmm(minutesOf(meta) - horasS * 60)
  const conFoto = flow.includes('foto') ? foto : null
  const primero = name.trim().split(/\s+/)[0] || ''

  const sugeridos = habitosDe(metas)
  const picked = CATALOG.map(h => h.id).filter(id => cambios[id] ?? sugeridos.includes(id))
  const toggleMeta = (m: Meta) => setMetas(x => x.includes(m) ? x.filter(y => y !== m) : [...x, m])
  const despierto = mood !== 'sueno'
  function despertar(e?: MouseEvent) {
    if (despierto) return
    haptic([20, 30, 60])
    const art = (e?.currentTarget as Element | undefined)?.querySelector?.('.brote-art') ?? document.querySelector('.ob-mascot')
    setAnim('despierta')
    window.setTimeout(() => setMood('feliz'), 380)
    window.setTimeout(() => burst(art, 18), 760)
    window.setTimeout(() => setAnim(''), 1500)
  }
  const habits = (): HabitDef[] => [
    ...CATALOG.filter(h => picked.includes(h.id)).map(h => ({ id: h.id, label: h.label, mark: h.mark })),
    ...(custom.trim() ? [{ id: customId, label: custom.trim().slice(0, 60), mark: custom.trim().charAt(0).toUpperCase() }] : []),
  ]
  async function seguirFinanzas() {
    if (quiereFin === 'si' && proteger === 'clave') {
      if (claveA.length < MIN_CLAVE) { setAviso(`La contraseña necesita al menos ${MIN_CLAVE} caracteres.`); return }
      if (claveA !== claveB) { setAviso('Las dos contraseñas no son iguales.'); return }
      setClaveFin(await crearClave(claveA))
    }
    forward()
  }
  function entrar() {
    if (hecho.current) return
    hecho.current = true
    onComplete(resultado())
  }
  function crearCuenta(google: boolean) {
    if (hecho.current || !onCuenta) return
    hecho.current = true
    haptic(10)
    onCuenta(resultado(), google)
  }
  function resultado(): OnboardingResult {
    return ({ name: name.trim(), modules, habits: competir ? [] : habits(), firstVotes: [], competir, age: modules.food && edadOk ? age : undefined,
      finanzas: modules.money ? { proteger, ...(proteger === 'clave' && claveFin ? { clave: claveFin } : {}) } : undefined,
      deporteFijo: fijo, rutina, ...(conSueno ? { sueno: { meta, horas: horasS, ...(faltanN && poco === 'si' ? { ahora } : {}) } } : competir ? {} : { sinSueno: true }), ...(conFoto ? { foto: { id: conFoto.id, day: conFoto.day } } : {}),
      entreno: !competir && modules.training ? { deadline: limite, lock: redes === 'si' && trasEntreno === 'si' } : undefined,
      ...(!competir && redes === 'si' ? { minLibres: libres } : {}), ...(sinAmigos ? { sinAmigos: true } : {}),
      ...(modules.training ? { garmin: garmin === 'si', actividadPrivada: quien === 'yo' || sinAmigos, ...(garmin === 'si' && modoG === 'solas' ? { garminModo: modoG } : {}) } : {}) })
  }
  function apretar() {
    clearInterval(firmeT.current)
    haptic(10)
    firmeT.current = setInterval(() => {
      const antes = firmeN.current, n = Math.min(100, antes + 4), k = resumen.length
      firmeN.current = n
      setFirme(n)
      if (Math.floor(Math.min(1, n / 92) * k) > Math.floor(Math.min(1, antes / 92) * k)) haptic(12)
      if (n >= 100) { clearInterval(firmeT.current); window.setTimeout(entrar, 1500) }
    }, 90)
  }
  function soltar() {
    clearInterval(firmeT.current)
    if (firmeN.current < 100) { firmeN.current = 0; setFirme(0) }
  }
  useEffect(() => () => clearInterval(firmeT.current), [])

  const lineaFin: Linea | '' = !modules.money ? '' : ['dinero', proteger === 'clave' ? 'Finanzas con contraseña' : proteger === 'google' ? 'Finanzas: confirma con Google al entrar' : 'Finanzas lista']
  const lineaGarmin: Linea | '' = garmin !== 'si' ? '' : ['reloj', modoG === 'solas' ? 'Tu Garmin pasa solo a Bambú' : 'Te pregunto antes de registrar lo de tu Garmin']
  const propias = ([
    !modules.training ? '' : ['pesa', arma === 'bambu' ? `Rutina de Bambú ${lugar === 'casa' ? 'en casa' : lugar === 'gym' ? 'en el gym' : 'mixta'}: ${diasB} días de ${minutos} min` : rutina?.week.some(Boolean) ? `Tu rutina: ${diasTexto(misDias)}, ${misEj.length} ${misEj.length === 1 ? 'ejercicio' : 'ejercicios'}` : 'Tu rutina la armas en Entrenar'],
    fijo && dep ? ['trofeo', `${dep.name} los ${diasTexto(fijo.dias)}`] : '',
    lineaGarmin,
    conFoto ? ['camara', 'Tu primera foto guardada'] : '',
    modules.food && edadOk ? ['plato', `Comida a tu medida para ${age} años`] : '',
    redes !== 'si' ? '' : ['candado', `Redes: ${textoLibres(libres)} libre al día${trasEntreno === 'si' ? `, se cierran a las ${limite} si no entrenas` : ''}`],
    lineaFin,
    conSueno ? ['luna', faltanN && poco === 'si' ? `Sueño: a las ${meta} ${enNoches(faltanN)}` : `Sueño: de ${metaCama} a ${meta}`] : '',
    ['check', `${habits().length} ${habits().length === 1 ? 'hábito' : 'hábitos'} de cada día`],
    competir ? '' : ['amigos', amigos === 'si' ? 'Amigos: los agregas en la pestaña Amigos' : 'Amigos: para después'],
  ] as (Linea | '')[]).filter((x): x is Linea => !!x)
  const resumen: Linea[] = competir ? ([['trofeo', 'Modo competir: sin racha obligatoria'], ['amigos', 'Tu perfil para la liga: créalo en Amigos'], lineaFin, lineaGarmin] as (Linea | '')[]).filter((x): x is Linea => !!x)
    : [...(propias.length < 3 && metas.length ? [['planta', `${metas.length} ${metas.length === 1 ? 'meta' : 'metas'} en marcha`] as Linea] : []), ...propias]


  if (step === 'wake') return <main key="wake" className={`ob ob-wake ${despierto ? 'awake' : 'asleep'}`} onClick={despierto ? undefined : despertar}>
    <Cielo />
    <button type="button" className={`ob-mascot ${anim}`} onClick={despertar} aria-label={despierto ? 'Brote despierto' : 'Despertar a Brote'}><BroteArt mood={mood} size={176} salta={false} /></button>
    {!despierto ? <>
      <h1 className="ob-title">Toca para despertar</h1>
      <span className="ob-tap" aria-hidden="true" />
    </> : mood === 'susto' ? <h1 className="ob-title">¡Ay!</h1> : <div className="ob-hola">
      <h1 className="ob-title">Bienvenido a Bambú</h1>
      <p className="ob-copy ob-que-es">Es para registrar cada aspecto de tu vida.</p>
      <p className="ob-copy">¿Cómo te llamas?</p>
      <input className="text-input ob-input" value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder="Tu nombre" aria-label="Tu nombre" onKeyDown={e => { if (e.key === 'Enter' && name.trim()) forward() }} />
      <button type="button" className="primary-button ob-cta" disabled={!name.trim()} onClick={forward}>Continuar <span>→</span></button>
      <p className="ob-note">{nota}</p>
      {onYaTengoCuenta && <button type="button" className="ob-ya" onClick={onYaTengoCuenta}>Ya tengo cuenta</button>}
    </div>}
    {despierto && mood !== 'susto' && <Ayuda texto={AYUDA.wake} titulo="¿Qué es Bambú?" />}
  </main>

  const puedeSeguir = step === 'metas' ? metas.length > 0 || competir : step === 'edad' ? edadOk : step === 'redes' ? redes === 'no' || (redes === 'si' && !!trasEntreno) : step === 'amigos' ? amigos === 'despues' || (amigos === 'si' && (conCuenta || !onCuenta || sinCuentaAun)) : step === 'rutina' ? arma === 'bambu' || (arma === 'yo' && (cuando === 'luego' || (cuando === 'ahora' && misDias.length > 0 && misEj.length > 0))) : step === 'deporte' ? deporte === 'no' || (deporte === 'si' && !!dep && dias.length > 0) : step === 'reloj' ? garmin === 'no' || (garmin === 'si' && !!modoG && (sinAmigos || !!quien)) : step === 'finanzas' ? !!quiereFin : step === 'sueno' ? suenoOk : step === 'horario' ? !faltanN || !!poco : true
  const listaDeportes = verTodos ? DEPORTES : DEPORTES_INICIO.flatMap(id => DEPORTES.filter(d => d.id === id))
  const visual = <VisualInicio paso={step} libres={libres} habitos={habits().map(h => h.label)} raices={resumen.map(([i]) => ({ i, n: i === 'trofeo' ? competir ? 'Competir' : dep?.name ?? 'Tu deporte' : NOMBRE_RAIZ[i] ?? '' }))} firme={firme} sueno={{ ahora, meta: step === 'horario' ? meta : undefined, horas: horasS, bien: suenoOk }} />
  return <main key="pasos" className="ob ob-fondo con-visual">
    <Cielo dia />
    <header className="ob-top">
      <button type="button" className="ob-back" onClick={back} aria-label="Atrás">←</button>
      <div className="ob-progress" role="progressbar" aria-valuemin={0} aria-valuemax={flow.length} aria-valuenow={index + 1} aria-label={`Paso ${index + 1} de ${flow.length}`}><span style={{ width: `${(index + 1) / flow.length * 100}%` }} /></div>
      {step !== 'final' && <Ayuda key={step} texto={AYUDA[step]} />}
    </header>
    <section className="ob-body" key={step}>
      {step === 'metas' && <>
        <span className="ob-mini"><BroteArt mood="feliz" size={84} /></span>
        <h1 className="ob-q">¿Qué quieres registrar?</h1>
        <p className="ob-copy">Elige todo lo que quieras.</p>
        <div className="ob-options ob-metas">{METAS.map(m => <button key={m.id} type="button" className={`ob-option big ${metas.includes(m.id) ? 'on' : ''}`} aria-pressed={metas.includes(m.id)} onClick={() => { haptic(8); toggleMeta(m.id) }}>
          <strong>{m.label}</strong><small>{m.text}</small></button>)}</div>
        <button type="button" role="switch" aria-checked={competir} className={`ob-switch ${competir ? 'on' : ''}`} onClick={() => { haptic(10); setCompetir(c => !c) }}>
          <span><strong>Solo competir con mis amigos</strong><small>Sin racha ni objetivos diarios.</small></span><i aria-hidden="true" />
        </button>
      </>}
      {step === 'edad' && <>
        <span className="ob-mini"><BroteArt mood="calma" size={84} /></span>
        <h1 className="ob-q">¿Cuántos años tienes{primero ? `, ${primero}` : ''}?</h1>
        <p className="ob-copy">La uso solo para calcular tu comida. No sale de tu cuenta.</p>
        <input className="text-input ob-input ob-hora" inputMode="numeric" pattern="[0-9]*" value={edad} onChange={e => setEdad(e.target.value.replace(/\D/g, '').slice(0, 2))} placeholder="Tu edad" aria-label="Tu edad" autoFocus onKeyDown={e => { if (e.key === 'Enter' && edadOk) forward() }} />
      </>}
      {step === 'amigos' && <>
        <span className="ob-mini"><BroteArt mood="feliz" size={84} /></span>
        <h1 className="ob-q">¿Quieres usar Bambú con amigos?</h1>
        <p className="ob-copy">Ven cómo van, compiten en la liga y se retan.</p>
        <div className="ob-options ob-dos ob-grande">
          <button type="button" className={`ob-option ${amigos === 'si' ? 'on' : ''}`} aria-pressed={amigos === 'si'} onClick={() => { haptic(8); setAmigos('si'); bajar() }}><strong>Sí, agregar amigos</strong></button>
          <button type="button" className={`ob-option ${amigos === 'despues' ? 'on' : ''}`} aria-pressed={amigos === 'despues'} onClick={() => yYa(() => setAmigos('despues'))}><strong>Para después</strong></button>
        </div>
        {amigos === 'si' && <div data-revela className="ob-amigos">
          {conCuenta || !onCuenta ? <p className="ob-amigos-luego"><DuoIcon name="amigos" size={34} /><span>Tu usuario y tu monstruo los eliges después en la pestaña Amigos.</span></p> : <>
            <p className="ob-amigos-luego"><DuoIcon name="amigos" size={34} /><span>Para competir necesitas una cuenta. Créala en un momento.</span></p>
            <BotonGoogle onToca={() => crearCuenta(true)} />
            <button type="button" className="d-btn green wide" onClick={() => crearCuenta(false)}>Con mi correo</button>
            <button type="button" className={`ob-sin-cuenta ${sinCuentaAun ? 'on' : ''}`} aria-pressed={sinCuentaAun} onClick={() => { haptic(6); setSinCuentaAun(true); bajar() }}>Para después, sin cuenta</button>
            {sinCuentaAun && <p className="ob-note">Va. La creas cuando quieras en Ajustes.</p>}
          </>}
        </div>}
        <p className="ob-note">Lo cambias cuando quieras en Ajustes.</p>
      </>}
      {step === 'redes' && <>
        <span className="ob-mini"><BroteArt mood="animo" size={84} /></span>
        <h1 className="ob-q">¿Quieres controlar tu uso de redes?</h1>
        <div className="ob-options ob-dos ob-grande">
          <button type="button" className={`ob-option ${redes === 'si' ? 'on' : ''}`} aria-pressed={redes === 'si'} onClick={() => { haptic(8); setRedes('si'); bajar() }}><strong>Sí</strong></button>
          <button type="button" className={`ob-option ${redes === 'no' ? 'on' : ''}`} aria-pressed={redes === 'no'} onClick={() => yYa(() => setRedes('no'))}><strong>No</strong></button>
        </div>
        {redes === 'si' && <div className="ob-revela" data-revela>
          <h2 className="ob-sub">Tiempo libre cada día</h2>
          <div className="ob-chicos ob-libres" role="group" aria-label="Tiempo libre cada día">{LIBRES_INICIO.map(m => <button key={m} type="button" className={`chip ${libres === m ? 'on' : ''}`} aria-pressed={libres === m} onClick={() => { haptic(6); setLibres(m) }}>{textoLibres(m)}</button>)}</div>
          <p className="ob-copy">Cuando se acaba, ganas más con ejercicio que cuente la cámara.</p>
          <h2 className="ob-sub">¿Y si no has entrenado?</h2>
          <div className="ob-options ob-dos ob-grande">
            <button type="button" className={`ob-option ${trasEntreno === 'si' ? 'on' : ''}`} aria-pressed={trasEntreno === 'si'} onClick={() => { haptic(8); setTrasEntreno('si'); bajar() }}><strong>Se bloquean</strong><small>Hasta que entrenes</small></button>
            <button type="button" className={`ob-option ${trasEntreno === 'no' ? 'on' : ''}`} aria-pressed={trasEntreno === 'no'} onClick={() => { haptic(8); setTrasEntreno('no'); bajar() }}><strong>Solo el tiempo</strong><small>Sin bloqueo extra</small></button>
          </div>
          {trasEntreno === 'si' && <label className="ob-hora-fila" data-revela>Si a esta hora no has entrenado<input className="text-input ob-input ob-hora" type="time" value={limite} onChange={e => e.target.value && setLimite(e.target.value)} /></label>}
          {trasEntreno && <div className="ob-como" data-revela><DuoIcon name="candado" size={30} /><span><b>Cómo se pone</b>En iPhone se prende una vez con la app Atajos. Al entrar te guío paso a paso en Ajustes.</span></div>}
        </div>}
      </>}
      {step === 'rutina' && <>
        <span className="ob-mini"><BroteArt mood="animo" size={84} /></span>
        <h1 className="ob-q">¿Quién arma tu rutina{primero ? `, ${primero}` : ''}?</h1>
        <p className="ob-copy">La cambias cuando quieras en Entrenar.</p>
        <div className="ob-options ob-dos ob-grande">
          <button type="button" className={`ob-option ${arma === 'bambu' ? 'on' : ''}`} aria-pressed={arma === 'bambu'} onClick={() => { haptic(8); setArma('bambu'); window.setTimeout(() => go('armar'), 260) }}><strong>Bambú</strong><small>Te hago 4 preguntas y te la armo</small></button>
          <button type="button" className={`ob-option ${arma === 'yo' ? 'on' : ''}`} aria-pressed={arma === 'yo'} onClick={() => { haptic(8); setArma('yo'); bajar() }}><strong>Yo</strong><small>Eliges tus ejercicios</small></button>
        </div>
        {arma === 'yo' && <div className="ob-revela" data-revela>
          <h2 className="ob-sub">¿Cuándo la armas?</h2>
          <div className="ob-options ob-dos ob-grande">
            <button type="button" className={`ob-option ${cuando === 'ahora' ? 'on' : ''}`} aria-pressed={cuando === 'ahora'} onClick={() => { haptic(8); setCuando('ahora'); bajar() }}><strong>Ahora</strong><small>Toma un minuto</small></button>
            <button type="button" className={`ob-option ${cuando === 'luego' ? 'on' : ''}`} aria-pressed={cuando === 'luego'} onClick={() => yYa(() => setCuando('luego'))}><strong>Luego</strong><small>En Entrenar, cuando quieras</small></button>
          </div>
          {cuando === 'ahora' && <div data-revela>
            <h2 className="ob-sub">¿Qué días?</h2>
            <div className="ob-chicos ob-semana" role="group" aria-label="Días de tu rutina">
              {DIAS.map(([d, l]) => <button key={d} type="button" className={`chip ${misDias.includes(d) ? 'on' : ''}`} aria-pressed={misDias.includes(d)} onClick={() => { haptic(6); setMisDias(x => x.includes(d) ? x.filter(y => y !== d) : [...x, d]) }}>{l}</button>)}
            </div>
            <h2 className="ob-sub">¿Qué ejercicios?</h2>
            <div className="ob-chicos" role="group" aria-label="Tus ejercicios">
              {MIS_EJERCICIOS.map(n => <button key={n} type="button" className={`chip ${misEj.includes(n) ? 'on' : ''}`} aria-pressed={misEj.includes(n)} onClick={() => { haptic(6); setMisEj(x => x.includes(n) ? x.filter(y => y !== n) : [...x, n]) }}>{n}</button>)}
            </div>
            <p className="ob-note">Cada uno va a 3 vueltas. Repeticiones, orden y más ejercicios los cambias en Entrenar.</p>
          </div>}
        </div>}
      </>}
      {step === 'armar' && <>
        <span className="ob-mini"><BroteArt mood="feliz" size={84} /></span>
        <h1 className="ob-q">Bambú te la arma</h1>
        <p className="ob-copy">Contesta y abajo ves cómo queda tu semana.</p>
        <h2 className="ob-sub">¿Dónde entrenas?</h2>
        <div className="ob-options ob-tres ob-lugar" role="group" aria-label="Dónde entrenas">
          {LUGARES.map(l => <button key={l.id} type="button" className={`ob-option ${lugar === l.id ? 'on' : ''}`} aria-pressed={lugar === l.id} onClick={() => { haptic(8); setLugar(l.id) }}><span className="ob-lugar-ic">{ICONO_LUGAR[l.id].map(i => <DuoIcon key={i} name={i} size={30} />)}</span><strong>{l.label}</strong></button>)}
        </div>
        {lugar !== 'gym' && <>
          <h2 className="ob-sub">¿Qué tienes en casa?</h2>
          <div className="ob-chicos" role="group" aria-label="Equipo en casa">
            {EQUIPO_CASA.map(e => <button key={e.id} type="button" className={`chip ${equipo.includes(e.id) ? 'on' : ''}`} aria-pressed={equipo.includes(e.id)} onClick={() => { haptic(6); setEquipo(x => x.includes(e.id) ? x.filter(y => y !== e.id) : [...x, e.id]) }}>{e.label}</button>)}
          </div>
        </>}
        {lugar !== 'casa' && <>
          <h2 className="ob-sub">¿Qué hay en tu gym?</h2>
          <div className="ob-chicos" role="group" aria-label="Equipo del gym">
            {EQUIPO_GYM.map(e => <button key={e.id} type="button" className={`chip ${equipoGym.includes(e.id) ? 'on' : ''}`} aria-pressed={equipoGym.includes(e.id)} onClick={() => { haptic(6); setEquipoGym(x => x.includes(e.id) ? x.filter(y => y !== e.id) : [...x, e.id]) }}>{e.label}</button>)}
          </div>
        </>}
        {lugar === 'mixto' && <p className="ob-note">Bambú alterna: un día en el gym y otro en casa.</p>}
        <h2 className="ob-sub">¿Cuántos días a la semana?</h2>
        <div className="ob-chicos" role="group" aria-label="Días a la semana">
          {[2, 3, 4, 5, 6].map(n => <button key={n} type="button" className={`chip ${diasB === n ? 'on' : ''}`} aria-pressed={diasB === n} onClick={() => { haptic(6); setDiasB(n) }}>{n} días</button>)}
        </div>
        <h2 className="ob-sub">¿Cuánto tiempo cada vez?</h2>
        <div className="ob-chicos" role="group" aria-label="Tiempo">
          {([15, 30, 45] as Minutos[]).map(n => <button key={n} type="button" className={`chip ${minutos === n ? 'on' : ''}`} aria-pressed={minutos === n} onClick={() => { haptic(6); setMinutos(n) }}>{n} min</button>)}
        </div>
        <h2 className="ob-sub">¿Cómo vas?</h2>
        <div className="ob-chicos" role="group" aria-label="Nivel">
          {NIVELES.map(n => <button key={n.id} type="button" className={`chip ${nivel === n.id ? 'on' : ''}`} aria-pressed={nivel === n.id} onClick={() => { haptic(6); setNivel(n.id) }}>{n.label}</button>)}
        </div>
        <h2 className="ob-sub">Así queda tu semana</h2>
        <ul className="ob-semana-lista">{semanaB.map((rt, i) => rt && <li key={i}><b>{WEEK_DAYS[i]}</b><span>{rt.title}</span><small>{rt.items.filter(x => !x.when).slice(0, 3).map(x => x.name).join(', ')}{rt.items.filter(x => !x.when).length > 3 ? ` y ${rt.items.filter(x => !x.when).length - 3} más` : ''}. {rt.rounds} vueltas en circuito.</small></li>)}</ul>
        {conPesas && <p className="ob-note">Con pesas: usa un peso que te deje 2 o 3 repeticiones de sobra.</p>}
      </>}
      {step === 'reloj' && <>
        <span className="ob-mini"><BroteArt mood="animo" size={84} /></span>
        <h1 className="ob-q">¿Quieres usar tu Garmin para registrar actividades?</h1>
        <ul className="ob-puntos">
          <li><DuoIcon name="reloj" size={30} />Bajas la app Bambú en tu reloj</li>
          <li><DuoIcon name="pesa" size={30} />Haces tu rutina y marcas hábitos o gastos desde la muñeca</li>
          <li><DuoIcon name="tenis" size={30} />Corres o andas en bici y llega solo con tiempo, distancia y ritmo</li>
        </ul>
        <div className="ob-options ob-dos ob-grande">
          <button type="button" className={`ob-option ${garmin === 'si' ? 'on' : ''}`} aria-pressed={garmin === 'si'} onClick={() => { haptic(8); setGarmin('si'); bajar() }}><strong>Sí</strong></button>
          <button type="button" className={`ob-option ${garmin === 'no' ? 'on' : ''}`} aria-pressed={garmin === 'no'} onClick={() => yYa(() => setGarmin('no'))}><strong>No</strong></button>
        </div>
        {garmin === 'si' && <div className="ob-revela" data-revela>
          <h2 className="ob-sub">Al terminar una actividad</h2>
          <div className="ob-options ob-dos ob-grande">
            {([['preguntar', 'Pregúntame'], ['solas', 'Guárdala sola']] as const).map(([v, l]) => <button key={v} type="button" className={`ob-option ${modoG === v ? 'on' : ''}`} aria-pressed={modoG === v} onClick={() => { haptic(8); setModoG(v); bajar() }}><strong>{l}</strong></button>)}
          </div>
          {modoG && !sinAmigos && <div data-revela>
            <h2 className="ob-sub">¿Quién la ve?</h2>
            <div className="ob-options ob-dos ob-grande">
              <button type="button" className={`ob-option ${quien === 'yo' ? 'on' : ''}`} aria-pressed={quien === 'yo'} onClick={() => { haptic(8); setQuien('yo') }}><strong>Solo yo</strong></button>
              <button type="button" className={`ob-option ${quien === 'amigos' ? 'on' : ''}`} aria-pressed={quien === 'amigos'} onClick={() => { haptic(8); setQuien('amigos') }}><strong>Mis amigos</strong></button>
            </div>
          </div>}
        </div>}
      </>}
      {step === 'foto' && <>
        <span className="ob-mini"><BroteArt mood="feliz" size={84} /></span>
        <FotoInicio foto={foto} onFoto={setFoto} onNo={() => yYa(() => undefined)} />
      </>}
      {step === 'deporte' && <>
        <span className="ob-mini"><BroteArt mood="animo" size={84} /></span>
        <h1 className="ob-q">¿Haces otro deporte{primero ? `, ${primero}` : ''}?</h1>
        <p className="ob-copy">Ese día te pregunto si jugaste y acomodo tu rutina.</p>
        <div className="ob-options ob-dos ob-grande">
          <button type="button" className={`ob-option ${deporte === 'si' ? 'on' : ''}`} aria-pressed={deporte === 'si'} onClick={() => { haptic(8); setDeporte('si'); bajar() }}><strong>Sí</strong></button>
          <button type="button" className={`ob-option ${deporte === 'no' ? 'on' : ''}`} aria-pressed={deporte === 'no'} onClick={() => yYa(() => setDeporte('no'))}><strong>No</strong></button>
        </div>
        {deporte === 'si' && <div className="ob-revela" data-revela>
          <h2 className="ob-sub">¿Cuál?</h2>
          <div className="ob-chicos" role="group" aria-label="Deporte">
            {listaDeportes.map(d => <button key={d.id} type="button" className={`chip ${depId === d.id ? 'on' : ''}`} aria-pressed={depId === d.id} onClick={() => { haptic(6); setDepId(d.id) }}>{d.name}</button>)}
            {!verTodos && <button type="button" className="chip" onClick={() => { haptic(6); setVerTodos(true) }}>Otro</button>}
          </div>
          <h2 className="ob-sub">¿Qué días?</h2>
          <div className="ob-chicos ob-semana" role="group" aria-label="Días de deporte">
            {DIAS.map(([d, l]) => <button key={d} type="button" className={`chip ${dias.includes(d) ? 'on' : ''}`} aria-pressed={dias.includes(d)} onClick={() => { haptic(6); setDias(x => x.includes(d) ? x.filter(y => y !== d) : [...x, d]) }}>{l}</button>)}
          </div>
        </div>}
      </>}
      {step === 'finanzas' && <>
        <span className="ob-mini"><BroteArt mood="calma" size={84} /></span>
        <h1 className="ob-q">¿Quieres llevar tus finanzas aquí?</h1>
        <p className="ob-copy">Solo tú las ves. No se conecta a tu banco.</p>
        <div className="ob-options ob-dos ob-grande">
          <button type="button" className={`ob-option ${quiereFin === 'si' ? 'on' : ''}`} aria-pressed={quiereFin === 'si'} onClick={() => { haptic(8); setQuiereFin('si'); bajar() }}><strong>Sí, acepto</strong><small>Que se guarden mis datos financieros</small></button>
          <button type="button" className={`ob-option ${quiereFin === 'no' ? 'on' : ''}`} aria-pressed={quiereFin === 'no'} onClick={() => yYa(() => setQuiereFin('no'))}><strong>Ahora no</strong></button>
        </div>
        {quiereFin === 'si' && (() => {
          const formas = ([['clave', 'Con contraseña', 'Una solo para Finanzas'], ['google', 'Con Google', 'Confirmas con tu cuenta'], ['nada', 'Sin contraseña', 'Entras directo']] as [FinanzasInicio['proteger'], string, string][]).filter(([v]) => v !== 'google' || hayGoogle())
          return <div className="ob-revela" data-revela>
            <h2 className="ob-sub">¿Cómo quieres acceder?</h2>
            <div className={`ob-options ${formas.length === 2 ? 'ob-dos' : 'ob-tres'}`}>{formas.map(([v, l, t]) => <button key={v} type="button" className={`ob-option ${proteger === v ? 'on' : ''}`} aria-pressed={proteger === v} onClick={() => { haptic(6); setProteger(v); setAviso('') }}>{v === 'google' && <LogoGoogle size={22} />}<strong>{l}</strong><small>{t}</small></button>)}</div>
            {proteger === 'clave' && <div className="ob-claves">
              <input className="text-input" type="password" autoComplete="new-password" value={claveA} onChange={e => { setClaveA(e.target.value); setAviso('') }} placeholder={`Contraseña (mínimo ${MIN_CLAVE})`} />
              <input className="text-input" type="password" autoComplete="new-password" value={claveB} onChange={e => { setClaveB(e.target.value); setAviso('') }} placeholder="Repítela" />
            </div>}
            {proteger === 'google' && <p className="ob-copy">La primera vez que entres a Finanzas te pedimos confirmar con Google.</p>}
          </div>
        })()}
        {aviso && <p className="ob-aviso" role="alert">{aviso}</p>}
      </>}
      {step === 'sueno' && <>
        <span className="ob-mini"><BroteArt mood="sueno" size={84} /></span>
        <h1 className="ob-q">¿A qué hora duermes ahora?</h1>
        <p className="ob-copy">Más o menos está bien.</p>
        <label className="ob-hora-fila">Me duermo<input className="text-input ob-input ob-hora" type="time" value={cama} onChange={e => setCama(e.target.value)} /></label>
        <label className="ob-hora-fila">Despierto<input className="text-input ob-input ob-hora" type="time" value={despiertas} onChange={e => { setDespiertas(e.target.value); setPoco(null) }} /></label>
        {!suenoOk && <p className="ob-aviso" role="alert">Revisa las horas: no cuadran con una noche.</p>}
      </>}
      {step === 'horario' && <>
        <span className="ob-mini"><BroteArt mood="feliz" size={84} /></span>
        <h1 className="ob-q">¿A qué hora quieres despertar?</h1>
        <label className="ob-hora-fila"><input className="text-input ob-input ob-hora" type="time" aria-label="Hora para despertar" value={meta} onChange={e => { if (e.target.value) setMetaW(e.target.value) }} /></label>
        <h2 className="ob-sub">¿Cuántas horas quieres dormir?</h2>
        <div className="ob-chicos" role="group" aria-label="Horas de sueño">{[7, 7.5, 8, 8.5, 9, 9.5, 10].map(h => <button key={h} type="button" className={`chip ${horasS === h ? 'on' : ''}`} aria-pressed={horasS === h} onClick={() => { haptic(6); setHorasS(h) }}>{h} h</button>)}</div>
        <p className="ob-copy">Te toca dormir a las <b>{metaCama}</b>.</p>
        {faltanN > 0 && <div className="ob-revela" data-revela>
          <h2 className="ob-sub">¿Te ayudo a llegar poco a poco?</h2>
          <div className="ob-options ob-dos ob-grande">
            <button type="button" className={`ob-option ${poco === 'si' ? 'on' : ''}`} aria-pressed={poco === 'si'} onClick={() => { haptic(8); setPoco('si') }}><strong>Sí</strong><small>Media hora por noche, llegas {enNoches(faltanN)}</small></button>
            <button type="button" className={`ob-option ${poco === 'no' ? 'on' : ''}`} aria-pressed={poco === 'no'} onClick={() => { haptic(8); setPoco('no') }}><strong>No</strong><small>Empiezo con esa hora</small></button>
          </div>
        </div>}
      </>}
      {step === 'habitos' && <>
        <span className="ob-mini"><BroteArt mood="feliz" size={84} /></span>
        <h1 className="ob-q">Tus hábitos de cada día</h1>
        <p className="ob-copy">Cosas pequeñas que quieres hacer diario. En Hoy las palomeas con un toque y cada una te da {XP.habit} XP.</p>
        {([['Por lo que elegiste', CATALOG.filter(h => sugeridos.includes(h.id))], ['Más ideas', CATALOG.filter(h => !sugeridos.includes(h.id))]] as const).map(([t, xs]) => xs.length > 0 && <div key={t}>
          <h2 className="ob-sub">{t}</h2>
          <div className="ob-chicos ob-habitos" role="group" aria-label={t}>
            {xs.map(h => <button key={h.id} type="button" className={`chip ${picked.includes(h.id) ? 'on' : ''}`} aria-pressed={picked.includes(h.id)} onClick={() => { haptic(6); setCambios(c => ({ ...c, [h.id]: !picked.includes(h.id) })) }}>{h.label}</button>)}
          </div>
        </div>)}
        <input className="text-input ob-propio" value={custom} onChange={e => setCustom(e.target.value)} maxLength={60} placeholder="¿Alguno propio? Ej. Tocar guitarra" />
      </>}
      {step === 'final' && <>
        <span className="ob-mini"><BroteArt mood="orgulloso" size={96} /></span>
        <h1 className="ob-q">Así queda tu bambú{primero ? `, ${primero}` : ''}</h1>
        <ul className="ob-checklist ob-resumen">{resumen.map(([, c]) => <li key={c} className="done"><i aria-hidden="true">✓</i>{c}</li>)}</ul>
      </>}
    </section>
    {visual}
    <footer className={`ob-foot ${step === 'final' ? 'ob-foot-final' : ''}`}>
      {step === 'final'
        ? <button type="button" className={`ob-firma ${firme >= 100 ? 'listo' : ''}`} style={{ ['--firme' as string]: `${firme}%` }}
          onPointerDown={apretar} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar} onContextMenu={e => e.preventDefault()} onClick={e => { if (e.detail === 0) entrar() }}>
          <span>{firme >= 100 ? '¡Plantada!' : firme > 0 ? 'Sigue presionando' : 'Mantén presionado para plantar tu semilla'}</span>
        </button>
        : null}
      {step === 'final' && <Ayuda texto={AYUDA.final} titulo="¿Por qué una semilla?" />}
      {step !== 'final' && <button type="button" className="primary-button wide" disabled={!puedeSeguir} onClick={() => { if (step === 'finanzas') { void seguirFinanzas(); return } forward() }}>Continuar <span>→</span></button>}
    </footer>
  </main>
}
