import { useCallback, useEffect, useMemo, useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import { anillosDe, detalleAnillos } from '../../src/lib/anillos'
import { EXTRAS, hacerExtra, ofrecerOro, oroDe, RING_NAME, RINGS, type Ring } from '../../src/lib/oro'
import type { AppData as DatosPuntos } from '../../src/lib/model'
import { Sheet } from './Sheet'
import { haptic } from './lib/haptic'
import { armarLiga, publicarMiSemana, semanaDeAmigos } from './lib/tablaAmigos'
import { pctMedido } from '../../src/lib/sello'
import { Avatar } from './Tablas'
import { SelloMedido } from '../../src/Sello'

type Commit = (update: (d: AppData) => AppData) => void

function MisCirculos({ data, commit }: { data: AppData; commit: Commit }) {
  const [abierto, setAbierto] = useState<Ring | null>(null)
  const [elige, setElige] = useState('')
  const hoy = dateKey(), d = data as unknown as DatosPuntos
  const a = anillosDe(d, hoy), oro = oroDe(d, hoy, a), texto = detalleAnillos(d, hoy), ofrece = ofrecerOro(d, hoy, a)
  const abrir = (r: Ring) => { haptic(10); setElige(EXTRAS[r][0]); setAbierto(r) }
  return <>
    <ul className="d-circulos">{RINGS.map(r => {
      const v = a[r], cerrado = v !== null && v >= 1
      return <li key={r} className={oro[r] ? 'oro' : cerrado ? 'si' : ''}>
        <i style={{ '--v': `${Math.round((v ?? 0) * 100)}%` } as React.CSSProperties} aria-hidden="true">{oro[r] ? '2' : cerrado ? '1' : '0'}</i>
        <b>{RING_NAME[r]}</b><small>{texto[r] ?? 'no lo usas'}</small>
      </li>
    })}</ul>
    {ofrece && <button type="button" className="d-btn gold wide" onClick={() => abrir(ofrece)}>Hacer {RING_NAME[ofrece]} de oro</button>}
    {abierto && <Sheet title={`${RING_NAME[abierto]} de oro`} onClose={() => setAbierto(null)}>
      <p className="d-hint left">Haz un extra chico y vale 2 puntos en lugar de 1.</p>
      <div className="d-chips">{EXTRAS[abierto].map(x => <button key={x} type="button" className={elige === x ? 'on' : ''} aria-pressed={elige === x} onClick={() => setElige(x)}>{x}</button>)}</div>
      <button type="button" className="d-btn gold wide" onClick={() => { haptic([10, 20, 10]); commit(x => hacerExtra(x as unknown as DatosPuntos, abierto, elige, hoy) as unknown as AppData); setAbierto(null) }}>Ya lo hice</button>
    </Sheet>}
  </>
}

export default function TablaPuntos({ data, commit, uid, yo, vuelta, onOpen }: { data: AppData; commit: Commit; uid: string; yo: { apodo: string; avatar: number }; vuelta: number; onOpen: (uid: string) => void }) {
  const [lista, setLista] = useState<Awaited<ReturnType<typeof semanaDeAmigos>> | null>(null)
  const [falla, setFalla] = useState(false)
  const cargar = useCallback(() => {
    setFalla(false)
    publicarMiSemana(data, uid).catch(() => undefined).then(semanaDeAmigos).then(setLista).catch(() => setFalla(true))
  }, [uid]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { cargar() }, [cargar, vuelta])
  const liga = useMemo(() => lista ? armarLiga(lista, data, uid, yo) : null, [lista, data, uid, yo])
  if (falla) return <p className="d-hint">No se pudo cargar. Revisa tu señal.</p>
  if (!liga) return <p className="d-hint">Cargando…</p>
  const hoy = dateKey()
  return <>
    <p className="d-tb-frase">{liga.frase}</p>
    <ol className="d-tb-list">{liga.filas.map(f => <li key={f.uid}>
      <button type="button" className={`d-tb-row ${f.yo ? 'me' : ''} p${Math.min(f.lugar, 4)}`} onClick={() => onOpen(f.uid)}>
        <span className="d-tb-place">{f.lugar}</span>
        <Avatar n={f.avatar} size={44} />
        <span className="d-tb-name"><b>{f.apodo}</b><small>{[`hoy ${f.hoy} de 6`, f.oros ? `${f.oros} de oro` : ''].filter(Boolean).join(' · ')}</small><SelloMedido pct={pctMedido(f.medido, hoy)} /></span>
        <span className="d-tb-val">{f.puntos}<small> pts</small></span>
      </button>
    </li>)}</ol>
    <h3 className="d-circulos-t">Tu día de hoy</h3>
    <MisCirculos data={data} commit={commit} />
    <p className="d-hint left">Cada día son 3 círculos: entrenar, leer o tareas, y hábitos. Cerrado vale 1 y con un extra vale 2. Se reinicia el lunes y se cuenta igual en las dos versiones.</p>
  </>
}
