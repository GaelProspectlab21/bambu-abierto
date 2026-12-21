import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { DuoIcon, type DuoIconName } from './DuoIcons'
import type { Paso } from './lib/bienvenida'
import { EMERGENCIA_MIN } from './lib/minutos'
import { DEFAULT_SETTINGS } from './lib/model'
import { bedtime } from './lib/reminders'
import { XP } from './lib/xp'

export const textoLibres = (m: number) => m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`

export const AYUDA: Partial<Record<Paso, string>> = {
  wake: 'Bambú junta en un solo lugar tu ejercicio, tu comida, tu dinero, tu lectura y más. Tú eliges qué registrar y Brote te acompaña cada día.',
  metas: 'Cada cosa que eliges prende su sección y trae sus preguntas. Lo que no elijas no aparece y lo puedes prender después en Ajustes. Solo competir quita la racha y los objetivos del día: solo juegas en la liga con tus amigos.',
  deporte: 'Si haces otro deporte, ese día te pregunto si jugaste y ajusto tu rutina para que no se te junte el cansancio.',
  reloj: 'Primero bajas la app Bambú en tu reloj Garmin. Por ahora está en pruebas y todavía no sale en la tienda de Garmin. Desde el reloj ves tu rutina y marcas cada serie, palomeas hábitos y anotas gastos. Al terminar de correr, caminar o andar en bici, la actividad llega a Bambú con tiempo, distancia y ritmo, y te digo si ese día te conviene una rutina corta, media o normal. Pregúntame te deja confirmar cada una; Guárdala sola la anota sin preguntar.',
  edad: 'Con tu edad calculo cuántas calorías y cuánta proteína te tocan al día. No se comparte con nadie.',
  redes: `Funciona en iPhone con la app Atajos. Cuando abres Instagram, TikTok o la que elijas, tu iPhone le pregunta a Bambú si te queda tiempo. Si no, se cierra y te manda a Bambú a ganar minutos con ejercicio que cuente la cámara. Tienes ${EMERGENCIA_MIN} min para algo importante, como contestar un mensaje. Se arma una sola vez desde Ajustes y necesita tu cuenta.`,
  finanzas: 'Anotas gastos e ingresos en segundos, ves tu mes, pones un tope y una meta de ahorro. Bambú no se conecta a tu banco ni pide tarjetas. La contraseña es solo para abrir Finanzas.',
  despertar: `Con tu hora de despertar te aviso a qué hora dormirte para descansar ${DEFAULT_SETTINGS.sleepTarget} horas. La cambias cuando quieras en Ajustes.`,
  habitos: `Aparecen en Hoy, en Tu lista. Los marcas con un toque y cada uno te da ${XP.habit} XP. Algunos se marcan solos cuando haces la actividad. Los cambias cuando quieras.`,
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

const ESCENA: Partial<Record<Paso, string>> = { metas: 'como', deporte: 'entrena', reloj: 'garmin', edad: 'comida', redes: 'redes', finanzas: 'finanzas', habitos: 'mente', amigos: 'amigos' }
const COMPU = '(min-width: 1000px)'
const vars = (o: Record<string, number | string>) => Object.fromEntries(Object.entries(o).map(([k, x]) => [`--${k}`, x])) as CSSProperties
const LOGO = `${import.meta.env.BASE_URL}escenas/logo/`

function useCompu() {
  const [si, setSi] = useState(() => typeof matchMedia === 'function' && matchMedia(COMPU).matches)
  useEffect(() => {
    const m = matchMedia(COMPU), f = () => setSi(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return si
}

type Datos = { paso: Paso; libres: number; wake: string; raices: DuoIconName[]; firme: number }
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
    {d.paso === 'despertar' && <Amanecer wake={d.wake} />}
    {d.paso === 'final' && <Plantar raices={d.raices} firme={d.firme} />}
  </>
}

const LOMAS = ['M0 210C160 120 330 110 520 180S880 270 1060 170 1430 90 1600 160V420H0Z', 'M0 240C210 170 360 260 590 250S960 130 1180 190 1480 280 1600 230V420H0Z', 'M0 300C240 250 470 190 800 190S1370 250 1600 300V420H0Z']
const ESTRELLAS = [[60, 70], [140, 140], [210, 50], [300, 110], [380, 40], [450, 150], [530, 80], [100, 230], [250, 200], [490, 230], [560, 170], [30, 160], [340, 250], [170, 300]]

function Amanecer({ wake }: { wake: string }) {
  const duerme = bedtime({ wake } as Parameters<typeof bedtime>[0], DEFAULT_SETTINGS.sleepTarget)
  return <figure className="ob-visual pl-figura am-figura" aria-hidden="true">
    <div className="am-escena">
      <svg viewBox="0 0 600 760" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="am-noche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#060b22" /><stop offset="1" stopColor="#1b2a5c" /></linearGradient>
          <linearGradient id="am-dia" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f7fe0" /><stop offset=".62" stopColor="#ffb36b" /><stop offset="1" stopColor="#ffd88a" /></linearGradient>
          <radialGradient id="am-brillo"><stop offset="0" stopColor="#fff3b0" /><stop offset=".45" stopColor="#ffc800" /><stop offset="1" stopColor="#ffc800" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="600" height="760" fill="url(#am-noche)" />
        <rect className="am-dia" width="600" height="760" fill="url(#am-dia)" />
        <g className="am-estrellas">{ESTRELLAS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 2 : 3} style={vars({ i })} />)}</g>
        <g className="am-luna"><circle cx="470" cy="150" r="38" fill="#f4f1d8" /><circle cx="486" cy="138" r="34" fill="#0d1636" className="am-sombra" /></g>
        <g className="am-sol"><circle cx="300" cy="560" r="150" fill="url(#am-brillo)" /><circle cx="300" cy="560" r="62" fill="#ffc800" /></g>
        <g transform="translate(-120 440) scale(.525)">{LOMAS.map((dd, i) => <path key={i} d={dd} className={`am-loma am-loma-${i}`} />)}</g>
      </svg>
      <div className="am-hora"><small>Te despiertas</small><b>{wake}</b></div>
      <div className="am-aviso"><DuoIcon name="cama" size={34} /><span><b>{duerme}</b>Te aviso para dormirte</span></div>
    </div>
    <figcaption>Duermes a tu hora y amaneces con energía.</figcaption>
  </figure>
}

const suave = (t: number) => t * t * (3 - 2 * t)
const lim = (x: number) => Math.min(1, Math.max(0, x))

function Plantar({ raices, firme }: { raices: DuoIconName[]; firme: number }) {
  const n = raices.length
  const puntas = useMemo(() => raices.map((_, i) => {
    const t = n === 1 ? .5 : .06 + .88 * i / (n - 1), x = 300 - 236 * Math.cos(Math.PI * t), y = 566 + 268 * Math.sin(Math.PI * t)
    const my = 560 + (y - 560) * .45, lado = x < 300 ? -1 : 1
    return { x, y, d: `M300 562C${300 + lado * 8} ${my} ${x - lado * 40} ${560 + (y - 560) * .62} ${x} ${y}`, r: `M${300 + (x - 300) * .42} ${my + 18}q${lado * 34} 10 ${lado * 46} 52` }
  }), [raices, n])
  const hojas = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ a: -Math.PI * (.08 + .84 * ((i * 37) % 22) / 21), f: 120 + (i * 53) % 150, g: (i * 97) % 360, s: .6 + ((i * 29) % 10) / 12 })), [])
  const g = suave(lim(firme / 100)), listo = firme >= 100, crece = firme > 0
  const brote = (h: number) => `scale(${lim((g - h) / (1 - h)).toFixed(3)})`
  return <figure className={`ob-visual pl-figura ${crece ? 'crece' : ''} ${listo ? 'listo' : ''}`} aria-hidden="true" style={vars({ g: g.toFixed(3) })}>
    <div className="pl-escena">
      <svg viewBox="0 0 600 900">
        <defs>
          <linearGradient id="pl-noche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#050a20" /><stop offset="1" stopColor="#1a2858" /></linearGradient>
          <linearGradient id="pl-dia" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d86e6" /><stop offset=".7" stopColor="#ffb878" /><stop offset="1" stopColor="#ffe09a" /></linearGradient>
          <linearGradient id="pl-tierra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a2f1c" /><stop offset="1" stopColor="#1c110a" /></linearGradient>
          <radialGradient id="pl-brillo"><stop offset="0" stopColor="#fff6c2" /><stop offset=".4" stopColor="#ffc800" /><stop offset="1" stopColor="#ffc800" stopOpacity="0" /></radialGradient>
          <radialGradient id="pl-luz"><stop offset="0" stopColor="#7dffa8" stopOpacity=".9" /><stop offset="1" stopColor="#7dffa8" stopOpacity="0" /></radialGradient>
          <clipPath id="pl-arriba"><rect width="600" height="524" /></clipPath>
        </defs>
        <rect width="600" height="524" fill="url(#pl-noche)" />
        <rect className="pl-cielo-dia" width="600" height="524" fill="url(#pl-dia)" />
        <g className="pl-estrellas">{ESTRELLAS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 2 : 3} style={vars({ i })} />)}</g>
        <g className="pl-sol"><circle cx="440" cy="300" r="170" fill="url(#pl-brillo)" /><circle cx="440" cy="300" r="64" fill="#ffc800" /></g>
        <g transform="translate(-120 360) scale(.525)">{LOMAS.slice(0, 2).map((dd, i) => <path key={i} d={dd} className={`am-loma am-loma-${i}`} />)}</g>
        <g clipPath="url(#pl-arriba)">
          <g transform="translate(133 85) scale(.55)">
            <g className="pl-sube">
              <g className="pl-planta">
                <image className="pl-cola" href={`${LOGO}cola.webp`} x="8" y="290" width="178" height="201" />
                <image href={`${LOGO}cana.webp`} x="116" y="159" width="371" height="650" />
                <g className="pl-abre-izq" style={{ transform: brote(.55) }}><image className="pl-mece-izq" href={`${LOGO}hoja-izq.webp`} x="82" y="94" width="170" height="106" /></g>
                <g className="pl-abre-der" style={{ transform: brote(.68) }}><image className="pl-mece-der" href={`${LOGO}hoja-der.webp`} x="232" y="7" width="155" height="184" /></g>
              </g>
            </g>
          </g>
        </g>
        <rect y="516" width="600" height="384" fill="url(#pl-tierra)" />
        <path className="pl-estrato" d="M0 640q150-18 300 0t300 0M0 760q150 16 300 0t300 0" />
        <g className="pl-piedras">{[[90, 600, 14, 8], [470, 620, 18, 10], [200, 820, 16, 9], [520, 790, 12, 7], [380, 870, 20, 10]].map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} />)}</g>
        <path className="pl-pasto" d="M0 524h600v-10c-20 0-24-14-32-14s-10 12-26 12-18-16-30-16-14 14-28 14-16-12-26-12-14 14-30 14-18-18-28-18-12 16-28 16-16-12-28-12-12 14-26 14-18-16-30-16-12 14-28 14-14-12-26-12-14 14-30 14-16-18-28-18-14 16-28 16-16-12-28-12-12 14-28 14-16-14-28-14-14 14-30 14-16-12-26-12-12 12-28 12z" />
        <ellipse className="pl-luz" cx="300" cy="556" rx="120" ry="44" fill="url(#pl-luz)" />
        <g className="pl-tierrita">{[-46, -30, -14, 14, 30, 46].map((dx, i) => <circle key={i} cx={300 + dx} cy="520" r={i % 2 ? 5 : 7} style={vars({ i })} />)}</g>
        {puntas.map((p, i) => <g key={i} className="pl-raiz" style={vars({ i })}>
          <path pathLength={1} d={p.d} /><path pathLength={1} d={p.r} className="pl-pelo" /><path pathLength={1} d={p.d} className="pl-savia" />
        </g>)}
        <g className="pl-semilla"><ellipse cx="300" cy="556" rx="22" ry="15" /><path d="M287 552q13-9 26 0" /></g>
      </svg>
      {puntas.map((p, i) => <span key={i} className="pl-bulbo" style={{ ...vars({ i }), left: `${p.x / 6}%`, top: `${p.y / 9}%` }}><DuoIcon name={raices[i]} size={30} /></span>)}
      {listo && <div className="pl-hojas">{hojas.map((h, i) => <i key={i} style={vars({ x: `${Math.cos(h.a) * h.f}px`, y: `${Math.sin(h.a) * h.f}px`, g: `${h.g}deg`, s: h.s, i })} />)}</div>}
    </div>
    <figcaption>{listo ? '¡Firme! Ya echaste raíz.' : crece ? 'Sigue, ya va saliendo.' : 'Estas son tus raíces: lo que elegiste.'}</figcaption>
  </figure>
}
