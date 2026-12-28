import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { caminoDe, nochesPara, type Horas } from './lib/adaptar'
import { hhmm, minutesOf } from './lib/reminders'
import { accionesDe, HorarioCara } from './SuenoHorario'
import { DuoIcon, type DuoIconName } from './DuoIcons'
import type { Paso } from './lib/bienvenida'
import { EMERGENCIA_MIN } from './lib/minutos'
import { XP } from './lib/xp'
import { Silueta } from './Silueta'

export const textoLibres = (m: number) => m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`

export const AYUDA: Partial<Record<Paso, string>> = {
  wake: 'Bambú junta en un solo lugar tu ejercicio, tu comida, tu dinero, tu lectura y más. Tú eliges qué registrar y Brote te acompaña cada día.',
  metas: 'Cada cosa que eliges prende su sección y trae sus preguntas. Lo que no elijas no aparece y lo puedes prender después en Ajustes. Solo competir quita la racha y los objetivos del día: solo juegas en la liga con tus amigos.',
  rutina: 'Si eliges Bambú, te hago 4 preguntas: qué tienes para entrenar, cuántos días, cuánto tiempo y cómo vas. Con eso te armo la semana. Si la armas tú, eliges tus días y tus ejercicios. En los dos casos la cambias cuando quieras en Entrenar.',
  armar: 'Tu rutina sale de tu equipo, tus días, tu tiempo y tu nivel. Si un ejercicio te queda muy difícil o muy fácil, en Entrenar lo cambias por otro del mismo movimiento con un toque.',
  deporte: 'Si haces otro deporte, ese día te pregunto si jugaste y ajusto tu rutina para que no se te junte el cansancio.',
  reloj: 'Primero bajas la app Bambú en tu reloj Garmin. Por ahora está en pruebas y todavía no sale en la tienda de Garmin. Desde el reloj ves tu rutina y marcas cada serie, palomeas hábitos y anotas gastos. Al terminar de correr, caminar o andar en bici, la actividad llega a Bambú con tiempo, distancia y ritmo, y te digo si ese día te conviene una rutina corta, media o normal. Pregúntame te deja confirmar cada una; Guárdala sola la anota sin preguntar.',
  foto: 'Una foto al mes, con la misma luz y la misma ropa, enseña cambios que no ves día a día. Nadie más la ve y la borras cuando quieras. Vive en este aparato: si borras Bambú o los datos del navegador, se borra también. En Progreso puedes guardar una copia.',
  edad: 'Con tu edad calculo cuántas calorías y cuánta proteína te tocan al día. No se comparte con nadie.',
  redes: `Funciona en iPhone con la app Atajos. Cuando abres Instagram, TikTok o la que elijas, tu iPhone le pregunta a Bambú si te queda tiempo. Si no, se cierra y te manda a Bambú a ganar minutos con ejercicio que cuente la cámara. Tienes ${EMERGENCIA_MIN} min para algo importante, como contestar un mensaje. Se arma una sola vez desde Ajustes y necesita tu cuenta.`,
  finanzas: 'Anotas gastos e ingresos en segundos, ves tu mes, pones un tope y una meta de ahorro. Bambú no se conecta a tu banco ni pide tarjetas. La contraseña es solo para abrir Finanzas.',
  sueno: 'Con tu hora de ahora sé desde dónde empezar. No tiene que ser exacta y nadie más la ve.',
  horario: 'Si tu meta queda lejos, te adelanto media hora por noche. Cada día ves tu hora de dormir, tu hora de despertar y tres cosas que ayudan. Si una noche no te sale, repites la misma hora. Con un Garmin conectado tus noches llegan solas; si no, pones la hora en Sueño.',
  habitos: `Un hábito es algo pequeño que haces todos los días, como tender la cama o tomar agua. Salen en Hoy, dentro de Tu lista. Los palomeas con un toque y cada uno te da ${XP.habit} XP. Al día siguiente se vuelven a poner: así se hacen costumbre. Algunos se marcan solos cuando haces la actividad. Los cambias cuando quieras.`,
  amigos: 'Tus amigos ven tu apodo, tu nivel, tu racha, tus XP de la semana y tus récords de ejercicio. Nunca ven tus finanzas ni tu comida. Si eliges Para después, la pestaña Amigos no aparece hasta que la prendas en Ajustes.',
  final: 'Plantas una semilla de bambú. El bambú pasa mucho tiempo haciendo raíces bajo tierra y por fuera casi no se nota. Cuando por fin sale, crece rápido y firme. Contigo pasa igual: lo que repites cada día hace raíces antes de que se vea el cambio.',
}

export function Ayuda({ texto, titulo = 'Más detalles' }: { texto?: string; titulo?: string }) {
  const [ver, setVer] = useState(false)
  if (!texto) return null
  return <div className="ob-ayuda">
    <button type="button" className="ob-ayuda-q" aria-expanded={ver} aria-label={titulo} onClick={e => { e.stopPropagation(); setVer(v => !v) }}>?</button>
    {ver && <div className="ob-ayuda-letrero" role="note" onClick={e => { e.stopPropagation(); setVer(false) }}><b>{titulo}</b><p>{texto}</p><span>Toca para cerrar</span></div>}
  </div>
}

const ESCENA: Partial<Record<Paso, string>> = { metas: 'como', rutina: 'entrena', armar: 'entrena', deporte: 'entrena', reloj: 'garmin', edad: 'comida', redes: 'redes', finanzas: 'finanzas', amigos: 'amigos' }
const COMPU = '(min-width: 1000px)'
const vars = (o: Record<string, number | string>) => Object.fromEntries(Object.entries(o).map(([k, x]) => [`--${k}`, x])) as CSSProperties

function useCompu() {
  const [si, setSi] = useState(() => typeof matchMedia === 'function' && matchMedia(COMPU).matches)
  useEffect(() => {
    const m = matchMedia(COMPU), f = () => setSi(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return si
}

type Datos = { paso: Paso; libres: number; habitos: string[]; raices: Raiz[]; firme: number; sueno: { ahora: Horas; meta?: string; horas: number; bien: boolean } }
type Dice = { dice: string; paso: number; pasos: number }
type Motor = { elige: (h: string) => void; quita: () => void }

function Escena({ hash, onDice }: { hash: string; onDice: (d: Dice) => void }) {
  const caja = useRef<HTMLDivElement>(null), motor = useRef<Motor | null>(null), ultimo = useRef(hash), dice = useRef(onDice)
  ultimo.current = hash
  dice.current = onDice
  useEffect(() => {
    let fuera = false
    import(/* @vite-ignore */ `${import.meta.env.BASE_URL}escenas/escenas.js`).then((m: { montar: (h: HTMLElement, a: (d: Dice) => void) => Motor }) => {
      if (fuera || !caja.current) return
      motor.current = m.montar(caja.current, d => dice.current(d))
      motor.current.elige(ultimo.current)
    }).catch(() => undefined)
    return () => { fuera = true; motor.current?.quita(); motor.current = null }
  }, [])
  useEffect(() => { motor.current?.elige(hash) }, [hash])
  return <div className="ob-escena-caja" ref={caja} />
}

export function VisualInicio(d: Datos) {
  const compu = useCompu()
  const [dice, setDice] = useState<{ t: string; i: number; n: number } | null>(null)
  if (!compu) return null
  const e = ESCENA[d.paso]
  const hash = e === 'redes' ? `redes-${d.libres}` : e ?? 'pausa'
  return <>
    <figure className={`ob-visual ob-escena ${e ? '' : 'fuera'}`} aria-hidden="true">
      <Escena hash={hash} onDice={x => setDice({ t: x.dice, i: x.paso, n: x.pasos })} />
      <figcaption key={dice?.t}>{dice?.t ?? ''}</figcaption>
      <ol className="ob-escena-pasos">{dice && Array.from({ length: dice.n }, (_, i) => <li key={i} className={i === dice.i ? 'on' : i < dice.i ? 'ya' : ''} />)}</ol>
    </figure>
    {d.paso === 'foto' && <FotosMes />}
    {(d.paso === 'sueno' || d.paso === 'horario') && <HorarioPasa {...d.sueno} />}
    {d.paso === 'habitos' && <HabitosHoy habitos={d.habitos} />}
    {d.paso === 'final' && <Plantar raices={d.raices} firme={d.firme} />}
  </>
}

function HorarioPasa({ ahora, meta, horas, bien }: Datos['sueno']) {
  const h = bien ? ahora : { cama: '23:30', despertar: '07:30' }, propia = !!meta && nochesPara(h, meta, horas) > 0, fin = propia ? meta! : hhmm(minutesOf(h.despertar) - 90)
  const camino = caminoDe(h, fin, horas), [t, setT] = useState(0), k = t % (camino.length + 2), i = Math.min(k, camino.length - 1), p = camino[i], ya = k >= camino.length
  useEffect(() => { const id = window.setInterval(() => setT(x => x + 1), 1500); return () => window.clearInterval(id) }, [])
  return <figure className="ob-visual pl-figura hn-figura" aria-hidden="true">
    <div className="hb-tel d-hn"><header className="hb-top"><b>{ya ? 'Ya llegaste' : `Día ${i + 1} de ${camino.length}`}</b></header>
      <HorarioCara cama={p.cama} despertar={p.despertar} dia={ya ? camino.length + 1 : i + 1} total={camino.length} inicio={h.despertar} meta={fin} />
      <ul className="d-hn-haz">{accionesDe(p).map(([n, a]) => <li key={n}><DuoIcon name={n} size={30} /><span><b>{a}</b></span></li>)}</ul></div>
    <figcaption>{ya ? 'Y ahí te quedas' : 'Cada noche, media hora más temprano'}</figcaption>
  </figure>
}

function FotosMes() {
  return <figure className="ob-visual fm-figura" aria-hidden="true">
    <div className="fm-fila">{['Hoy', 'En 1 mes', 'En 2 meses'].map((t, i) => <span key={t} style={vars({ i })}><i><Silueta pose="frente" />{i === 0 && <b><DuoIcon name="camara" size={30} /></b>}</i><strong>{t}</strong></span>)}</div>
    <figcaption>Una foto al mes y ves tu cambio</figcaption>
  </figure>
}

const LOMAS = ['M0 210C160 120 330 110 520 180S880 270 1060 170 1430 90 1600 160V420H0Z', 'M0 240C210 170 360 260 590 250S960 130 1180 190 1480 280 1600 230V420H0Z', 'M0 300C240 250 470 190 800 190S1370 250 1600 300V420H0Z']
const ESTRELLAS = [[60, 70], [140, 140], [210, 50], [300, 110], [380, 40], [450, 150], [530, 80], [100, 230], [250, 200], [490, 230], [560, 170], [30, 160], [340, 250], [170, 300]]

const DICE_H = ['Tus hábitos salen en Hoy, en Tu lista', 'Los palomeas con un toque', `Cada uno te da ${XP.habit} XP`, 'Mañana se vuelven a poner: así se hacen costumbre']

function HabitosHoy({ habitos }: { habitos: string[] }) {
  const xs = (habitos.length ? habitos : ['Tender la cama', 'Tomar agua', 'Estirar']).slice(0, 5), n = xs.length
  const [t, setT] = useState(0)
  useEffect(() => { const id = window.setInterval(() => setT(x => x + 1), 760); return () => window.clearInterval(id) }, [])
  const total = 3 + n * 2 + 6, k = t % total, j = Math.floor((k - 3) / 2), toca = k >= 3 && k < 3 + n * 2 && (k - 3) % 2 === 0 ? j : -1
  const hechos = k < 3 ? 0 : k < 3 + n * 2 ? j + ((k - 3) % 2) : n, completa = hechos === n
  const paso = k < 3 ? 0 : k < 5 ? 1 : k < 3 + n * 2 ? 2 : 3
  return <figure className="ob-visual pl-figura hb-figura" aria-hidden="true">
    <div className="hb-tel">
      <header className="hb-top"><b>Hoy</b><span className="hb-xp" key={hechos}><DuoIcon name="rayo" size={22} />{hechos * XP.habit} XP</span></header>
      <div className={`hb-nodo ${completa ? 'on' : ''}`}><DuoIcon name={completa ? 'check' : 'lista'} size={30} /><span><b>Tu lista</b><small>{hechos} de {n}</small></span></div>
      <div className="hb-hoja">
        <p className="hb-titulo">Tu lista de hoy</p>
        <div className="d-goal-top"><b>{hechos} de {n} hechas</b></div>
        <div className="d-bar green"><span style={{ width: `${hechos / n * 100}%` }} /></div>
        <ul className="d-tasks">{xs.map((h, i) => <li key={h} className={`${i < hechos ? 'done' : ''} ${i === toca ? 'hb-toca' : ''}`}>
          <span className="d-task"><span className={`d-box ${i < hechos ? 'on' : ''}`}>{i < hechos && <DuoIcon name="check" size={22} />}</span><span className="d-task-text"><b>{h}</b><small>Diario</small></span></span>
          {i === hechos - 1 && !completa && k < 3 + n * 2 && <em className="hb-mas">+{XP.habit} XP</em>}
        </li>)}</ul>
      </div>
      {completa && <div className="hb-completa"><DuoIcon name="fuego" size={34} /><span><b>¡Lista completa!</b><small>Mañana se vuelve a llenar</small></span></div>}
    </div>
    <figcaption key={paso}>{DICE_H[paso]}</figcaption>
    <ol className="ob-escena-pasos">{DICE_H.map((_, i) => <li key={i} className={i === paso ? 'on' : i < paso ? 'ya' : ''} />)}</ol>
  </figure>
}

const suave = (t: number) => t * t * (3 - 2 * t)
const lim = (x: number) => Math.min(1, Math.max(0, x))

export type Raiz = { i: DuoIconName; n: string }
export const NOMBRE_RAIZ: Partial<Record<DuoIconName, string>> = { pesa: 'Ejercicio', trofeo: 'Tu deporte', reloj: 'Garmin', camara: 'Tu foto', plato: 'Comida', candado: 'Redes', dinero: 'Dinero', check: 'Hábitos', amigos: 'Amigos', planta: 'Tus metas' }

function Plantar({ raices, firme }: { raices: Raiz[]; firme: number }) {
  const n = raices.length
  const puntas = useMemo(() => raices.map((_, k) => {
    const t = n === 1 ? .5 : .08 + .84 * k / (n - 1), f = n > 5 && k % 2 ? .62 : 1, x = 300 - 232 * f * Math.cos(Math.PI * t), y = 566 + 262 * f * Math.sin(Math.PI * t)
    const my = 560 + (y - 560) * .45, lado = x < 300 ? -1 : 1
    return { x, y, d: `M300 562C${300 + lado * 8} ${my} ${x - lado * 40} ${560 + (y - 560) * .62} ${x} ${y}`, r: `M${300 + (x - 300) * .42} ${my + 18}q${lado * 34} 10 ${lado * 46} 52`, r2: `M${300 + (x - 300) * .72} ${560 + (y - 560) * .74}q${-lado * 30} 14 ${-lado * 34} 50` }
  }), [raices, n])
  const chispas = useMemo(() => Array.from({ length: 20 }, (_, k) => { const a = -Math.PI * (.06 + .88 * ((k * 37) % 20) / 19), f = 150 + (k * 53) % 170; return { x: `${(Math.cos(a) * f).toFixed(0)}px`, y: `${(Math.sin(a) * f).toFixed(0)}px`, s: (.6 + ((k * 29) % 10) / 12).toFixed(2), k } }), [])
  const g = suave(lim(firme / 100)), listo = firme >= 100, crece = firme > 0
  const ps = raices.map((_, k) => lim(lim(firme / 92) * n - k)), fuera = ps.filter(p => p >= 1).length
  return <figure className={`ob-visual pl-figura ${crece ? 'crece' : ''} ${listo ? 'listo' : ''}`} aria-hidden="true" style={vars({ g: g.toFixed(3) })}>
    <div className="pl-escena">
      <svg viewBox="0 0 600 900">
        <defs>
          <linearGradient id="pl-noche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050a20" /><stop offset="1" stopColor="#1a2858" /></linearGradient>
          <linearGradient id="pl-dia" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d86e6" /><stop offset=".7" stopColor="#ffb878" /><stop offset="1" stopColor="#ffe09a" /></linearGradient>
          <linearGradient id="pl-tierra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a2f1c" /><stop offset="1" stopColor="#1c110a" /></linearGradient>
          <radialGradient id="pl-brillo"><stop offset="0" stopColor="#fff6c2" /><stop offset=".4" stopColor="#ffc800" /><stop offset="1" stopColor="#ffc800" stopOpacity="0" /></radialGradient>
          <radialGradient id="pl-luz"><stop offset="0" stopColor="#7dffa8" stopOpacity=".9" /><stop offset="1" stopColor="#7dffa8" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="600" height="524" fill="url(#pl-noche)" />
        <rect className="pl-cielo-dia" width="600" height="524" fill="url(#pl-dia)" />
        <g className="pl-estrellas">{ESTRELLAS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k % 3 ? 2 : 3} style={vars({ i: k })} />)}</g>
        <g className="pl-sol"><circle cx="470" cy="330" r="170" fill="url(#pl-brillo)" /><circle cx="470" cy="330" r="60" fill="#ffc800" /></g>
        <g transform="translate(-120 360) scale(.525)">{LOMAS.slice(0, 2).map((dd, k) => <path key={k} d={dd} className={`am-loma am-loma-${k}`} />)}</g>
        <rect y="516" width="600" height="384" fill="url(#pl-tierra)" />
        <path className="pl-estrato" d="M0 640q150-18 300 0t300 0M0 760q150 16 300 0t300 0" />
        <g className="pl-piedras">{[[90, 600, 14, 8], [470, 620, 18, 10], [200, 820, 16, 9], [520, 790, 12, 7], [380, 870, 20, 10]].map(([x, y, rx, ry], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={ry} />)}</g>
        <path className="pl-pasto" d="M0 524h600v-10c-20 0-24-14-32-14s-10 12-26 12-18-16-30-16-14 14-28 14-16-12-26-12-14 14-30 14-18-18-28-18-12 16-28 16-16-12-28-12-12 14-26 14-18-16-30-16-12 14-28 14-14-12-26-12-14 14-30 14-16-18-28-18-14 16-28 16-16-12-28-12-12 14-28 14-16-14-28-14-14 14-30 14-16-12-26-12-12 12-28 12z" />
        <ellipse className="pl-luz" cx="300" cy="556" rx="130" ry="50" fill="url(#pl-luz)" />
        <g className="pl-tierrita">{[-46, -30, -14, 14, 30, 46].map((dx, k) => <circle key={k} cx={300 + dx} cy="520" r={k % 2 ? 5 : 7} style={vars({ i: k })} />)}</g>
        {puntas.map((p, k) => { const v = ps[k], pelo = lim(v * 2.2 - 1.2); return <g key={k} className={`pl-raiz ${v >= 1 ? 'sale' : ''}`}>
          <path pathLength={1} d={p.d} className="pl-sombra" style={{ strokeDashoffset: 1 - v }} />
          <path pathLength={1} d={p.d} style={{ strokeDashoffset: 1 - v }} />
          <path pathLength={1} d={p.r} className="pl-pelo" style={{ strokeDashoffset: 1 - pelo }} />
          <path pathLength={1} d={p.r2} className="pl-pelo" style={{ strokeDashoffset: 1 - pelo }} />
          <path pathLength={1} d={p.d} className="pl-savia" />
        </g> })}
        <g className="pl-semilla"><ellipse cx="300" cy="556" rx="22" ry="15" /><path d="M287 552q13-9 26 0" /></g>
      </svg>
      <div className="pl-cuenta" key={listo ? 'listo' : fuera}>{listo ? <><b>¡Firme!</b><span>Ya echaste raíz</span></> : crece && fuera ? <><b>{fuera} de {n}</b><span>{raices[fuera - 1].n}</span></> : <><b>{n}</b><span>{n === 1 ? 'raíz por salir' : 'raíces por salir'}</span></>}</div>
      {puntas.map((p, k) => <span key={k} className={`pl-bulbo ${ps[k] >= 1 ? 'sale' : ''}`} style={{ ...vars({ k }), left: `${p.x / 6}%`, top: `${p.y / 9}%` }}><DuoIcon name={raices[k].i} size={28} /><small>{raices[k].n}</small></span>)}
      {listo && <div className="pl-chispas">{chispas.map(c => <i key={c.k} style={vars(c)} />)}</div>}
    </div>
    <figcaption>{listo ? '¡Firme! Así se ve lo que vas a cuidar.' : crece ? 'Sigue presionando: salen una por una.' : 'Mantén presionado y van saliendo tus raíces.'}</figcaption>
  </figure>
}
