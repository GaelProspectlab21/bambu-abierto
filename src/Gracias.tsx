import { useEffect, useMemo, useRef, useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import { graciaDe, guardarGracia, MAX_GRACIAS, rachaGracias, recuerdoDe, totalGracias } from './lib/gracias'
import { Cabecera, fmtDay } from './ui'
import { haptic } from './lib/haptic'
import { reward } from './juice'
import { playSound } from './lib/sounds'

type Commit = (fn: (d: AppData) => AppData) => void

const VERSOS = [
  ['Den gracias a Dios en toda situación, porque esta es su voluntad para ustedes en Cristo Jesús.', '1 Tesalonicenses 5:18'],
  ['Den gracias al Señor, porque él es bueno; su gran amor perdura para siempre.', 'Salmo 107:1'],
  ['No se inquieten por nada; más bien, en toda ocasión, con oración y ruego, presenten sus peticiones a Dios y denle gracias.', 'Filipenses 4:6'],
  ['Toda buena dádiva y todo don perfecto descienden de lo alto.', 'Santiago 1:17'],
  ['Este es el día que hizo el Señor; alegrémonos y gocémonos en él.', 'Salmo 118:24'],
] as const

const IDEAS = ['Una persona que me ayudó hoy', 'Algo que me salió bien', 'Algo de mi cuerpo o mi salud', 'Un momento chico que disfruté', 'Algo que aprendí', 'Mi familia', 'Algo difícil que me hizo crecer']

/**
 * Gracias (22-dic, idea de Gael): cada día anotas por qué le agradeces a Dios. Tres renglones a la vista, hasta 7.
 * Se guarda al salir de cada renglón o con Enter. Abajo, un recuerdo de otro día y todo lo que has agradecido.
 */
/** 22-dic (tarde): tus gracias de hoy se mandan a quien quieras. En iPhone abre compartir; si no hay, se copian. */
async function compartirGracias(items: string[], onMessage: (t: string) => void) {
  const texto = `Hoy le doy gracias a Dios por:\n${items.map(t => t.trim()).filter(Boolean).map(t => `• ${t}`).join('\n')}`
  if (navigator.share) { try { await navigator.share({ text: texto }) } catch { /* cerró compartir */ } return }
  try { await navigator.clipboard.writeText(texto); onMessage('Copiado. Pégalo donde quieras.') } catch { onMessage('No se pudo copiar.') }
}

export function GraciasPage({ data, commit, onMessage }: { data: AppData; commit: Commit; onMessage: (t: string) => void }) {
  const hoy = dateKey()
  const guardada = graciaDe(data, hoy)
  const [items, setItems] = useState<string[]>(() => relleno(guardada?.items ?? []))
  const [verTodo, setVerTodo] = useState(false)
  const refs = useRef<(HTMLInputElement | null)[]>([])
  // Si llega de la nube algo de otro teléfono y aquí no estás escribiendo, se refleja.
  const firma = guardada?.items.join('\n') ?? ''
  useEffect(() => { if (!refs.current.some(r => r && r === document.activeElement)) setItems(relleno(guardada?.items ?? [])) }, [firma]) // eslint-disable-line react-hooks/exhaustive-deps
  const racha = rachaGracias(data, hoy)
  const recuerdo = useMemo(() => recuerdoDe(data, hoy), [data, hoy])
  const verso = VERSOS[Number(hoy.slice(8)) % VERSOS.length]
  const pasadas = useMemo(() => [...data.gracias].filter(g => g.day < hoy).sort((a, b) => b.day.localeCompare(a.day)), [data.gracias, hoy])

  const guardar = (lista: string[], el?: HTMLElement) => {
    const antes = (guardada?.items ?? []).length
    const nuevos = lista.map(t => t.trim()).filter(Boolean).length
    commit(d => guardarGracia(d, hoy, lista))
    if (nuevos > antes) {
      if (el) reward(el, nuevos === 1 ? 'Gracias' : '')
      haptic([10, 30, 10]); playSound('complete')
      if (antes === 0) onMessage(racha > 0 ? `${racha + (guardada ? 0 : 1)} días dando gracias.` : 'Primer día dando gracias.')
    }
  }
  const cambiar = (i: number, v: string) => setItems(xs => xs.map((x, k) => k === i ? v : x))
  const salir = (i: number, el: HTMLElement) => { if ((items[i] ?? '').trim() !== (guardada?.items[i] ?? '')) guardar(items, el) }
  const enter = (i: number, el: HTMLInputElement) => {
    guardar(items, el)
    if (i === items.length - 1 && items.length < MAX_GRACIAS && items[i].trim()) setItems(xs => [...xs, ''])
    requestAnimationFrame(() => refs.current[i + 1]?.focus())
  }

  return <section className="d-page gr">
    <Cabecera className="gr-cab" eyebrow="Gracias, Señor" title={guardada ? `${guardada.items.length} ${guardada.items.length === 1 ? 'gracia' : 'gracias'} hoy` : '¿Por qué das gracias hoy?'}
      text={<>{verso[0]} <i className="gr-cita">{verso[1]}</i></>}
      datos={[
        { label: 'Seguidos', valor: String(racha), unidad: racha === 1 ? 'día' : 'días', bien: racha > 0 },
        { label: 'Días', valor: String(data.gracias.length), unidad: 'en total' },
        { label: 'Gracias', valor: String(totalGracias(data)), unidad: 'anotadas' },
      ]} />

    <div className="d-card gr-hoy">
      <div className="d-card-head"><h2>Hoy le doy gracias a Dios por</h2></div>
      <ol className="gr-lista">
        {items.map((t, i) => <li key={i} className={t.trim() && t.trim() === (guardada?.items[i] ?? '') ? 'ok' : ''}>
          <span className="gr-num" aria-hidden="true">{i + 1}</span>
          <input ref={el => { refs.current[i] = el }} className="gr-input" value={t} maxLength={280} enterKeyHint={i < MAX_GRACIAS - 1 ? 'next' : 'done'}
            placeholder={i === 0 ? 'Te doy gracias por' : IDEAS[(i + Number(hoy.slice(8))) % IDEAS.length]} aria-label={`Gracia ${i + 1}`}
            onChange={e => cambiar(i, e.target.value)} onBlur={e => salir(i, e.currentTarget)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); enter(i, e.currentTarget) } }} />
        </li>)}
      </ol>
      {items.length < MAX_GRACIAS && <button type="button" className="d-link gr-otra" onClick={() => { setItems(xs => [...xs, '']); requestAnimationFrame(() => refs.current[items.length]?.focus()) }}>+ Otra gracia</button>}
      <p className="d-hint left">Se guarda solo. Una frase basta: lo que importa es voltear a ver lo que Dios te dio.</p>
      {items.some(t => t.trim()) && <button type="button" className="d-link gr-compartir" onClick={() => compartirGracias(items, onMessage)}>Compartir lo de hoy</button>}
    </div>

    {recuerdo && <div className="d-card gr-recuerdo">
      <span className="gr-eyebrow">{recuerdo.cuando || fmtDay(recuerdo.gracia.day)}{recuerdo.cuando ? `, ${fmtDay(recuerdo.gracia.day).toLowerCase()}` : ''}, agradeciste por</span>
      <ul>{recuerdo.gracia.items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    </div>}

    {pasadas.length > 0 && <div className="d-card gr-pasadas">
      <div className="d-card-head"><h2>Lo que has agradecido</h2></div>
      {(verTodo ? pasadas : pasadas.slice(0, 7)).map(g => <div key={g.day} className="gr-dia">
        <h3>{fmtDay(g.day)}</h3>
        <ul>{g.items.map((t, i) => <li key={i}>{t}</li>)}</ul>
      </div>)}
      {pasadas.length > 7 && <button type="button" className="d-link" onClick={() => setVerTodo(!verTodo)}>{verTodo ? 'Ver menos' : `Ver los ${pasadas.length} días`}</button>}
    </div>}
  </section>
}

function relleno(items: string[]): string[] {
  return items.length >= 3 ? [...items] : [...items, ...Array(3 - items.length).fill('')]
}
