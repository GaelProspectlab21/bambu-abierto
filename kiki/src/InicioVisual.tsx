import { useState, type CSSProperties } from 'react'
import { DuoIcon, type DuoIconName } from './DuoIcons'
import { DIAS, METAS, type Meta, type Paso } from './lib/bienvenida'
import { EMERGENCIA_MIN } from './lib/minutos'
import { XP } from './lib/xp'

export const textoLibres = (m: number) => m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`

export const AYUDA: Partial<Record<Paso, string>> = {
  wake: 'Bambú junta en un solo lugar tu ejercicio, tu comida, tu dinero, tu lectura y más. Tú eliges qué registrar y Brote te acompaña cada día.',
  metas: 'Cada cosa que eliges prende su sección. Lo que no elijas no aparece y lo puedes prender después en Ajustes. Solo competir quita la racha y los objetivos del día: solo juegas en la liga con tus amigos.',
  amigos: 'Tus amigos ven tu apodo, tu nivel, tu racha, tus XP de la semana y tus récords de ejercicio. Nunca ven tus finanzas ni tu comida. Si eliges Para después, la pestaña Amigos no aparece hasta que la prendas en Ajustes.',
  redes: `Funciona en iPhone con la app Atajos. Cuando abres Instagram, TikTok o la que elijas, tu iPhone le pregunta a Bambú si te queda tiempo. Si no, te manda a Bambú a ganar minutos con ejercicio que cuente la cámara. Tienes ${EMERGENCIA_MIN} min para algo importante, como contestar un mensaje. Se arma una sola vez desde Ajustes y necesita tu cuenta.`,
  dia: 'Con tu hora de despertar te aviso a qué hora dormirte para descansar. Si haces otro deporte, ese día te pregunto si jugaste y ajusto tu rutina.',
  reloj: 'Necesitas la app Bambú en tu reloj Garmin, que por ahora está en pruebas. Al terminar de correr, caminar o andar en bici, la actividad llega a Bambú con tiempo, distancia y ritmo, y te digo si ese día te conviene una rutina corta, media o normal. Pregúntame te deja confirmar cada una; Guárdala sola la anota sin preguntar. Desde el reloj también ves tu rutina, marcas hábitos y anotas gastos.',
  edad: 'Con tu edad calculo cuántas calorías y cuánta proteína te tocan al día. No se comparte con nadie.',
  finanzas: 'Anotas gastos e ingresos en segundos, ves tu mes, pones un tope y una meta de ahorro. Bambú no se conecta a tu banco ni pide tarjetas. La contraseña es solo para abrir Finanzas.',
  habitos: `Aparecen en Hoy, en Tu lista. Los marcas con un toque y cada uno te da ${XP.habit} XP. Algunos se marcan solos cuando haces la actividad. Los cambias cuando quieras.`,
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

const ICONO: Record<Meta, DuoIconName> = { fuerte: 'pesa', comer: 'plato', cel: 'candado', dinero: 'dinero', leer: 'libro', tareas: 'lista', dormir: 'cama', dios: 'estrella' }
const v = (i: number) => ({ ['--i' as string]: i }) as CSSProperties

type Datos = { paso: Paso; metas: Meta[]; amigos: 'si' | 'despues' | null; libres: number; trasEntreno: boolean; limite: string; wake?: string; dias: number[]; deporte?: string; habitos: string[] }

export function VisualInicio(d: Datos) {
  const { paso } = d
  if (paso === 'metas') return <figure className="ob-visual">
    <div className="ov-iconos">{METAS.map((m, i) => <span key={m.id} className={d.metas.includes(m.id) ? 'on' : ''} style={v(i)}><DuoIcon name={ICONO[m.id]} size={52} off={!d.metas.includes(m.id)} /><b>{m.label}</b></span>)}</div>
    <figcaption>Todo lo que eliges, en un solo lugar.</figcaption>
  </figure>
  if (paso === 'amigos') return <figure className="ob-visual">
    <div className="ov-card ov-liga">
      <h3><DuoIcon name="trofeo" size={34} />Liga de la semana</h3>
      <ol>{[['Tú', 92, 420], ['Amigo', 76, 350], ['Amiga', 61, 280]].map(([n, w, xp], i) => <li key={n} className={i === 0 ? 'tu' : ''} style={v(i)}><b>{i + 1}</b><span>{n}{i === 0 && <DuoIcon name="fuego" size={22} />}</span><i style={{ ['--w' as string]: `${w}%` } as CSSProperties} /><em>{xp} XP</em></li>)}</ol>
      <div className="ov-burbuja"><DuoIcon name="espada" size={26} />Te retaron a 20 lagartijas</div>
    </div>
    <figcaption>{d.amigos === 'despues' ? 'Cuando quieras, lo prendes en Ajustes.' : 'Compiten, se retan y ven cómo van.'}</figcaption>
  </figure>
  if (paso === 'redes') return <figure className="ob-visual">
    <div className="ov-tel"><div className="ov-pantalla">
      <div className="ov-apps"><span>Instagram</span><span>TikTok</span><span>YouTube</span></div>
      <div className="ov-tiempo"><small>Tiempo libre hoy</small><b>{textoLibres(d.libres)}</b><i><u /></i></div>
      <div className="ov-cerrado"><DuoIcon name="candado" size={52} /><b>Se acabó tu tiempo</b><span><DuoIcon name="camara" size={22} />Gana más con ejercicio</span></div>
      <em className="ov-mas">+10 min</em>
    </div></div>
    <figcaption>{d.trasEntreno ? `Si a las ${d.limite} no has entrenado, se cierran hasta que entrenes.` : 'Cuando se acaba, ganas más con ejercicio.'}</figcaption>
  </figure>
  if (paso === 'dia') return <figure className="ob-visual">
    <div className="ov-card ov-dia">
      {d.wake && <div className="ov-amanece"><i className="ov-sol" /><b>{d.wake}</b><small>Te despiertas</small></div>}
      <div className="ov-semana">{DIAS.map(([n, l]) => <span key={n} className={d.dias.includes(n) ? 'on' : ''}>{l}</span>)}</div>
      <small className="ov-dep">{d.deporte ? `${d.deporte}: ese día ajusto tu rutina` : 'Tu semana'}</small>
    </div>
    <figcaption>Tu rutina se acomoda a tu día.</figcaption>
  </figure>
  if (paso === 'reloj') return <figure className="ob-visual ov-garmin">
    <div className="ov-reloj"><div className="ov-cara">
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" className="ov-aro" /><circle cx="50" cy="50" r="44" className="ov-avance" /></svg>
      <small>Corriste</small><b>5.2 km</b><span>28:14 · 5:26 /km</span>
    </div></div>
    <div className="ov-viaje" aria-hidden="true"><i /><i /><i /></div>
    <div className="ov-card ov-llega">
      <h3><DuoIcon name="tenis" size={30} />Corriste</h3>
      <dl><div><dt>Distancia</dt><dd>5.2 km</dd></div><div><dt>Tiempo</dt><dd>28:14</dd></div><div><dt>Ritmo</dt><dd>5:26 /km</dd></div></dl>
      <em>Hoy te conviene una rutina corta</em>
    </div>
    <ul className="ov-lista"><li><DuoIcon name="pesa" size={26} />Tu rutina en la muñeca</li><li><DuoIcon name="check" size={26} />Hábitos y gastos con un botón</li><li><DuoIcon name="caminar" size={26} />Tus actividades llegan solas</li></ul>
  </figure>
  if (paso === 'edad') return <figure className="ob-visual">
    <div className="ov-card ov-comida">
      <div className="ov-anillo"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" className="ov-aro" /><circle cx="50" cy="50" r="42" className="ov-avance" /></svg><b>1,450</b><small>de 2,100 kcal</small></div>
      <div className="ov-barra"><span>Proteína</span><i><u /></i><em>82 de 110 g</em></div>
    </div>
    <figcaption>Ejemplo: así ves tu comida del día.</figcaption>
  </figure>
  if (paso === 'finanzas') return <figure className="ob-visual">
    <div className="ov-card ov-dinero">
      <h3><DuoIcon name="dinero" size={32} />Tu mes</h3>
      <div className="ov-barras">{([['Comida', 98], ['Transporte', 56], ['Salidas', 77], ['Otros', 35]] as const).map(([n, h], i) => <span key={n} style={{ ...v(i), ['--h' as string]: `${h}px` } as CSSProperties}><i /><small>{n}</small></span>)}<b className="ov-tope">Tope</b></div>
      <div className="ov-barra"><span>Meta de ahorro</span><i><u /></i><em>60%</em></div>
    </div>
    <figcaption>Ejemplo. Solo tú lo ves.</figcaption>
  </figure>
  if (paso === 'habitos') return <figure className="ob-visual">
    <div className="ov-card ov-hoy">
      <h3><DuoIcon name="lista" size={30} />Tu lista de hoy</h3>
      <ul>{d.habitos.slice(0, 5).map((h, i) => <li key={h} style={v(i)}><i><DuoIcon name="check" size={20} /></i><span>{h}</span><em>+{XP.habit} XP</em></li>)}</ul>
    </div>
    <figcaption>Así se ven en Hoy: un toque y listo.</figcaption>
  </figure>
  if (paso === 'final') return <figure className="ob-visual">
    <svg className="ov-semilla" viewBox="0 0 240 260" aria-hidden="true">
      <rect x="0" y="120" width="240" height="140" rx="18" className="ov-tierra" />
      <path className="ov-raiz" d="M120 128 C118 160 100 180 84 214 M120 128 C124 166 142 186 160 222 M120 128 C120 170 118 200 120 240 M106 170 C92 178 80 184 64 186 M134 176 C150 182 162 186 178 184" />
      <ellipse cx="120" cy="126" rx="11" ry="8" className="ov-grano" />
      <g className="ov-brote"><rect x="114" y="34" width="12" height="92" rx="6" /><rect x="114" y="74" width="12" height="4" className="ov-nudo" /><path d="M126 58 C146 44 166 46 176 52 C160 62 144 66 126 64 Z" /><path d="M114 44 C96 30 78 30 68 36 C84 46 100 50 114 50 Z" /></g>
    </svg>
    <figcaption>Primero raíces. Luego crece firme.</figcaption>
  </figure>
  return null
}
